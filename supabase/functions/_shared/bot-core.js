// =====================================================================
//  Barbearia Jogador Caro · Atendimento automático pelo WhatsApp
//
//  Lógica pura, sem acesso direto a banco ou rede: tudo passa pelo objeto
//  "deps". Assim o mesmo arquivo roda no servidor (função whatsapp-bot)
//  e no modo demonstração do site.
//
//  Funciona SEM IA: menu numerado + palavras-chave + leitura de datas
//  ("amanhã", "sexta", "15/11", "16h30"). Com IA ligada, mensagens livres
//  ("tem horário pra degradê sábado de manhã?") são entendidas por deps.ai.
//
//  deps = {
//    now()                         -> "YYYY-MM-DDTHH:MM" (horário de São Paulo)
//    catalog()                     -> { services, barbers, settings, greeting }
//    busy(date)                    -> [{ barber_id, starts_at, ends_at }]
//    upcoming(phone)               -> [{ id, code, service_name, starts_at, barber_name, status, confirmed_at, pay_status, payment }]
//    clientName(phone)             -> string | null
//    createBooking({ service, barber_id, date, time, name, phone }) -> { ok:true, booking } | { ok:false, reason }
//    cancelBooking(id, phone)      -> "ok" | "prazo" | "nao_cancelavel" | "nao_encontrado"
//    confirmBooking(id, phone)     -> "ok" | "nao_encontrado"
//    getState(phone) / setState(phone, state)
//    handoff(phone)                -> robô fica em silêncio por 2 horas
//    notifyStaff(text)             -> avisa o responsável (WhatsApp/e-mail do barbeiro e do dono)
//    ai(text, ctx)                 -> opcional: { intent, service_id, date, time } | null
//  }
// =====================================================================

