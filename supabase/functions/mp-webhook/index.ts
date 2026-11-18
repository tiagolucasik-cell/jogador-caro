// Barbearia Jogador Caro · mp-webhook
// Recebe avisos do Mercado Pago e atualiza o agendamento (Pix pago, cartão aprovado, Pix expirado, estorno).
// O aviso nunca é aceito "de olho fechado": a função consulta o pagamento direto na API do Mercado Pago
// com o seu token, então um aviso falso não consegue marcar nada como pago.
// Também recebe as mensalidades do clube no cartão (avisos "subscription_preapproval" e
// "subscription_authorized_payment"; marque esses dois eventos no painel de Webhooks do Mercado Pago).
// Segredos: MP_ACCESS_TOKEN. IMPORTANTE: desative "Verify JWT" nesta função.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { notifyNewBooking } from "../_shared/notify.ts";

const MP_TOKEN = Deno.env.get("MP_ACCESS_TOKEN") ?? "";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  const url = new URL(req.url);
  let body: any = {};
  try { body = await req.json(); } catch { /* aviso sem corpo */ }

  const type = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? body.type ?? body.topic;
  const id = url.searchParams.get("data.id") ?? body?.data?.id ?? url.searchParams.get("id");
  if (id && (type === "subscription_preapproval" || type === "subscription_authorized_payment")) return clubEvent(type, String(id));
  if (type !== "payment" || !id) return new Response("ignorado", { status: 200 });

  const r = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${MP_TOKEN}` },
  });
  if (!r.ok) return new Response("pagamento não encontrado", { status: 200 });
  const pay = await r.json();
  const ref = pay.external_reference;
  if (!ref) return new Response("sem referência", { status: 200 });

  const { data: bk } = await db.from("bookings").select("id,status,pay_status,mp_payment_id,payment").eq("id", ref).maybeSingle();
  if (!bk || (bk.mp_payment_id && bk.mp_payment_id !== String(pay.id))) return new Response("ok", { status: 200 });

  const upd: Record<string, unknown> = { mp_payment_id: String(pay.id) };
  switch (pay.status) {
    case "approved":
      upd.pay_status = "pago";
      if (bk.payment === "card") { upd.card_brand = pay.payment_method_id; upd.card_last4 = pay.card?.last_four_digits ?? null; }
      break;
    case "pending": case "in_process": case "authorized":
      upd.pay_status = bk.payment === "pix" ? "aguardando" : "processando"; break;
    case "rejected":
      upd.pay_status = "recusado"; if (bk.status === "confirmado") upd.status = "cancelado"; break;
    case "cancelled":   // Pix não pago dentro do prazo
      upd.pay_status = "expirado"; if (bk.status === "confirmado") upd.status = "cancelado"; break;
    case "refunded": case "charged_back":
      upd.pay_status = "estornado"; if (bk.status === "confirmado") upd.status = "cancelado"; break;
  }
  // Nunca "despaga" algo já pago por causa de um aviso atrasado
  if (bk.pay_status === "pago" && (upd.pay_status === "aguardando" || upd.pay_status === "processando")) delete upd.pay_status;

  await db.from("bookings").update(upd).eq("id", bk.id);

  // Pagamento aprovado agora: avisa barbeiro, cliente e dono (uma vez só, mesmo com avisos repetidos do MP)
  if (upd.pay_status === "pago" && (upd.status ?? bk.status) !== "cancelado") {
    try { await notifyNewBooking(db, bk.id); } catch (e) { console.error("[aviso]", e); }
  }
  return new Response("ok", { status: 200 });
});

// ---------- Clube de assinaturas (clube.sql) ----------
// Sempre consulta o Mercado Pago com o seu token antes de mexer em qualquer assinatura.
async function mpGet(path: string) {
  const r = await fetch(`https://api.mercadopago.com${path}`, { headers: { Authorization: `Bearer ${MP_TOKEN}` } });
  return r.ok ? await r.json() : null;
}
async function clubEvent(type: string, id: string) {
  if (type === "subscription_preapproval") {
    const pa = await mpGet(`/preapproval/${encodeURIComponent(id)}`);
    if (!pa?.external_reference) return new Response("ok", { status: 200 });
    const { data: s } = await db.from("subscriptions").select("id,mp_preapproval_id,paid_until,status").eq("id", pa.external_reference).maybeSingle();
    if (!s || (s.mp_preapproval_id && s.mp_preapproval_id !== String(pa.id))) return new Response("ok", { status: 200 });
    const upd: Record<string, unknown> = { mp_preapproval_id: String(pa.id), billing: "automatico", updated_at: new Date().toISOString() };
    if (pa.status === "authorized") { upd.auto_renew = true; upd.canceled_at = null; }
    if (pa.status === "cancelled" || pa.status === "paused") { upd.auto_renew = false; upd.canceled_at = new Date().toISOString(); }
    if (s.status !== "cancelada") await db.from("subscriptions").update(upd).eq("id", s.id);
    return new Response("ok", { status: 200 });
  }

  // Cobrança mensal feita pelo Mercado Pago
  const paid = ap.payment?.status === "approved";
  if (!ap?.preapproval_id) return new Response("ok", { status: 200 });
  const paid = ap.payment?.status === "approved" || ap.status === "processed" && ap.payment?.status === "approved";
  if (!paid) return new Response("ok", { status: 200 });
  const { data: s } = await db.from("subscriptions").select("id,status").eq("mp_preapproval_id", String(ap.preapproval_id)).maybeSingle();
  if (!s || s.status === "cancelada") return new Response("ok", { status: 200 });
  // Um aviso repetido não prorroga duas vezes
  const mpId = String(ap.payment?.id ?? ap.id);
  const { error: dup } = await db.from("club_mp_payments").insert({ mp_id: mpId, subscription_id: s.id });
  if (dup) return new Response("ok", { status: 200 });
  const { error } = await db.rpc("club_extend", {
    p_sub: s.id, p_months: 1, p_method: "credito", p_amount: Number(ap.transaction_amount ?? 0) || null,
    p_note: `Mercado Pago ${mpId}`,
  });
  if (error) { console.error("[clube]", error); await db.from("club_mp_payments").delete().eq("mp_id", mpId); return new Response("erro", { status: 500 }); }
  return new Response("ok", { status: 200 });
}
