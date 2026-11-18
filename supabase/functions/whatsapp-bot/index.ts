// Barbearia Jogador Caro · whatsapp-bot
// Atendimento automático: responde, sugere horários livres, agenda, confirma presença,
// cancela e avisa o responsável. Recebe as mensagens do Z-API ou da API oficial da Meta.
//
// Segredos: WA_WEBHOOK_SECRET (senha longa que vai no endereço do webhook, ?key=...)
//           WA_VERIFY_TOKEN   (só Meta: o "Verify token" cadastrado no painel da Meta)
//           ANTHROPIC_API_KEY (opcional: IA para entender mensagens livres)
//           + os do WhatsApp em _shared/notify.ts
// IMPORTANTE: desative "Verify JWT" nesta função. O modo de teste do painel confere o login sozinho.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { handleMessage } from "../_shared/bot-core.js";
import { notifyStaff, sendText } from "../_shared/notify.ts";
import { aiAvailable, readIntent } from "../_shared/bot-ai.ts";
import { requireAdmin } from "../_shared/admin.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SECRET = Deno.env.get("WA_WEBHOOK_SECRET") ?? "";
const VERIFY = Deno.env.get("WA_VERIFY_TOKEN") ?? "";
const pad = (n: number) => String(n).padStart(2, "0");

function nowSP(plusMin = 0) {
  const d = new Date(Date.now() + plusMin * 60000);
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}
const addMinTs = (ts: string, m: number) => {
  const d = new Date(ts.slice(0, 16) + ":00Z"); d.setUTCMinutes(d.getUTCMinutes() + m);
  return d.toISOString().slice(0, 19);
};
// "5511987654321" → "11987654321"
const localPhone = (p: string) => { const d = String(p || "").replace(/\D/g, ""); return (d.length === 12 || d.length === 13) && d.startsWith("55") ? d.slice(2) : d; };
// O WhatsApp às vezes entrega celulares sem o nono dígito: procura as duas formas
const variants = (p: string) => {
  const d = localPhone(p), out = [d];
  if (d.length === 10 && /[6-9]/.test(d[2])) out.push(d.slice(0, 2) + "9" + d.slice(2));
  if (d.length === 11 && d[2] === "9") out.push(d.slice(0, 2) + d.slice(3));
  return out;
};
function genCode() { const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = "JC"; for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }

function makeDeps(phone: string, opts: { dryRun: boolean; staff: string[]; ai: boolean; greeting: string }) {
  const ph = variants(phone);
  const canonical = ph.find((x) => x.length === 11) ?? ph[0];
  return {
    now: () => nowSP(),
    async catalog() {
      const [s, b, st] = await Promise.all([
        db.from("services").select("id,name,price,duration,active,sort").eq("active", true).order("sort").order("price"),
        db.from("barbers").select("id,name,active,sort").eq("active", true).order("sort"),
        db.from("settings").select("*").eq("id", 1).single(),
      ]);
      return { services: s.data ?? [], barbers: b.data ?? [], settings: st.data ?? {}, greeting: opts.greeting };
    },
    async busy(date: string) { const { data } = await db.rpc("busy_slots", { p_date: date }); return data ?? []; },
    async upcoming() {
      const { data } = await db.from("bookings").select("id,code,client_name,service_name,starts_at,barber_id,status,confirmed_at,pay_status,payment,barbers(name)")
        .in("phone", ph).eq("status", "confirmado").gt("starts_at", nowSP()).order("starts_at").limit(5);
      return (data ?? []).map((b: any) => ({ ...b, barber_name: b.barbers?.name ?? "" }));
    },
    async clientName() {
      const { data: c } = await db.from("clients").select("name").in("phone", ph).limit(1).maybeSingle();
      if (c?.name) return c.name;
      const { data: b } = await db.from("bookings").select("client_name").in("phone", ph).order("starts_at", { ascending: false }).limit(1).maybeSingle();
      return b?.client_name ?? null;
    },
    async createBooking({ service, barber_id, date, time, name }: any) {
      const st = `${date}T${time}:00`, en = addMinTs(st, service.duration);
      const { data: busy } = await db.rpc("busy_slots", { p_date: date });
      if ((busy ?? []).some((x: any) => x.barber_id === barber_id && x.starts_at < en && x.ends_at > st)) return { ok: false, reason: "slot_taken" };
      const row = { code: genCode(), service_id: service.id, service_name: service.name, price: service.price, duration: service.duration, barber_id,
        starts_at: st, ends_at: en, client_name: name, phone: canonical, email: "", notes: "Agendado pelo WhatsApp", payment: "local",
        pay_status: "aguardando", status: "confirmado", source: "whatsapp", kind: "normal" };
      if (opts.dryRun) return { ok: true, booking: { ...row, id: "teste" } };
      const { data, error } = await db.from("bookings").insert(row).select().single();
      if (error) return { ok: false, reason: error.code === "23P01" ? "slot_taken" : error.message };
      return { ok: true, booking: data };
    },
    async cancelBooking(id: string) {
      const { data: b } = await db.from("bookings").select("*").eq("id", id).in("phone", ph).maybeSingle();
      if (!b) return "nao_encontrado";
      if (b.status !== "confirmado") return "nao_cancelavel";
      const { data: cfg } = await db.from("settings").select("cancel_hours").eq("id", 1).maybeSingle();
      if (String(b.starts_at).slice(0, 16) < nowSP(60 * Number(cfg?.cancel_hours ?? 2))) return "prazo";
      if (opts.dryRun) return "ok";
      await db.from("bookings").update({ status: "cancelado", pay_status: b.pay_status === "aguardando" ? "expirado" : b.pay_status }).eq("id", id);
      return "ok";
    },
    async confirmBooking(id: string) {
      if (opts.dryRun) return "ok";
      const { data } = await db.from("bookings").update({ confirmed_at: new Date().toISOString() }).eq("id", id).in("phone", ph).select("id");
      return data?.length ? "ok" : "nao_encontrado";
    },
    async getState() {
      const { data } = await db.from("wa_sessions").select("state,updated_at").eq("phone", canonical).maybeSingle();
      if (!data) return {};
      // Conversa parada há mais de 2 horas recomeça do menu (exceto a confirmação de presença, que vale até o horário)
      const old = Date.now() - new Date(data.updated_at).getTime() > 2 * 3600e3;
      return old && data.state?.step !== "presence" ? {} : data.state;
    },
    async setState(_p: string, state: unknown) {
      await db.from("wa_sessions").upsert({ phone: canonical, state, updated_at: new Date().toISOString() });
    },
    async handoff() {
      if (opts.dryRun) return;
      await db.from("wa_sessions").upsert({ phone: canonical, state: {}, human_until: new Date(Date.now() + 2 * 3600e3).toISOString(), updated_at: new Date().toISOString() });
    },
    async notifyStaff(text: string) {
      if (opts.dryRun) { opts.staff.push(text); return; }
      try { await notifyStaff(db, text); } catch (e) { console.error("[aviso]", e); }
    },
    ai: opts.ai ? (text: string, ctx: any) => readIntent(text, ctx) : undefined,
  };
}