const pad = (n) => String(n).padStart(2, "0");
const brl = (v) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v) || 0);
const toMin = (s) => { const [h, m] = String(s).split(":").map(Number); return h * 60 + m; };
const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const parseYmd = (s) => { const [a, b, c] = s.split("-").map(Number); return new Date(Date.UTC(a, b - 1, c)); };
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addDays = (s, n) => { const d = parseYmd(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const dow = (s) => parseYmd(s).getUTCDay();
const first = (n) => String(n || "").trim().split(/\s+/)[0];
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const WD = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const WDN = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const MAX_UPCOMING = 2; // evita marcações vazias: no máximo 2 horários futuros por celular pelo WhatsApp

function dayLabel(date, today) {
  if (date === today) return "hoje";
  if (date === addDays(today, 1)) return "amanhã";
  const [, m, d] = date.split("-");
  return `${WD[dow(date)]}, ${d}/${m}`;
}
const whenText = (ts, today) => `${dayLabel(String(ts).slice(0, 10), today)} às ${String(ts).slice(11, 16)}`;

// ---------- Leitura de data e hora em português ----------
export function parseDate(text, today) {
  const t = norm(text);
  if (/depois de amanha/.test(t)) return addDays(today, 2);
  if (/\bamanha\b/.test(t)) return addDays(today, 1);
  if (/\bhoje\b/.test(t)) return today;
  const m = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (m) {
    let y = m[3] ? Number(m[3].length === 2 ? "20" + m[3] : m[3]) : Number(today.slice(0, 4));
    const cand = `${y}-${pad(+m[2])}-${pad(+m[1])}`;
    if (isNaN(parseYmd(cand).getTime()) || +m[2] > 12 || +m[1] > 31) return null;
    if (!m[3] && cand < today) y++;
    return `${y}-${pad(+m[2])}-${pad(+m[1])}`;
  }
  for (let i = 0; i < 7; i++) {
    if (new RegExp(`\\b${WDN[i]}\\b`).test(t)) {
      for (let k = 0; k < 7; k++) { const d = addDays(today, k); if (dow(d) === i) return d; }
    }
  }
  return null;
}
export function parseTime(text) {
  const t = norm(text);
  const m = t.match(/\b(\d{1,2})\s*(?::|h)\s*(\d{2})?\b/) || t.match(/\bas\s+(\d{1,2})\b/);
  if (!m) return null;
  const h = +m[1], mi = m[2] ? +m[2] : 0;
  if (h > 23 || mi > 59) return null;
  return `${pad(h)}:${pad(mi)}`;
}
function period(text) {
  const t = norm(text);
  if (/\bmanha\b/.test(t)) return [0, 720];
  if (/\btarde\b/.test(t)) return [720, 1080];
  if (/\bnoite\b/.test(t)) return [1080, 1440];
  return null;
}

// ---------- Horários livres ----------
async function freeOn(deps, cat, date, barberId, dur, nowStr) {
  const h = cat.settings.hours?.[String(dow(date))];
  if (!h) return [];
  const busy = (await deps.busy(date)).map((x) => {
    const toDayMin = (ts) => (String(ts).slice(0, 10) < date ? 0 : String(ts).slice(0, 10) > date ? 1440 : toMin(String(ts).slice(11, 16)));
    return { b: x.barber_id, s: toDayMin(x.starts_at), e: toDayMin(x.ends_at) };
  });
  const step = Math.max(10, +cat.settings.slot_interval || 30);
  const o = toMin(h[0]), c = toMin(h[1]);
  const nowM = nowStr.slice(0, 10) === date ? toMin(nowStr.slice(11, 16)) + 20 : -1;
  const barbers = barberId && barberId !== "any" ? cat.barbers.filter((b) => b.id === barberId) : cat.barbers;
  const out = [];
  for (let t = o; t + dur <= c; t += step) {
    if (t <= nowM) continue;
    const free = barbers.find((b) => !busy.some((x) => x.b === b.id && t < x.e && t + dur > x.s));
    if (free) out.push({ date, time: fromMin(t), barber_id: free.id });
  }
  return out;
}
async function suggest(deps, cat, st, nowStr, onlyDate, per) {
  const svc = cat.services.find((s) => s.id === st.svc);
  const today = nowStr.slice(0, 10);
  const out = [];
  const days = onlyDate ? [onlyDate] : [...Array(14)].map((_, i) => addDays(today, i));
  for (const d of days) {
    let list = await freeOn(deps, cat, d, st.barber || "any", svc.duration, nowStr);
    if (per) list = list.filter((x) => toMin(x.time) >= per[0] && toMin(x.time) < per[1]);
    // espalha as sugestões pelo dia (no máximo 3 por dia, com 1h de distância)
    let last = -999, n = 0;
    for (const x of list) {
      if (onlyDate ? out.length >= 8 : n >= 3) break;
      if (!onlyDate && toMin(x.time) - last < 60) continue;
      out.push(x); last = toMin(x.time); n++;
    }
    if (out.length >= 6 && !onlyDate) break;
  }
  return out.slice(0, onlyDate ? 8 : 6);
}

// ---------- Textos ----------
function menuText(cat, name) {
  const hi = name ? `Olá, ${first(name)}!` : "Olá!";
  const greet = cat.greeting ? `${cat.greeting}\n\n` : "";
  return `${hi} Aqui é o atendimento da *Barbearia Jogador Caro*.\n${greet}\nComo podemos ajudar? Responda com o número:\n\n*1* · Agendar horário\n*2* · Meus agendamentos\n*3* · Cancelar agendamento\n*4* · Serviços e valores\n*5* · Endereço e horário de funcionamento\n*6* · Falar com a equipe`;
}
function servicesText(cat) {
  return `Qual serviço deseja?\n\n${cat.services.map((s, i) => `*${i + 1}* · ${s.name} · ${brl(s.price)} (${s.duration} min)`).join("\n")}\n\nResponda com o número. Para voltar ao menu, envie *0*.`;
}
function slotsText(slots, today, cat, intro) {
  const many = cat.barbers.length > 1;
  const bn = (id) => cat.barbers.find((b) => b.id === id)?.name || "";
  return `${intro}\n\n${slots.map((s, i) => `*${i + 1}* · ${dayLabel(s.date, today)} às ${s.time}${many ? ` com ${bn(s.barber_id)}` : ""}`).join("\n")}\n\nResponda com o número, ou envie outro dia e horário (ex.: *sexta 15h* ou *20/11 às 10h*).`;
}
function infoText(cat) {
  const h = cat.settings.hours || {};
  const lines = [1, 2, 3, 4, 5, 6, 0].map((d) => `${WD[d][0].toUpperCase() + WD[d].slice(1)}: ${h[String(d)] ? `${h[String(d)][0]} às ${h[String(d)][1]}` : "fechado"}`);
  return `📍 ${cat.settings.address || "Consulte nosso endereço no site."}\n\n*Horário de funcionamento*\n${lines.join("\n")}\n\nEnvie *1* para agendar ou *0* para o menu.`;
}

// ---------- Intenção por palavras-chave (sem IA) ----------
function keywordIntent(text) {
  const t = norm(text);
  if (/\b(atendente|humano|pessoa|alguem|falar com)\b/.test(t)) return "atendente";
  if (/\bcancel/.test(t) || /\bdesmarc/.test(t)) return "cancelar";
  if (/\b(meus? (horario|agendamento)s?|tenho horario|meu horario|consultar)\b/.test(t)) return "consultar";
  if (/\b(preco|precos|valor|valores|quanto|tabela|servicos)\b/.test(t)) return "precos";
  if (/\b(endereco|onde fica|localizacao|abre|fecha|funcionamento)\b/.test(t)) return "info";
  if (/\b(agend|marcar|marca|horario|vaga|encaixe|corte|cortar|barba|degrade|disponivel)/.test(t)) return "agendar";
  return null;
}
function matchService(cat, text) {
  const t = norm(text);
  let best = null, score = 0;
  for (const s of cat.services) {
    const words = norm(s.name).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    const hit = words.filter((w) => t.includes(w)).length;
    if (hit > score || (hit === score && hit > 0 && words.length < (best?.w ?? 99))) { best = { s, w: words.length }; score = hit; }
  }
  return score ? best.s : null;
}

// ---------- Fluxo ----------
export async function handleMessage(deps, phone, rawText) {
  const text = String(rawText || "").trim().slice(0, 600);
  const t = norm(text);
  const nowStr = deps.now();
  const today = nowStr.slice(0, 10);
  const cat = await deps.catalog();
  cat.services = (cat.services || []).filter((s) => s.active !== false);
  cat.barbers = (cat.barbers || []).filter((b) => b.active !== false);
  let st = (await deps.getState(phone)) || {};
  const out = [];
  const save = async (s) => { st = s; await deps.setState(phone, s); };
  const reset = () => save({ step: "menu", ...(st.name ? { name: st.name } : {}) });
  const known = st.name || (await deps.clientName(phone));
  const svcOf = (id) => cat.services.find((s) => s.id === id);
  const num = /^\d{1,2}$/.test(t) ? +t : null;

  // Comandos que valem em qualquer etapa
  if (["0", "menu", "inicio", "voltar", "oi", "ola", "bom dia", "boa tarde", "boa noite"].includes(t)) {
    await reset(); return [menuText(cat, known)];
  }

  // Confirmação de presença (resposta ao lembrete)
  if (st.step === "presence") {
    if (num === 1 || /^(sim|confirmo|confirmar|confirmado|ok|pode confirmar|vou sim)\b/.test(t)) {
      const r = await deps.confirmBooking(st.id, phone);
      await reset();
      return [r === "ok" ? "Presença confirmada. Obrigado! Até lá. 💈" : "Não encontramos esse agendamento. Envie *2* para ver seus horários."];
    }
    if (num === 2 || /^(nao|não|cancela|cancelar|nao vou|desmarcar)\b/.test(t)) {
      await save({ ...st, step: "cancel_confirm", cancelId: st.id });
      return ["Deseja mesmo cancelar este horário?\n\n*1* · Sim, cancelar\n*2* · Não, manter"];
    }
  }
  // "Sim"/"confirmo" solto: confirma o próximo horário ainda não confirmado (até 48h)
  if (!st.step || st.step === "menu") {
    if (/^(sim|confirmo|confirmado|vou sim|confirmar presenca)\b/.test(t)) {
      const up = (await deps.upcoming(phone)).filter((b) => !b.confirmed_at && b.starts_at.slice(0, 10) <= addDays(today, 2));
      if (up.length) {
        await deps.confirmBooking(up[0].id, phone);
        return [`Presença confirmada para ${whenText(up[0].starts_at, today)}. Obrigado!`];
      }
    }
  }

  // ----- Etapas do agendamento -----
  if (st.step === "svc") {
    const s = num ? cat.services[num - 1] : matchService(cat, text);
    const other = !s && !num ? keywordIntent(text) : null;
    if (!s && (!other || other === "agendar")) return ["Não entendi. " + servicesText(cat)];
    if (s) {
      await save({ ...st, step: cat.barbers.length > 1 ? "barber" : "slot", svc: s.id, barber: cat.barbers.length > 1 ? null : cat.barbers[0]?.id });
      if (cat.barbers.length > 1) return [`Com qual profissional?\n\n*1* · Sem preferência (mais horários)\n${cat.barbers.map((b, i) => `*${i + 2}* · ${b.name}`).join("\n")}`];
      const d = !num && parseDate(text, today), h = !num && parseTime(text);
      if (d || h) return [await tryDateTime(deps, cat, st, save, nowStr, d || today, h, period(text), known)];
      return [await offerSlots(deps, cat, st, save, nowStr, null, null, `Ótimo: *${s.name}*. Estes são os próximos horários livres:`)];
    }
    await reset(); // pediu outra coisa (valores, endereço...): segue abaixo
  }
  if (st.step === "barber") {
    let b = "any";
    if (num && num >= 2 && cat.barbers[num - 2]) b = cat.barbers[num - 2].id;
    else if (num !== 1) { const f = cat.barbers.find((x) => t.includes(norm(first(x.name)))); if (f) b = f.id; else if (!/sem pref|qualquer|tanto faz/.test(t)) return ["Responda com o número do profissional, ou *1* para sem preferência."]; }
    await save({ ...st, step: "slot", barber: b });
    return [await offerSlots(deps, cat, st, save, nowStr, null, null, "Estes são os próximos horários livres:")];
  }
  if (st.step === "slot") {
    if (num && st.slots?.[num - 1]) return [await pickSlot(deps, cat, st, save, st.slots[num - 1], known, today)];
    const d = parseDate(text, today), h = parseTime(text);
    if (d || h) return [await tryDateTime(deps, cat, st, save, nowStr, d || st.slots?.[0]?.date || today, h, period(text), known)];
    return ["Responda com o número de um dos horários, ou envie um dia (ex.: *amanhã*, *sábado*, *22/11*). Para voltar ao menu, envie *0*."];
  }
  if (st.step === "name") {
    if (text.length < 3 || /\d{3,}/.test(text)) return ["Por favor, envie seu nome completo."];
    await save({ ...st, step: "confirm", name: text.slice(0, 60) });
    return [confirmText(cat, st, today)];
  }
  if (st.step === "confirm") {
    if (num === 1 || /^(sim|confirmo|confirmar|ok|pode)\b/.test(t)) {
      const svc = svcOf(st.svc);
      const ups = await deps.upcoming(phone);
      if (ups.length >= MAX_UPCOMING) { await reset(); return [`Você já possui ${ups.length} horários marcados. Para marcar outro, cancele um deles (envie *3*) ou fale com a equipe (envie *6*).`]; }
      const r = await deps.createBooking({ service: svc, barber_id: st.pick.barber_id, date: st.pick.date, time: st.pick.time, name: st.name, phone });
      if (!r.ok) {
        await save({ ...st, step: "slot" });
        return [await offerSlots(deps, cat, st, save, nowStr, st.pick.date, null, "Este horário acabou de ser ocupado. Veja outras opções:")];
      }
      await reset();
      const bk = r.booking;
      const bn = cat.barbers.find((b) => b.id === bk.barber_id)?.name || "";
      await deps.notifyStaff(`📲 *Agendamento pelo WhatsApp*\n${bk.client_name} · ${phone}\n${svc.name} com ${bn}\n${whenText(bk.starts_at, today)}\nPagamento na barbearia · Código ${bk.code}`);
      return [`✅ *Agendamento confirmado*\n\n${svc.name} com ${bn}\n${whenText(bk.starts_at, today)}\nValor: ${brl(svc.price)} (pagamento na barbearia)\nCódigo: ${bk.code}\n${cat.settings.address ? `📍 ${cat.settings.address}\n` : ""}\nAntes do horário enviaremos um lembrete pedindo a confirmação de presença. Se não puder comparecer, envie *3* para cancelar e liberar a cadeira.`];
    }
    if (num === 2 || /^(nao|não|cancelar|desistir)\b/.test(t)) { await reset(); return ["Tudo bem, nada foi marcado. Envie *1* quando quiser agendar ou *0* para o menu."]; }
    return [confirmText(cat, st, today)];
  }
  if (st.step === "cancel_pick") {
    const id = num && st.list?.[num - 1];
    if (!id) return ["Responda com o número do agendamento que deseja cancelar, ou *0* para o menu."];
    await save({ ...st, step: "cancel_confirm", cancelId: id });
    return ["Deseja mesmo cancelar este horário?\n\n*1* · Sim, cancelar\n*2* · Não, manter"];
  }
  if (st.step === "cancel_confirm") {
    if (num === 1 || /^(sim|cancela|cancelar|pode)\b/.test(t)) {
      const ups = await deps.upcoming(phone);
      const b = ups.find((x) => x.id === st.cancelId);
      const r = await deps.cancelBooking(st.cancelId, phone);
      await reset();
      if (r === "ok") {
        if (b) await deps.notifyStaff(`❌ *Cancelamento pelo WhatsApp*\n${b.client_name || known || phone} · ${phone}\n${b.service_name}, ${whenText(b.starts_at, today)}\nO horário voltou a ficar livre.`);
        return [`Agendamento cancelado e horário liberado.${b && b.pay_status === "pago" ? " Como já estava pago, a equipe fará o estorno." : ""} Envie *1* se desejar marcar outro horário.`];
      }
      if (r === "prazo") return ["O prazo para cancelar por aqui já passou, então o cancelamento precisa ser feito com a equipe. Envie *6* para falar com a equipe."];
      return ["Não foi possível cancelar este agendamento. Envie *6* para falar com a equipe."];
    }
    if (num === 2 || /^(nao|não|manter|deixa)\b/.test(t)) { await reset(); return ["Certo, o agendamento foi mantido. Envie *0* para o menu."]; }
    await reset(); // outra mensagem: segue como conversa nova
  }

  // ----- Menu / mensagem livre -----
  let intent = null, ai = null;
  if (num && num >= 1 && num <= 6) intent = ["agendar", "consultar", "cancelar", "precos", "info", "atendente"][num - 1];
  else {
    if (deps.ai) {
      try { ai = await deps.ai(text, { today, services: cat.services.map((s) => ({ id: s.id, name: s.name })) }); } catch (_) { ai = null; }
      if (ai && ai.intent && ai.intent !== "outro" && ai.intent !== "saudacao") intent = ai.intent;
    }
    if (!intent) intent = keywordIntent(text);
  }
  if (!intent) {
    await reset();
    return [menuText(cat, known)];
  }
  if (intent === "precos") { await reset(); return [`*Serviços e valores*\n\n${cat.services.map((s) => `${s.name} · ${brl(s.price)} (${s.duration} min)`).join("\n")}\n\nEnvie *1* para agendar.`]; }
  if (intent === "info") { await reset(); return [infoText(cat)]; }
  if (intent === "atendente") {
    await reset(); await deps.handoff(phone);
    await deps.notifyStaff(`🙋 *Cliente pediu atendimento* no WhatsApp\n${known || "Cliente"} · ${phone}\nMensagem: "${text}"`);
    return ["Certo. Um membro da equipe vai responder por aqui assim que possível. Enquanto isso, o atendimento automático fica pausado."];
  }
  if (intent === "consultar" || intent === "cancelar") {
    const ups = await deps.upcoming(phone);
    if (!ups.length) { await reset(); return ["Não encontramos agendamentos futuros para este número. Envie *1* para agendar."]; }
    const list = ups.map((b, i) => `*${i + 1}* · ${b.service_name}, ${whenText(b.starts_at, today)}${b.barber_name ? ` com ${b.barber_name}` : ""} · cód. ${b.code}${b.confirmed_at ? " ✔️" : ""}`).join("\n");
    if (intent === "consultar") { await reset(); return [`*Seus agendamentos*\n\n${list}\n\nPara cancelar, envie *3*.`]; }
    await save({ ...st, step: "cancel_pick", list: ups.map((b) => b.id) });
    return [`Qual agendamento deseja cancelar?\n\n${list}`];
  }
  // agendar
  if (!cat.services.length) { await reset(); return ["No momento não há serviços disponíveis para agendamento. Envie *6* para falar com a equipe."]; }
  const svc = (ai?.service_id && svcOf(ai.service_id)) || (!num ? matchService(cat, text) : null);
  const d = (ai?.date && /^\d{4}-\d{2}-\d{2}$/.test(ai.date) ? ai.date : null) || (!num ? parseDate(text, today) : null);
  const h = (ai?.time && /^\d{2}:\d{2}$/.test(ai.time) ? ai.time : null) || (!num ? parseTime(text) : null);
  if (!svc) { await save({ ...st, step: "svc" }); return [servicesText(cat)]; }
  const base = { name: st.name, step: "slot", svc: svc.id, barber: cat.barbers.length > 1 ? "any" : cat.barbers[0]?.id };
  await save(base);
  if (d || h) return [await tryDateTime(deps, cat, st, save, nowStr, d || today, h, period(text), known)];
  return [await offerSlots(deps, cat, st, save, nowStr, null, period(text), `*${svc.name}* · ${brl(svc.price)}. Estes são os próximos horários livres:`)];
}

async function offerSlots(deps, cat, st, save, nowStr, onlyDate, per, intro) {
  const today = nowStr.slice(0, 10);
  const slots = await suggest(deps, cat, st, nowStr, onlyDate, per);
  if (!slots.length) {
    if (onlyDate) return `Não há horários livres ${dayLabel(onlyDate, today)}${per ? " nesse período" : ""}. Envie outro dia (ex.: *amanhã*, *sábado*) ou *0* para o menu.`;
    return "Não há horários livres nos próximos 14 dias. Envie *6* para falar com a equipe.";
  }
  await save({ ...st, step: "slot", slots });
  return slotsText(slots, today, cat, intro);
}
async function tryDateTime(deps, cat, st, save, nowStr, date, time, per, known) {
  const today = nowStr.slice(0, 10);
  if (date < today) return "Essa data já passou. Envie outro dia.";
  if (!cat.settings.hours?.[String(dow(date))]) return `A barbearia não abre ${dayLabel(date, today)}. Envie outro dia.`;
  if (time) {
    const svc = cat.services.find((s) => s.id === st.svc);
    const free = await freeOn(deps, cat, date, st.barber || "any", svc.duration, nowStr);
    const hit = free.find((x) => x.time === time);
    if (hit) return pickSlot(deps, cat, st, save, hit, known, today);
    return offerSlots(deps, cat, st, save, nowStr, date, null, `${time} ${dayLabel(date, today)} não está disponível. Horários livres nesse dia:`);
  }
  return offerSlots(deps, cat, st, save, nowStr, date, per, `Horários livres ${dayLabel(date, today)}:`);
}
async function pickSlot(deps, cat, st, save, slot, known, today) {
  if (!known) { await save({ ...st, step: "name", pick: slot }); return "Para concluir, qual é o seu nome completo?"; }
  const ns = { ...st, step: "confirm", pick: slot, name: known };
  await save(ns);
  return confirmText(cat, ns, today);
}
function confirmText(cat, st, today) {
  const svc = cat.services.find((s) => s.id === st.svc);
  const bn = cat.barbers.find((b) => b.id === st.pick.barber_id)?.name || "";
  return `Confira os dados:\n\n*${svc.name}* · ${brl(svc.price)}\n${bn ? `Com ${bn}\n` : ""}${dayLabel(st.pick.date, today)} às ${st.pick.time}\nNome: ${st.name}\nPagamento na barbearia\n\n*1* · Confirmar\n*2* · Desistir`;
}
