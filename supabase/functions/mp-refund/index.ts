// Barbearia Jogador Caro · mp-refund
// Estorna um pagamento (Pix ou cartão) no Mercado Pago. Só administradores logados podem chamar.
// Segredos: MP_ACCESS_TOKEN. Pode deixar "Verify JWT" desativado: a função confere o login sozinha.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { requireAdmin } from "../_shared/admin.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const MP_TOKEN = Deno.env.get("MP_ACCESS_TOKEN") ?? "";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const adm = await requireAdmin(req);
  if (!adm.ok) return json({ error: adm.error }, adm.status);

  const { booking_id } = await req.json().catch(() => ({}));
  const { data: bk } = await db.from("bookings").select("*").eq("id", booking_id).maybeSingle();
  if (!bk) return json({ error: "Agendamento não encontrado." }, 404);
  if (!bk.mp_payment_id || bk.pay_status !== "pago") return json({ error: "Não há pagamento online aprovado para estornar." }, 400);

  const r = await fetch(`https://api.mercadopago.com/v1/payments/${bk.mp_payment_id}/refunds`, {
    method: "POST",
    headers: { Authorization: `Bearer ${MP_TOKEN}`, "Content-Type": "application/json", "X-Idempotency-Key": `refund-${bk.id}` },
    body: "{}",
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) { console.error(out); return json({ error: "O Mercado Pago não aceitou o estorno. Veja o pagamento no painel do Mercado Pago." }, 502); }

  await db.from("bookings").update({ pay_status: "estornado", status: bk.status === "concluido" ? "concluido" : "cancelado" }).eq("id", bk.id);
  return json({ ok: true });
});
