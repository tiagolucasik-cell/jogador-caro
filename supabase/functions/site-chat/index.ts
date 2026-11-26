// Barbearia Jogador Caro · site-chat
// IA opcional do assistente do site. O assistente responde sozinho, no navegador,
// as perguntas mais comuns (preços, horários livres, endereço, clube, loja...).
// Só as perguntas que ele não entende chegam aqui.
//
// A IA só conversa: não agenda, não cancela e não vê dados de clientes.
// Quem agenda é o próprio site, com os botões do assistente.
//
// Segredo: ANTHROPIC_API_KEY. Ligue em Painel → WhatsApp → "Usar IA no chat do site".
// Rode o supabase/chat-site.sql antes.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import Anthropic from "npm:@anthropic-ai/sdk";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const client = KEY ? new Anthropic({ apiKey: KEY }) : null;
const brl = (v: unknown) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v) || 0);
const WD = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

// Limite simples por aparelho/rede: 12 perguntas a cada 10 minutos (por instância da função)
const hits = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now(), list = (hits.get(ip) ?? []).filter((t) => now - t < 600e3);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 12;
}

async function facts() {
  const [s, b, st, pl, pr] = await Promise.all([
    db.from("services").select("name,price,duration,description").eq("active", true).order("sort").order("price"),
    db.from("barbers").select("name,role").eq("active", true).order("sort"),
    db.from("settings").select("*").eq("id", 1).single(),
    db.rpc("public_plans"),
    db.rpc("public_products"),
  ]);
  const S: any = st.data ?? {};
  const hours = [1, 2, 3, 4, 5, 6, 0].map((d) => {
    const h = S.hours?.[String(d)], p = S.breaks?.[String(d)];
    return `${WD[d]}: ${h ? `${h[0]} às ${h[1]}${Array.isArray(p) ? ` (pausa ${p[0]}–${p[1]})` : ""}` : "fechado"}`;
  }).join("\n");
  const inst = Number(S.max_installments ?? 3) > 1 ? `até ${S.max_installments ?? 3}x sem juros a partir de ${brl(S.installment_min ?? 100)}` : "crédito à vista ou débito";
  return [
    `Endereço: ${S.address ?? ""}`,
    `WhatsApp: ${S.whatsapp ?? ""}`,
    `Horário de funcionamento:\n${hours}`,
    `Serviços:\n${(s.data ?? []).map((x: any) => `- ${x.name}: ${brl(x.price)}, ${x.duration} min${x.description ? ` (${x.description})` : ""}`).join("\n")}`,
    `Profissionais: ${(b.data ?? []).map((x: any) => `${x.name}${x.role ? ` (${x.role})` : ""}`).join(", ")}`,
    `Pagamento no agendamento online: Pix ou cartão de crédito/débito pelo Mercado Pago; ${inst}.`,
    `Cancelamento: pelo site, em Entrar → Próximos horários, até ${S.cancel_hours ?? 2} hora(s) antes.`,
    (pl.data ?? []).length ? `Clube de assinaturas:\n${(pl.data as any[]).map((p) => `- ${p.name}: ${brl(p.price)}/mês, ${p.uses_per_month ? `${p.uses_per_month} atendimentos/mês` : "ilimitado"}${(p.service_names ?? []).length ? `, inclui ${p.service_names.join(", ")}` : ""}${Number(p.product_discount) ? `, ${p.product_discount}% off em produtos` : ""}`).join("\n")}` : "",
    (pr.data ?? []).length ? `Loja (retirada na barbearia, pagamento na retirada): ${(pr.data as any[]).slice(0, 25).map((p) => `${p.name} ${brl(p.price)}`).join("; ")}` : "",
  ].filter(Boolean).join("\n\n");
}

const SYSTEM =
  "Você é o assistente do site da Barbearia Jogador Caro. Responda em português do Brasil, em tom simpático e direto, " +
  "com no máximo 4 frases curtas e sem markdown (pode usar *negrito* com asteriscos). Use SOMENTE as informações da barbearia abaixo; " +
  "se não souber, diga que não tem essa informação e sugira falar no WhatsApp. Nunca invente preço, horário livre, promoção ou regra. " +
  "Você não agenda, não cancela e não consulta dados de clientes: para agendar, diga para tocar em *Agendar* no site " +
  "(ou escrever 'agendar' aqui no chat); para ver ou cancelar horários, em *Entrar*. Não peça dados pessoais. " +
  "Assuntos fora da barbearia: responda em uma frase que só pode ajudar com a barbearia.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "método inválido" }, 405);
  let body: any = {};
  try { body = await req.json(); } catch { /* corpo vazio */ }
  const text = String(body?.text ?? "").trim().slice(0, 500);
  if (!text) return json({ reply: null });

  const { data: cfg } = await db.from("bot_settings").select("site_ai,site_ai_daily").eq("id", 1).maybeSingle();
  if (!client || !cfg?.site_ai) return json({ reply: null, off: true });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
  if (tooMany(ip)) return json({ reply: null, limit: true });
  const { data: ok } = await db.rpc("site_chat_tick", { p_limit: Number(cfg.site_ai_daily ?? 200) });
  if (!ok) return json({ reply: null, limit: true });

  // Últimas mensagens da conversa (só texto, curtas) para entender "e quanto custa?"
  const hist = (Array.isArray(body.history) ? body.history : []).slice(-6)
    .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string" && m.text.trim())
    .map((m: any) => ({ role: m.role, content: m.text.slice(0, 600) }));
  while (hist.length && hist[0].role !== "user") hist.shift();
  const messages: any[] = [];
  for (const m of hist) { if (messages.length && messages[messages.length - 1].role === m.role) messages[messages.length - 1].content += "\n" + m.content; else messages.push(m); }
  if (messages.length && messages[messages.length - 1].role === "user") messages.pop();
  messages.push({ role: "user", content: text });

  try {
    const today = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: `${SYSTEM}\n\nHoje é ${today}.\n\nInformações da barbearia:\n${await facts()}`,
      messages,
    } as any);
    if (response.stop_reason === "refusal") return json({ reply: null });
    const reply = response.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("").trim();
    return json({ reply: reply ? reply.slice(0, 1200) : null });
  } catch (e) {
    console.error("[site-chat]", e);
    return json({ reply: null });
  }
});
