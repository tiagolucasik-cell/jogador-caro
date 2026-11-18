// Barbearia Jogador Caro · send-reminders
// Manda o lembrete (WhatsApp e e-mail) para quem tem horário nas próximas 24 horas.
// Roda de hora em hora pelo agendador do Supabase (pg_cron). Veja o LEIA-ME, passo 6.
// Segredos: CRON_SECRET (qualquer senha longa; a mesma vai no agendador) + os do aviso (_shared/notify.ts).
// IMPORTANTE: desative "Verify JWT" nesta função. A proteção é o CRON_SECRET.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { notifyStaff, remindBooking } from "../_shared/notify.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SECRET = Deno.env.get("CRON_SECRET") ?? "";

// "agora" no fuso de São Paulo, como "YYYY-MM-DDTHH:MM:SS"
function nowSP(plusMin = 0) {
  const d = new Date(Date.now() + plusMin * 60000);
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}:${g("second")}`;
}

Deno.serve(async (req) => {
  if (!SECRET || req.headers.get("x-cron-secret") !== SECRET) return new Response("não autorizado", { status: 401 });

  // Não manda mensagem de madrugada
  const hour = Number(nowSP().slice(11, 13));
  if (hour < 8 || hour >= 21) return Response.json({ enviados: 0, motivo: "fora do horário (8h às 21h)" });

  const { data, error } = await db.from("bookings")
    .select("id,payment,pay_status,created_at")
    .eq("status", "confirmado")
    .is("reminded_at", null)
    .gt("starts_at", nowSP(60))          // começa daqui a mais de 1 hora
    .lte("starts_at", nowSP(24 * 60))    // e em até 24 horas
    .lt("created_at", new Date(Date.now() - 2 * 3600e3).toISOString()) // marcado há mais de 2 horas
    .limit(200);
  if (error) { console.error(error); return new Response("erro ao buscar", { status: 500 }); }

  // Só quem está pago ou vai pagar no balcão (Pix pendente é cancelado sozinho se não pagar)
  const due = (data ?? []).filter((b) => b.pay_status === "pago" || b.payment === "local");
  let ok = 0;
  for (const b of due) {
    try { await remindBooking(db, b.id); ok++; } catch (e) { console.error("[lembrete]", e); }
  }

  // Sem marcações vazias: se o cliente recebeu o lembrete, não pagou e não confirmou presença
  // até X horas antes (Painel → WhatsApp), o responsável recebe um alerta para ligar ou liberar a cadeira.
  let alertas = 0;
  const { data: bot } = await db.from("bot_settings").select("enabled,confirm_hours").eq("id", 1).maybeSingle();
  if (bot?.enabled) {
    const { data: pend } = await db.from("bookings")
      .select("id,code,client_name,phone,service_name,starts_at,barber_id")
      .eq("status", "confirmado").neq("pay_status", "pago")
      .not("reminded_at", "is", null).is("confirmed_at", null).is("noconfirm_alerted_at", null)
      .gt("starts_at", nowSP()).lte("starts_at", nowSP((bot.confirm_hours ?? 3) * 60))
      .limit(50);
    for (const b of pend ?? []) {
      const { data: claimed } = await db.from("bookings").update({ noconfirm_alerted_at: new Date().toISOString() })
        .eq("id", b.id).is("noconfirm_alerted_at", null).select("id");
      if (!claimed?.length) continue;
      try {
        await notifyStaff(db, `⚠️ *Cliente não confirmou presença*\n${b.client_name} · ${b.phone}\n${b.service_name} às ${String(b.starts_at).slice(11, 16)} (${String(b.starts_at).slice(8, 10)}/${String(b.starts_at).slice(5, 7)})\nCódigo ${b.code}. Ligue para o cliente ou libere o horário no painel.`, b.barber_id);
        alertas++;
      } catch (e) { console.error("[alerta]", e); }
    }
  }
  return Response.json({ enviados: ok, verificados: data?.length ?? 0, alertas_sem_confirmacao: alertas });
});
