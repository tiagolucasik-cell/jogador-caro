// Barbearia Jogador Caro · avisos automáticos por e-mail e WhatsApp
//
// Usado por create-booking e mp-webhook (agendamento pago → avisa barbeiro e cliente)
// e por send-reminders (lembrete para o cliente antes do horário).
//
// Segredos (Supabase → Edge Functions → Secrets). Tudo é opcional: o que não estiver
// configurado é simplesmente pulado, sem quebrar o agendamento.
//   E-mail (Resend):   RESEND_API_KEY, EMAIL_FROM  (ex.: "Jogador Caro <agenda@seudominio.com.br>")
//   WhatsApp:          WHATSAPP_PROVIDER = "zapi" ou "meta"
//     Z-API:           ZAPI_INSTANCE_ID, ZAPI_TOKEN, ZAPI_CLIENT_TOKEN
//     Meta Cloud API:  META_WA_TOKEN, META_WA_PHONE_ID, META_TEMPLATE_BARBEIRO,
//                      META_TEMPLATE_CLIENTE, META_TEMPLATE_LEMBRETE  (modelos aprovados, idioma pt_BR)
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.45.4";

const env = (k: string) => Deno.env.get(k) ?? "";
const WD = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const brl = (v: unknown) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v) || 0);
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const first = (n: string) => String(n || "").trim().split(/\s+/)[0];

function when(ts: string) {
  const d = String(ts).slice(0, 10), t = String(ts).slice(11, 16);
  const [y, m, dd] = d.split("-").map(Number);
  const wd = WD[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()];
  return { date: `${dd.toString().padStart(2, "0")}/${m.toString().padStart(2, "0")}`, wd, time: t, long: `${wd}, ${dd.toString().padStart(2, "0")}/${m.toString().padStart(2, "0")} às ${t}` };
}
const phoneBR = (p: string) => { const d = String(p || "").replace(/\D/g, ""); return d.length >= 10 && d.length <= 11 ? "55" + d : ""; };
const payText = (b: any) => b.subscription_id ? "Incluído no plano do clube" : b.pay_status === "pago" ? (b.payment === "pix" ? "Pago via Pix" : b.payment === "card" ? "Pago no cartão" : "Pago") : "A pagar na barbearia";

// ---------- Envio ----------
async function sendEmail(to: string, subject: string, html: string, text: string) {
  if (!to || !env("RESEND_API_KEY") || !env("EMAIL_FROM")) return "pulado";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env("EMAIL_FROM"), to: [to], subject, html, text }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return "ok";
}

