// Barbearia Jogador Caro · queue-call
// Chama o próximo cliente da fila de autoatendimento: marca como "chamado" (a tela do
// cliente mostra "É a sua vez") e manda o aviso no WhatsApp dele, se configurado.
// Só administradores logados. Pode deixar "Verify JWT" desativado: a função confere o login sozinha.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { sendText } from "../_shared/notify.ts";
import { requireAdmin } from "../_shared/admin.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const adm = await requireAdmin(req);
  if (!adm.ok) return json({ error: adm.error }, adm.status);

  const { id, barber_id } = await req.json().catch(() => ({}));
  const { data: q } = await db.from("queue").update({ status: "chamado", called_at: new Date().toISOString(), ...(barber_id ? { barber_id } : {}) })
    .eq("id", id).in("status", ["aguardando", "chamado"]).select("*, barbers(name)").maybeSingle();
  if (!q) return json({ error: "Cliente não está mais na fila." }, 404);

  const who = (q as any).barbers?.name ? ` com ${(q as any).barbers.name}` : "";
  let whatsapp = "pulado";
  try {
    whatsapp = await sendText(q.phone, `Olá, ${String(q.name).split(" ")[0]}! É a sua vez na *Barbearia Jogador Caro*. Por favor, dirija-se à cadeira${who}. 💈`);
  } catch (e) { whatsapp = "erro"; console.error("[fila]", e); }
  return json({ ok: true, whatsapp });
});
