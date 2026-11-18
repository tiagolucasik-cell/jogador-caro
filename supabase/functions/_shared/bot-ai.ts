// Barbearia Jogador Caro · IA opcional do atendimento por WhatsApp
// Entende mensagens livres ("tem horário pra degradê sábado de manhã?") e devolve
// a intenção, o serviço, a data e a hora. O robô funciona sem isto; a IA só melhora
// o entendimento de frases fora do menu.
// Segredo: ANTHROPIC_API_KEY. Ligue em Painel → WhatsApp → "Usar IA".
import Anthropic from "npm:@anthropic-ai/sdk";

const KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const client = KEY ? new Anthropic({ apiKey: KEY }) : null;

const SCHEMA = {
  type: "object",
  properties: {
    intent: { type: "string", enum: ["agendar", "consultar", "cancelar", "precos", "info", "atendente", "saudacao", "outro"] },
    service_id: { type: "string", description: "id de um dos serviços da lista, ou vazio" },
    date: { type: "string", description: "YYYY-MM-DD, ou vazio" },
    time: { type: "string", description: "HH:MM em 24h, ou vazio" },
  },
  required: ["intent", "service_id", "date", "time"],
  additionalProperties: false,
};

export const aiAvailable = () => !!client;

export async function readIntent(text: string, ctx: { today: string; services: { id: string; name: string }[] }) {
  if (!client) return null;
  const weekday = new Date(ctx.today + "T12:00:00Z").toLocaleDateString("pt-BR", { weekday: "long", timeZone: "UTC" });
  const response = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    system:
      "Você classifica mensagens de clientes de uma barbearia no WhatsApp. " +
      "Intenções: agendar (quer marcar horário ou saber de vaga), consultar (quer ver seus horários), cancelar, " +
      "precos (valores/serviços), info (endereço, horário de funcionamento), atendente (quer falar com uma pessoa), " +
      "saudacao (só cumprimentou), outro. Preencha service_id apenas com um id da lista; date e time só se o cliente " +
      "indicar, convertendo expressões como 'amanhã', 'sábado', '3 da tarde'. Deixe vazio o que não souber.",
    messages: [{
      role: "user",
      content: `Hoje é ${weekday}, ${ctx.today}.\nServiços: ${JSON.stringify(ctx.services)}\n\nMensagem do cliente:\n"""${text}"""`,
    }],
  } as any);
  if (response.stop_reason === "refusal") return null;
  const block = response.content.find((b: any) => b.type === "text") as any;
  if (!block) return null;
  try { return JSON.parse(block.text); } catch { return null; }
}
