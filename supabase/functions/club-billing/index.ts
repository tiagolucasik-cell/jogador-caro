// Barbearia Jogador Caro · club-billing
// Mensalidade do clube no cartão, cobrada todo mês pelo Mercado Pago (assinatura "preapproval").
//   { action: "checkout", back_url }  → cliente logado: devolve o link do Mercado Pago para cadastrar o cartão
//   { action: "cancel" }              → cliente logado: cancela a cobrança automática (vale até o fim do mês pago)
//   { action: "cancel", subscription_id, now: true|false } → administrador: cancela a cobrança e, com now, encerra já
// Cada mensalidade aprovada chega pelo mp-webhook (aviso "subscription_authorized_payment"),
// que prorroga a assinatura e lança o valor no caixa.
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

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const MP_TOKEN = Deno.env.get("MP_ACCESS_TOKEN") ?? "";
const db = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

async function mpCancel(id: string | null) {
  if (!id || !MP_TOKEN) return true;
  const r = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${MP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "cancelled" }),
  });
  if (!r.ok) console.error("[mp cancel]", r.status, await r.text());
  return r.ok;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  let b: any;
  try { b = await req.json(); } catch { return json({ error: "Requisição inválida." }, 400); }

  // ---------- Administrador cancelando a assinatura de um cliente ----------
  if (b.action === "cancel" && b.subscription_id) {
    const adm = await requireAdmin(req);
    if (!adm.ok) return json({ error: adm.error }, adm.status);
    const { data: s } = await db.from("subscriptions").select("*").eq("id", b.subscription_id).maybeSingle();
    if (!s) return json({ error: "Assinatura não encontrada." }, 404);
    if (!(await mpCancel(s.mp_preapproval_id))) return json({ error: "O Mercado Pago não confirmou o cancelamento. Tente de novo." }, 502);
    const end = b.now || !s.paid_until || s.paid_until < today();
    await db.from("subscriptions").update({
      auto_renew: false, canceled_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      ...(end ? { status: "cancelada" } : {}),
    }).eq("id", s.id);
    return json({ ok: true, ended: end });
  }

  // ---------- Cliente logado ----------
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(token);
  const user = u?.user;
  if (!user?.email) return json({ error: "Entre na sua conta para continuar." }, 401);
  const { data: s } = await db.from("subscriptions").select("*, plans(name, price)")
    .eq("user_id", user.id).neq("status", "cancelada").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!s) return json({ error: "Você não tem uma assinatura do clube." }, 404);

  if (b.action === "cancel") {
    if (!(await mpCancel(s.mp_preapproval_id))) return json({ error: "Não foi possível cancelar agora. Tente de novo em instantes." }, 502);
    const end = !s.paid_until || s.paid_until < today();
    await db.from("subscriptions").update({
      auto_renew: false, canceled_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      ...(end ? { status: "cancelada" } : {}),
    }).eq("id", s.id);
    return json({ ok: true, ended: end });
  }

  if (b.action === "checkout") {
    if (!MP_TOKEN) return json({ error: "A cobrança no cartão ainda não foi configurada. Pague a mensalidade na barbearia." }, 500);
    const back = String(b.back_url ?? "");
    if (!/^https:\/\//.test(back)) return json({ error: "Endereço de retorno inválido. Configure o SITE_URL do site com https." }, 400);
    // Já tem uma cobrança automática ativa: não cria outra
    if (s.mp_preapproval_id && s.auto_renew) {
      const r0 = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(s.mp_preapproval_id)}`, { headers: { Authorization: `Bearer ${MP_TOKEN}` } });
      const pa = r0.ok ? await r0.json() : null;
      if (pa?.status === "authorized") return json({ error: "A cobrança automática já está ativa para esta assinatura." }, 409);
      if (pa?.status === "pending" && pa.init_point) return json({ url: pa.init_point });
    }
    const amount = Number(s.plans?.price ?? 0);
    if (!(amount > 0)) return json({ error: "Plano sem valor definido." }, 400);
    // Se ainda há dias pagos, a primeira cobrança no cartão começa quando eles acabarem
    const start = s.paid_until && s.paid_until >= today() ? new Date(`${s.paid_until}T12:00:00-03:00`).getTime() + 86400000 : null;
    const r = await fetch("https://api.mercadopago.com/preapproval", {
      method: "POST",
      headers: { Authorization: `Bearer ${MP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        reason: `Clube Jogador Caro · ${s.plans?.name ?? "Plano"}`,
        external_reference: s.id,
        payer_email: user.email,
        back_url: back,
        status: "pending",
        auto_recurring: {
          frequency: 1, frequency_type: "months", transaction_amount: amount, currency_id: "BRL",
          ...(start ? { start_date: new Date(start).toISOString() } : {}),
        },
      }),
    });
    const pa = await r.json().catch(() => ({}));
    if (!r.ok || !pa.init_point) {
      console.error("[mp preapproval]", r.status, JSON.stringify(pa));
      return json({ error: "Não foi possível abrir o pagamento agora. Tente novamente." }, 502);
    }
    await db.from("subscriptions").update({
      mp_preapproval_id: String(pa.id), billing: "automatico", auto_renew: true, canceled_at: null, updated_at: new Date().toISOString(),
    }).eq("id", s.id);
    return json({ url: pa.init_point });
  }

  return json({ error: "Ação inválida." }, 400);
});