// Extrai as mensagens recebidas do formato do Z-API ou da Meta
function incoming(body: any): { phone: string; text: string }[] {
  if (body?.object === "whatsapp_business_account") {
    const out: { phone: string; text: string }[] = [];
    for (const e of body.entry ?? []) for (const c of e.changes ?? []) for (const m of c.value?.messages ?? []) {
      const text = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title;
      if (m.from && text) out.push({ phone: m.from, text });
    }
    return out;
  }
  if (body?.phone && !body.fromMe && !body.isGroup && body.type !== "MessageStatusCallback") {
    const text = body.text?.message ?? body.buttonsResponseMessage?.message ?? body.listResponseMessage?.title;
    if (text) return [{ phone: body.phone, text }];
  }
  return [];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);

  // Verificação do webhook pela Meta
  if (req.method === "GET") {
    if (url.searchParams.get("hub.mode") === "subscribe" && VERIFY && url.searchParams.get("hub.verify_token") === VERIFY) {
      return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
    }
    return new Response("não autorizado", { status: 403 });
  }

  let body: any = {};
  try { body = await req.json(); } catch { /* corpo vazio */ }
  const { data: cfg } = await db.from("bot_settings").select("*").eq("id", 1).maybeSingle();
  const useAi = !!cfg?.ai_enabled && aiAvailable();

  // ---------- Simulador do painel (não envia nada e não grava agendamentos) ----------
  if (body?.test) {
    const adm = await requireAdmin(req);
    if (!adm.ok) return json({ error: adm.error }, adm.status);
    const staff: string[] = [];
    const phone = "00000000000"; // conversa de teste separada das reais
    if (body.reset) { await db.from("wa_sessions").delete().eq("phone", phone); return json({ replies: [], staff }); }
    const replies = await handleMessage(makeDeps(phone, { dryRun: true, staff, ai: useAi, greeting: cfg?.greeting ?? "" }), phone, String(body.text ?? ""));
    return json({ replies, staff, ai: useAi });
  }

  // ---------- Webhook do provedor ----------
  if (!SECRET || url.searchParams.get("key") !== SECRET) return new Response("não autorizado", { status: 401 });
  for (const m of incoming(body)) {
    const phone = localPhone(m.phone);
    await db.from("wa_messages").insert({ phone, direction: "in", body: m.text.slice(0, 2000) });
    if (!cfg?.enabled) continue;
    const { data: ses } = await db.from("wa_sessions").select("human_until").eq("phone", variants(phone).find((x) => x.length === 11) ?? phone).maybeSingle();
    if (ses?.human_until && new Date(ses.human_until) > new Date()) continue; // equipe está atendendo
    try {
      const replies = await handleMessage(makeDeps(phone, { dryRun: false, staff: [], ai: useAi, greeting: cfg.greeting ?? "" }), phone, m.text);
      for (const r of replies) {
        await sendText(phone, r);
        await db.from("wa_messages").insert({ phone, direction: "out", body: r.slice(0, 2000) });
      }
    } catch (e) { console.error("[robô]", e); }
  }
  return new Response("ok", { status: 200 });
});
