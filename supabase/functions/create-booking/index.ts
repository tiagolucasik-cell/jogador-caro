// Barbearia Jogador Caro · create-booking
// Cria o agendamento (com checagem de horário no banco) e o pagamento no Mercado Pago (Pix ou cartão).
// Segredos necessários: MP_ACCESS_TOKEN  (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem por padrão)
// Assinantes do clube (clube.sql) podem agendar com payment = "plano": sem cobrança, conferido no banco
// pelo login do cliente (o site envia o token da sessão no cabeçalho Authorization).
// IMPORTANTE: desative "Verify JWT" nesta função.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { notifyNewBooking } from "../_shared/notify.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const MP_TOKEN = Deno.env.get("MP_ACCESS_TOKEN") ?? "";
const db = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const toMin = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const pad = (n: number) => String(n).padStart(2, "0");

// "agora" no fuso de São Paulo, como "YYYY-MM-DDTHH:MM"
function nowSP(plusMin = 0) {
  const d = new Date(Date.now() + plusMin * 60000);
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}
function genCode() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "JC";
  for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)];
  return s;
}
const REJECT: Record<string, string> = {
  cc_rejected_insufficient_amount: "Saldo ou limite insuficiente. Tente outro cartão ou Pix.",
  cc_rejected_bad_filled_security_code: "Código de segurança (CVV) incorreto.",
  cc_rejected_bad_filled_date: "Data de validade incorreta.",
  cc_rejected_bad_filled_card_number: "Número do cartão incorreto.",
  cc_rejected_bad_filled_other: "Confira os dados do cartão.",
  cc_rejected_call_for_authorize: "Seu banco pediu autorização. Libere o pagamento no app do banco e tente de novo.",
  cc_rejected_card_disabled: "Cartão inativo. Ligue para o banco ou use outro cartão.",
  cc_rejected_duplicated_payment: "Você já fez um pagamento igual agora há pouco.",
  cc_rejected_high_risk: "Pagamento recusado por segurança. Tente Pix ou outro cartão.",
  cc_rejected_max_attempts: "Limite de tentativas atingido. Use outro cartão ou Pix.",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  let b: any;
  try { b = await req.json(); } catch { return json({ error: "Requisição inválida." }, 400); }
  const viaPlan = b.payment === "plano";
  if (!MP_TOKEN && !viaPlan) return json({ error: "Pagamentos ainda não configurados na barbearia." }, 500);

  // ---------- Validação ----------
  const name = String(b.name ?? "").trim().slice(0, 80);
  const phone = String(b.phone ?? "").replace(/\D/g, "");
  const email = String(b.email ?? "").trim().toLowerCase().slice(0, 120);
  const notes = String(b.notes ?? "").trim().slice(0, 300);
  const date = String(b.date ?? "");
  const time = String(b.time ?? "");
  const payment = b.payment === "card" ? "card" : "pix";
  if (name.length < 3) return json({ error: "Informe seu nome completo." }, 400);
  if (phone.length < 10 || phone.length > 11) return json({ error: "Celular inválido." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "E-mail inválido." }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return json({ error: "Data ou horário inválido." }, 400);

  const { data: svc } = await db.from("services").select("*").eq("id", b.service_id).eq("active", true).maybeSingle();
  if (!svc) return json({ error: "Serviço indisponível." }, 400);
  const { data: st } = await db.from("settings").select("*").eq("id", 1).single();

  // ---------- Clube de assinaturas: confere o plano do cliente logado ----------
  let subId: string | null = null;
  if (viaPlan) {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await db.auth.getUser(token);
    const user = u?.user;
    if (!user?.email) return json({ error: "Entre na sua conta para usar o plano." }, 401);
    const open = () => db.from("subscriptions").select("id").neq("status", "cancelada").order("created_at", { ascending: false }).limit(1);
    let { data: subs } = await open().eq("user_id", user.id);
    if (!subs?.length) ({ data: subs } = await open().ilike("email", user.email.toLowerCase().replace(/[%_\\]/g, "\\$&")));
    if (!subs?.length) return json({ error: "Você não tem uma assinatura do clube." }, 400);
    const { data: msg, error: e1 } = await db.rpc("club_check", { p_sub: subs[0].id, p_service: svc.id, p_day: date });
    if (e1) { console.error(e1); return json({ error: "Não foi possível conferir seu plano agora." }, 500); }
    if (msg) return json({ error: msg }, 400);
    subId = subs[0].id;
  }

  const wd = new Date(date + "T12:00:00Z").getUTCDay();
  const h = st?.hours?.[String(wd)];
  if (!h) return json({ error: "A barbearia está fechada neste dia." }, 400);
  const t = toMin(time), dur = Number(svc.duration);
  if (t < toMin(h[0]) || t + dur > toMin(h[1])) return json({ error: "Horário fora do expediente." }, 400);
  // Regras do painel (Configurações → Para o cliente); valores padrão se o configuracoes.sql não rodou
  const minAdv = Number(st?.min_advance_min ?? 10), maxDays = Number(st?.max_days_ahead ?? 60);
  if (`${date}T${time}` < nowSP(minAdv)) {
    return json({ error: minAdv > 10 ? `Agende com pelo menos ${minAdv >= 60 ? Math.round(minAdv / 60) + " hora(s)" : minAdv + " minutos"} de antecedência.` : "Esse horário já passou. Escolha outro.", code: "slot_taken" }, 409);
  }
  if (`${date}T${time}` > nowSP(60 * 24 * maxDays)) return json({ error: `Agende com no máximo ${maxDays} dias de antecedência.` }, 400);
  const brk = st?.breaks?.[String(wd)];
  if (Array.isArray(brk) && t < toMin(brk[1]) && t + dur > toMin(brk[0])) {
    return json({ error: "Esse horário cai na pausa da barbearia. Escolha outro.", code: "slot_taken" }, 409);
  }

  // ---------- Barbeiro ----------
  let barbers: any[] = [];
  if (b.barber_id && b.barber_id !== "any") {
    const { data } = await db.from("barbers").select("id,name").eq("id", b.barber_id).eq("active", true);
    barbers = data ?? [];
  } else {
    const { data } = await db.from("barbers").select("id,name").eq("active", true).order("sort");
    barbers = data ?? [];
  }
  if (!barbers.length) return json({ error: "Barbeiro indisponível." }, 400);

  const startsAt = `${date}T${time}:00`;
  const endsAt = new Date(new Date(startsAt + "Z").getTime() + dur * 60000).toISOString().slice(0, 19);

  // ---------- Bloqueios (folga, almoço, feriado) ----------
  const { data: blk } = await db.from("blocks").select("barber_id").lt("starts_at", endsAt).gt("ends_at", startsAt);
  if ((blk ?? []).some((x: any) => !x.barber_id)) return json({ error: "A barbearia não atende nesse horário. Escolha outro.", code: "slot_taken" }, 409);
  const blocked = new Set((blk ?? []).map((x: any) => x.barber_id));
  barbers = barbers.filter((br) => !blocked.has(br.id));
  if (!barbers.length) return json({ error: "Esse horário não está mais disponível. Escolha outro.", code: "slot_taken" }, 409);

  // ---------- Reserva (o banco bloqueia conflitos) ----------
  let booking: any = null, barber: any = null;
  outer: for (const br of barbers) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const { data, error } = await db.from("bookings").insert({
        code: genCode(), service_id: svc.id, service_name: svc.name, price: svc.price, duration: dur,
        barber_id: br.id, starts_at: startsAt, ends_at: endsAt, client_name: name, phone, email,
        notes: viaPlan ? ("Clube · " + notes).trim().replace(/ ·$/, "") : notes,
        payment: viaPlan ? "local" : payment, pay_status: viaPlan || payment === "pix" ? "aguardando" : "processando",
        status: "confirmado", ...(viaPlan ? { subscription_id: subId } : {}),
      }).select().single();
      if (!error) { booking = data; barber = br; break outer; }
      if (error.code === "23505") continue;      // código repetido: gera outro
      if (error.code === "23P01") break;         // barbeiro ocupado: tenta o próximo
      console.error(error);
      return json({ error: "Não foi possível reservar agora. Tente novamente." }, 500);
    }
  }
  if (!booking) return json({ error: "Esse horário acabou de ser ocupado. Escolha outro.", code: "slot_taken" }, 409);

  // ---------- Pelo plano: sem cobrança, confirmado na hora ----------
  if (viaPlan) {
    const job = notifyNewBooking(db, booking.id).catch((e) => console.error("[aviso]", e));
    // @ts-ignore EdgeRuntime existe nas Edge Functions do Supabase
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job;
    return json({
      id: booking.id, code: booking.code, service_name: booking.service_name, price: booking.price, starts_at: booking.starts_at,
      barber_name: barber.name, payment: "plano", pay_status: "plano", status: booking.status,
    });
  }

  // ---------- Pagamento Mercado Pago ----------
  const price = Number(svc.price);
  const [first, ...rest] = name.split(/\s+/);
  const common = {
    transaction_amount: price,
    description: `${svc.name} · Barbearia Jogador Caro`,
    external_reference: booking.id,
    notification_url: `${SUPABASE_URL}/functions/v1/mp-webhook`,
    statement_descriptor: "JOGADORCARO",
  };
  let mpBody: any;
  if (payment === "pix") {
    const exp = new Date(Date.now() - 3 * 3600e3 + 30 * 60e3).toISOString().slice(0, 23) + "-03:00";
    mpBody = { ...common, payment_method_id: "pix", date_of_expiration: exp,
      payer: { email, first_name: first, last_name: rest.join(" ") || first } };
  } else {
    const c = b.card ?? {};
    const maxInst = price >= 100 ? 3 : 1;
    mpBody = { ...common, token: c.token, payment_method_id: c.payment_method_id, issuer_id: c.issuer_id,
      installments: Math.min(Math.max(1, Number(c.installments) || 1), maxInst),
      payer: { email: c.payer?.email || email, identification: c.payer?.identification, first_name: first } };
    if (!c.token) { await db.from("bookings").delete().eq("id", booking.id); return json({ error: "Dados do cartão incompletos." }, 400); }
  }

  const r = await fetch("https://api.mercadopago.com/v1/payments", {
    method: "POST",
    headers: { Authorization: `Bearer ${MP_TOKEN}`, "Content-Type": "application/json", "X-Idempotency-Key": booking.id },
    body: JSON.stringify(mpBody),
  });
  const pay = await r.json().catch(() => ({}));

  if (!r.ok) {
    console.error("MP error", pay);
    await db.from("bookings").delete().eq("id", booking.id);
    return json({ error: payment === "pix" ? "Não foi possível gerar o Pix agora. Tente novamente." : "Não foi possível processar o cartão. Confira os dados." }, 502);
  }

  const upd: any = { mp_payment_id: String(pay.id) };
  if (payment === "pix") {
    const td = pay.point_of_interaction?.transaction_data ?? {};
    upd.pix_qr = td.qr_code; upd.pix_qr_base64 = td.qr_code_base64; upd.pix_expires_at = pay.date_of_expiration;
    if (pay.status === "approved") upd.pay_status = "pago";
  } else {
    if (pay.status === "rejected") {
      await db.from("bookings").delete().eq("id", booking.id);
      return json({ error: REJECT[pay.status_detail] ?? "Pagamento recusado. Tente outro cartão ou Pix." }, 402);
    }
    upd.pay_status = pay.status === "approved" ? "pago" : "processando";
    upd.card_brand = pay.payment_method_id; upd.card_last4 = pay.card?.last_four_digits ?? null;
    upd.installments = pay.installments ?? 1;
  }
  const { data: saved } = await db.from("bookings").update(upd).eq("id", booking.id).select().single();
  const s = saved ?? { ...booking, ...upd };

  // Pago na hora (cartão aprovado): avisa barbeiro e cliente sem atrasar a resposta.
  // Pix e cartão em análise são avisados pelo mp-webhook quando o pagamento cair.
  if (s.pay_status === "pago") {
    const job = notifyNewBooking(db, s.id).catch((e) => console.error("[aviso]", e));
    // @ts-ignore EdgeRuntime existe nas Edge Functions do Supabase
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job;
  }

  return json({
    id: s.id, code: s.code, service_name: s.service_name, price: s.price, starts_at: s.starts_at,
    barber_name: barber.name, payment: s.payment, pay_status: s.pay_status, status: s.status,
    pix_qr: s.pix_qr, pix_qr_base64: s.pix_qr_base64, pix_expires_at: s.pix_expires_at,
    card_brand: s.card_brand, card_last4: s.card_last4, installments: s.installments,
  });
});