// texto: mensagem livre (Z-API). template + params: modelo aprovado (Meta).
async function sendWhatsApp(phone: string, texto: string, template: string, params: string[]) {
  const to = phoneBR(phone);
  const prov = env("WHATSAPP_PROVIDER").toLowerCase();
  if (!to || !prov) return "pulado";
  if (prov === "zapi") {
    if (!env("ZAPI_INSTANCE_ID") || !env("ZAPI_TOKEN")) return "pulado";
    const r = await fetch(`https://api.z-api.io/instances/${env("ZAPI_INSTANCE_ID")}/token/${env("ZAPI_TOKEN")}/send-text`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Client-Token": env("ZAPI_CLIENT_TOKEN") },
      body: JSON.stringify({ phone: to, message: texto }),
    });
    if (!r.ok) throw new Error(`Z-API ${r.status}: ${await r.text()}`);
    return "ok";
  }
  if (prov === "meta") {
    if (!env("META_WA_TOKEN") || !env("META_WA_PHONE_ID") || !template) return "pulado";
    const r = await fetch(`https://graph.facebook.com/v21.0/${env("META_WA_PHONE_ID")}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env("META_WA_TOKEN")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to, type: "template",
        template: { name: template, language: { code: "pt_BR" },
          components: [{ type: "body", parameters: params.map((t) => ({ type: "text", text: String(t).slice(0, 900) })) }] },
      }),
    });
    if (!r.ok) throw new Error(`Meta ${r.status}: ${await r.text()}`);
    return "ok";
  }
  return "pulado";
}

// Texto livre (respostas do atendimento automático e chamada da fila).
// Na API oficial da Meta, texto livre só é aceito até 24h depois da última mensagem do cliente,
// o que é sempre o caso numa conversa iniciada por ele.
export async function sendText(phone: string, texto: string) {
  const to = String(phone || "").replace(/\D/g, "").replace(/^(?!55)(\d{10,11})$/, "55$1");
  const prov = env("WHATSAPP_PROVIDER").toLowerCase();
  if (to.length < 12 || !prov) return "pulado";
  if (prov === "zapi") {
    if (!env("ZAPI_INSTANCE_ID") || !env("ZAPI_TOKEN")) return "pulado";
    const r = await fetch(`https://api.z-api.io/instances/${env("ZAPI_INSTANCE_ID")}/token/${env("ZAPI_TOKEN")}/send-text`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Client-Token": env("ZAPI_CLIENT_TOKEN") },
      body: JSON.stringify({ phone: to, message: texto }),
    });
    if (!r.ok) throw new Error(`Z-API ${r.status}: ${await r.text()}`);
    return "ok";
  }
  if (prov === "meta") {
    if (!env("META_WA_TOKEN") || !env("META_WA_PHONE_ID")) return "pulado";
    const r = await fetch(`https://graph.facebook.com/v21.0/${env("META_WA_PHONE_ID")}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env("META_WA_TOKEN")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: texto.slice(0, 4000) } }),
    });
    if (!r.ok) throw new Error(`Meta ${r.status}: ${await r.text()}`);
    return "ok";
  }
  return "pulado";
}

// Aviso rápido para o responsável: WhatsApp e e-mail de cada barbeiro ativo (ou só de um) e e-mail do dono.
export async function notifyStaff(db: SupabaseClient, texto: string, barberId?: string | null) {
  let q = db.from("barber_contacts").select("barber_id,whatsapp,email,barbers!inner(active)").eq("barbers.active", true);
  if (barberId) q = q.eq("barber_id", barberId);
  const [{ data: cts }, { data: ns }] = await Promise.all([q, db.from("notify_settings").select("owner_email").eq("id", 1).maybeSingle()]);
  const jobs: Record<string, () => Promise<string>> = {};
  const plain = texto.replace(/\*/g, "");
  (cts ?? []).forEach((c: any, i: number) => {
    if (c.whatsapp) jobs[`whatsapp_${i}`] = () => sendText(c.whatsapp, texto);
    if (c.email) jobs[`email_${i}`] = () => sendEmail(c.email, plain.split("\n")[0].slice(0, 90), `<pre style="font-family:Arial,sans-serif;font-size:15px;white-space:pre-wrap">${esc(plain)}</pre>`, plain);
  });
  const owner = ns?.owner_email ?? "";
  if (owner && !(cts ?? []).some((c: any) => c.email === owner)) jobs.email_dono = () => sendEmail(owner, plain.split("\n")[0].slice(0, 90), `<pre style="font-family:Arial,sans-serif;font-size:15px;white-space:pre-wrap">${esc(plain)}</pre>`, plain);
  const result = await all(jobs);
  console.log("[aviso] responsável:", JSON.stringify(result));
  return result;
}

// Roda cada envio sem deixar uma falha derrubar os outros
async function all(jobs: Record<string, () => Promise<string>>) {
  const out: Record<string, string> = {};
  await Promise.all(Object.entries(jobs).map(async ([k, f]) => {
    try { out[k] = await f(); } catch (e) { out[k] = "erro"; console.error(`[aviso] ${k}:`, (e as Error).message); }
  }));
  return out;
}

async function load(db: SupabaseClient, id: string) {
  const { data: b } = await db.from("bookings").select("*").eq("id", id).maybeSingle();
  if (!b) return null;
  const [{ data: br }, { data: ct }, { data: st }, { data: ns }] = await Promise.all([
    db.from("barbers").select("name").eq("id", b.barber_id).maybeSingle(),
    db.from("barber_contacts").select("*").eq("barber_id", b.barber_id).maybeSingle(),
    db.from("settings").select("whatsapp,address").eq("id", 1).maybeSingle(),
    db.from("notify_settings").select("owner_email").eq("id", 1).maybeSingle(),
  ]);
  return { b, barber: br?.name ?? "Equipe Jogador Caro", contact: ct ?? { whatsapp: "", email: "" }, shop: st ?? { whatsapp: "", address: "" }, owner: ns?.owner_email ?? "" };
}

function emailHTML(title: string, rows: [string, string][], foot: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e4e1d9;border-radius:10px;overflow:hidden">
  <div style="background:#0B0B0C;color:#C9A24A;padding:18px 22px;font-weight:800;letter-spacing:2px">JOGADOR CARO · BARBEARIA</div>
  <div style="padding:22px"><h2 style="margin:0 0 14px;color:#121214">${esc(title)}</h2>
  <table style="width:100%;border-collapse:collapse;font-size:15px">${rows.map(([k, v]) => `<tr><td style="padding:8px 0;color:#68645C;border-bottom:1px solid #eee">${esc(k)}</td><td style="padding:8px 0;text-align:right;font-weight:bold;border-bottom:1px solid #eee">${esc(v)}</td></tr>`).join("")}</table>
  <p style="color:#68645C;font-size:13px;margin-top:18px">${esc(foot)}</p></div></div>`;
}

// ---------- Agendamento novo (pago) → barbeiro, cliente e dono ----------
export async function notifyNewBooking(db: SupabaseClient, bookingId: string) {
  // Marca antes de enviar: se dois avisos do Mercado Pago chegarem juntos, só um envia.
  const { data: claimed } = await db.from("bookings").update({ notified_at: new Date().toISOString() })
    .eq("id", bookingId).is("notified_at", null).select("id");
  if (!claimed?.length) return { skipped: "já avisado" };
  const x = await load(db, bookingId);
  if (!x) return { skipped: "não encontrado" };
  const { b, barber, contact, shop, owner } = x;
  const w = when(b.starts_at);
  const rows: [string, string][] = [["Cliente", b.client_name], ["Celular", b.phone], ["Serviço", b.service_name], ["Barbeiro", barber], ["Quando", w.long], ["Valor", `${brl(b.price)} · ${payText(b)}`], ["Código", b.code]];
  if (b.notes) rows.push(["Observações", b.notes]);
  const txtBarbeiro = `💈 *Novo agendamento* · Jogador Caro\n\n*Cliente:* ${b.client_name}\n*Celular:* ${b.phone}\n*Serviço:* ${b.service_name}\n*Quando:* ${w.long}\n*Valor:* ${brl(b.price)} (${payText(b)})${b.notes ? `\n*Obs.:* ${b.notes}` : ""}\n*Código:* ${b.code}`;
  const txtCliente = `Olá, ${first(b.client_name)}! Seu horário na *Barbearia Jogador Caro* está confirmado.\n\n*${b.service_name}* com ${barber}\n${w.long}\n${shop.address ? `📍 ${shop.address}\n` : ""}Código: ${b.code}\n\nPrecisa remarcar? Cancele em "Meus horários" no site, dentro do prazo de cancelamento.`;
  const result = await all({
    email_barbeiro: () => sendEmail(contact.email, `Novo agendamento: ${b.client_name} · ${w.date} ${w.time}`, emailHTML("Novo agendamento", rows, "Aviso automático do sistema da barbearia."), txtBarbeiro.replace(/\*/g, "")),
    email_dono: () => owner && owner !== contact.email ? sendEmail(owner, `Novo agendamento: ${b.client_name} com ${barber} · ${w.date} ${w.time}`, emailHTML("Novo agendamento", rows, "Cópia para o dono da barbearia."), txtBarbeiro.replace(/\*/g, "")) : Promise.resolve("pulado"),
    email_cliente: () => sendEmail(b.email, `Horário confirmado · ${w.date} às ${w.time}`, emailHTML(`Tudo certo, ${first(b.client_name)}!`, [["Serviço", b.service_name], ["Barbeiro", barber], ["Quando", w.long], ["Valor", `${brl(b.price)} · ${payText(b)}`], ["Endereço", shop.address], ["Código", b.code]], "Precisa remarcar? Cancele em “Meus horários” no site, dentro do prazo de cancelamento."), txtCliente.replace(/\*/g, "")),
    whatsapp_barbeiro: () => sendWhatsApp(contact.whatsapp, txtBarbeiro, env("META_TEMPLATE_BARBEIRO"), [b.client_name, b.service_name, w.long, b.phone]),
    whatsapp_cliente: () => sendWhatsApp(b.phone, txtCliente, env("META_TEMPLATE_CLIENTE"), [first(b.client_name), b.service_name, barber, w.long]),
  });
  console.log(`[aviso] agendamento ${b.code}:`, JSON.stringify(result));
  return result;
}

// ---------- Lembrete para o cliente ----------
export async function remindBooking(db: SupabaseClient, bookingId: string) {
  const { data: claimed } = await db.from("bookings").update({ reminded_at: new Date().toISOString() })
    .eq("id", bookingId).is("reminded_at", null).select("id");
  if (!claimed?.length) return { skipped: "já lembrado" };
  const x = await load(db, bookingId);
  if (!x) return { skipped: "não encontrado" };
  const { b, barber, shop } = x;
  const w = when(b.starts_at);
  const { data: bot } = await db.from("bot_settings").select("enabled").eq("id", 1).maybeSingle();
  const askConfirm = !!bot?.enabled && b.pay_status !== "pago";
  const txt = askConfirm
    ? `Olá, ${first(b.client_name)}! Lembrete da *Barbearia Jogador Caro*: ${b.service_name} com ${barber}, ${w.long}.${shop.address ? `\n📍 ${shop.address}` : ""}\n\nPor favor, confirme sua presença respondendo:\n*1* · Confirmo\n*2* · Não poderei ir (libera a cadeira)`
    : `Olá, ${first(b.client_name)}! Lembrete da *Barbearia Jogador Caro*: ${b.service_name} com ${barber}, ${w.long}.${shop.address ? `\n📍 ${shop.address}` : ""}\n\nSe não puder comparecer, cancele em "Meus horários" no site ou responda esta mensagem para liberarmos a cadeira.`;
  // Deixa a conversa pronta para receber "1" (confirmo) ou "2" (cancelar)
  if (askConfirm) {
    const ph = String(b.phone || "").replace(/\D/g, "");
    await db.from("wa_sessions").upsert({ phone: ph, state: { step: "presence", id: b.id }, updated_at: new Date().toISOString() });
  }
  const result = await all({
    whatsapp_cliente: () => sendWhatsApp(b.phone, txt, env("META_TEMPLATE_LEMBRETE"), [first(b.client_name), b.service_name, barber, w.long]),
    email_cliente: () => sendEmail(b.email, `Lembrete: ${w.wd} às ${w.time} na Jogador Caro`, emailHTML("Lembrete do seu horário", [["Serviço", b.service_name], ["Barbeiro", barber], ["Quando", w.long], ["Endereço", shop.address]], "Não vai conseguir vir? Cancele em “Meus horários” no site para liberar a cadeira."), txt.replace(/\*/g, "")),
  });
  console.log(`[lembrete] ${b.code}:`, JSON.stringify(result));
  return result;
}
