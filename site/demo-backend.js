// =============================================================
//  MODO DEMONSTRAÇÃO · Barbearia Jogador Caro
//  Simula o Supabase dentro do navegador (dados no localStorage),
//  para testar o sistema inteiro sem configurar nada.
//  Ative abrindo o site com ?demo no endereço (ex.: index.html?demo).
//  Em produção este arquivo é ignorado.
// =============================================================
(function () {
  // Site do cliente e painel guardam o login separado, como no sistema real
const KEY = 'jc-demo-v8', AUTH = window.JC_PAGE === 'admin' ? 'jc-demo-auth-equipe' : 'jc-demo-auth-cliente';
  // Login fixo da demonstração (no sistema real, a senha é a do Supabase)
  // Senha do admin pode ser trocada no painel; volta ao padrão em "Recomeçar do zero"
  const PASSK = 'jc-demo-pass', MFAK = 'jc-demo-mfa', LASTK = 'jc-demo-last';
  const CREDS = { email: 'admin@jogadorcaro.com.br', password: 'jogador123' };
  // E-mails extras de administrador na demonstração: ficam em site/demo-local.js (só no seu computador, fora do Git)
  const ADMIN_EMAILS = [CREDS.email, ...(Array.isArray(window.JC_DEMO_ADMINS) ? window.JC_DEMO_ADMINS : []).map(e => String(e).trim().toLowerCase()).filter(Boolean)];
  const isAdminEmail = em => ADMIN_EMAILS.includes(String(em || '').trim().toLowerCase());
  const curPass = () => { try { return localStorage.getItem(PASSK) || CREDS.password; } catch (e) { return CREDS.password; } };
  const mfaGet = () => { try { return JSON.parse(localStorage.getItem(MFAK)) || null; } catch (e) { return null; } };
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const fromMin = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36));
  const nowLocal = () => { const d = new Date(); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const addMinTs = (ts, m) => { const d = new Date(ts.replace('T', ' ').replace(/-/g, '/')); d.setMinutes(d.getMinutes() + m); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`; };
  const isoNow = () => new Date().toISOString();
  const digits = s => String(s || '').replace(/\D/g, '');
  const clone = o => JSON.parse(JSON.stringify(o));
  function genCode() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = 'JC'; for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }

  // Fotos de exemplo (Unsplash). No sistema real, troque pelas fotos dos cortes em Painel → Portfólio.
  // [id da foto, legenda, índice do serviço relacionado]
  const GALLERY = [
    ['1618049049816-43a00d5b0c3d', 'Topete com degradê', 2],
    ['1630827020718-3433092696e7', 'Degradê com barba desenhada', 4],
    ['1568339434343-2a640a1a9946', 'Degradê com risco na navalha', 2],
    ['1562004760-aceed7bb0fe3', 'Pompadour clássico', 1],
    ['1578390432942-d323db577792', 'Crop texturizado', 1],
    ['1629189784191-9afdcbcb0398', 'Barba cheia alinhada', 3],
    ['1764592358977-a181a6e71af4', 'Flat top com degradê', 2],
    ['1599834562135-b6fc90e642ca', 'Social com barba curta', 4],
    ['1521572267360-ee0c2909d518', 'Cabelo médio e barba', 0],
    ['1599011176306-4a96f1516d4d', 'Barba na tesoura', 3],
    ['1648221122323-572c13a31663', 'Acabamento na máquina', 2],
    ['1567894340315-735d7c361db0', 'Platinado', 8],
  ];
  // Exemplos de retorno e de encaixe na agenda
  function withExtras(bookings, services, barbers) {
    const today = ymd(new Date());
    const done = bookings.filter(b => b.status === 'concluido' && b.starts_at.slice(0, 10) < today).slice(-3);
    done.forEach((p, i) => {
      let d = ymd(addDays(new Date(), 4 + i * 3)); if (new Date(d + 'T12:00:00').getDay() === 0) d = ymd(addDays(new Date(d + 'T12:00:00'), 1));
      const st = `${d}T${pad(17 - i)}:30:00`;
      const r = { ...p, id: uid(), code: genCode(), kind: 'retorno', parent_id: p.id, price: 0, duration: 15, service_name: p.service_name + ' · retorno', starts_at: st, ends_at: addMinTs(st, 15), status: 'confirmado', pay_status: 'aguardando', payment: 'local', source: 'balcao', mp_payment_id: null, card_brand: null, card_last4: null, confirmed_at: null, paid_method: null };
      if (!bookings.some(b => b.barber_id === r.barber_id && b.status !== 'cancelado' && b.starts_at < r.ends_at && b.ends_at > r.starts_at)) bookings.push(r);
    });
    return bookings;
  }

  // ---------- Dados de exemplo ----------
  function seed() {
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; // aleatório fixo
    const pick = a => a[Math.floor(rnd() * a.length)];
    const hours = { 0: null, 1: ['09:00', '20:00'], 2: ['09:00', '20:00'], 3: ['09:00', '20:00'], 4: ['09:00', '20:00'], 5: ['09:00', '21:00'], 6: ['08:00', '18:00'] };
    const services = [
      ['Combo Jogador Caro', 'Corte, barba, sobrancelha e hidratação capilar.', 120, 90, true, 0],
      ['Corte Social', 'Tesoura e máquina, finalização com pomada.', 45, 30, false, 1],
      ['Degradê', 'Fade navalhado com acabamento na navalha.', 55, 45, false, 2],
      ['Barba Completa', 'Toalha quente, navalha e balm hidratante.', 40, 30, false, 3],
      ['Corte + Barba', 'O combo clássico, com toalha quente.', 85, 60, false, 4],
      ['Pezinho e Acabamento', 'Contorno, nuca e laterais entre um corte e outro.', 20, 15, false, 5],
      ['Sobrancelha', 'Limpeza e desenho na navalha.', 15, 15, false, 6],
      ['Pigmentação', 'Preenchimento de falhas no corte ou na barba.', 35, 30, false, 7],
      ['Platinado', 'Descoloração global com matização.', 160, 120, false, 8],
    ].map(([name, description, price, duration, featured, sort]) => ({ id: uid(), name, description, price, duration, active: true, featured, sort, created_at: isoNow() }));
    const barbers = [
      ['Alex', 'Barbeiro · corte, barba e acabamento', 1, 0, 0],
    ].map(([name, role, sort, cs, cp]) => ({ id: uid(), name, role, active: true, sort, commission_service: cs, commission_product: cp, created_at: isoNow() }));
    const products = [
      ['Gel Fixador Extra Forte', 'Géis', 32, 12, 18, 4, 'Fixação máxima o dia todo, sem deixar resíduo branco. Ideal para topetes e penteados para trás.', 'pote', true],
      ['Gel Efeito Molhado', 'Géis', 34, 13, 14, 4, 'Brilho intenso e acabamento molhado com fixação forte. Sai fácil na lavagem.', 'bisnaga', false],
      ['Gel Cola Black', 'Géis', 29, 11, 3, 3, 'Gel cola de alta fixação para cabelos curtos, cachos definidos e baby hair.', 'pote', false],
      ['Pomada Modeladora Matte', 'Pomadas e ceras', 45, 18, 12, 4, 'Efeito seco e natural, fixação média. Remodela ao longo do dia.', 'lata', true],
      ['Pomada Brilho Clássica', 'Pomadas e ceras', 42, 16, 8, 4, 'Base d\'água com brilho clássico de barbearia. Penteados alinhados e elegantes.', 'lata', false],
      ['Cera Modeladora Forte', 'Pomadas e ceras', 39, 15, 9, 3, 'Textura e separação de mechas com fixação forte e acabamento semibrilho.', 'pote', false],
      ['Pó Texturizador', 'Finalizadores', 49, 19, 7, 2, 'Volume instantâneo na raiz com acabamento invisível. Basta polvilhar e modelar.', 'frasco', false],
      ['Spray Fixador', 'Finalizadores', 38, 14, 6, 2, 'Finaliza e mantém o penteado no lugar, mesmo com vento e umidade.', 'spray', false],
      ['Óleo para Barba 30ml', 'Barba', 55, 22, 10, 3, 'Hidrata os fios e a pele, reduz a coceira e deixa a barba macia e perfumada.', 'oleo', true],
      ['Balm Pós-barba', 'Barba', 48, 19, 6, 3, 'Acalma a pele depois do barbear e ajuda a evitar irritações.', 'bisnaga', false],
      ['Shampoo Antiqueda', 'Cuidados', 60, 25, 5, 2, 'Limpeza suave com ativos que fortalecem a raiz.', 'frasco', false],
      ['Minoxidil 5%', 'Cuidados', 89, 48, 1, 2, 'Estimula o crescimento da barba e preenche falhas. Uso diário.', 'oleo', false],
      ['Cerveja Long Neck', 'Bar', 12, 5, 24, 12, '', 'lata', false], ['Refrigerante Lata', 'Bar', 7, 3, 18, 12, '', 'lata', false],
    ].map(([name, category, price, cost, stock, min_stock, description, pack, featured]) => ({ id: uid(), name, category, price, cost, stock, min_stock, description, pack, featured, image_url: '', online: category !== 'Bar', active: true, created_at: isoNow() }));

    const first = ['Lucas', 'Gabriel', 'Mateus', 'Pedro', 'João', 'Rafael', 'Bruno', 'Felipe', 'Gustavo', 'Henrique', 'Vinícius', 'Leonardo', 'André', 'Caio', 'Eduardo', 'Igor', 'Murilo', 'Otávio', 'Renan', 'Samuel', 'Thiago', 'Vitor', 'Wesley', 'Yuri', 'Daniel', 'Marcos', 'Paulo', 'Ricardo', 'Sérgio', 'Fábio', 'Alexandre', 'Diego', 'Rodrigo', 'Heitor', 'Enzo', 'Davi', 'Arthur', 'Bernardo', 'Nicolas', 'Lorenzo'];
    const last = ['Silva', 'Souza', 'Oliveira', 'Lima', 'Pereira', 'Costa', 'Almeida', 'Ferreira', 'Rodrigues', 'Gomes', 'Martins', 'Araújo', 'Ribeiro', 'Carvalho', 'Barbosa'];
    const people = first.map((f, i) => {
      const n = `${f} ${last[i % last.length]}`;
      return { name: n, phone: `119${String(80000000 + i * 137911).slice(0, 8)}`, email: `${f.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}.${last[i % last.length].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}@email.com`, w: i < 12 ? 3 : i < 28 ? 2 : 1 };
    });
    const weighted = people.flatMap(p => Array(p.w).fill(p));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const bookings = [], sales = [];
    const svcW = [services[1], services[1], services[2], services[2], services[2], services[4], services[4], services[3], services[0], services[5], services[6], services[7], services[8]];
    for (let off = -75; off <= 10; off++) {
      const d = addDays(today, off), ds = ymd(d), h = hours[d.getDay()];
      if (!h) continue;
      for (const br of barbers) {
        let t = toMin(h[0]) + Math.floor(rnd() * 3) * 30;
        const end = toMin(h[1]);
        const density = off > 2 ? 0.35 : off > 0 ? 0.55 : 0.68;
        while (t < end - 30) {
          const svc = pick(svcW);
          if (t + svc.duration > end) break;
          if (rnd() < density) {
            const p = pick(weighted);
            const st = `${ds}T${fromMin(t)}:00`, en = `${ds}T${fromMin(t + svc.duration)}:00`;
            const past = off < 0 || (off === 0 && t + svc.duration < new Date().getHours() * 60 + new Date().getMinutes());
            const rp = rnd();
            const payment = rp < 0.38 ? 'pix' : rp < 0.55 ? 'card' : 'local';
            const cancelled = rnd() < 0.05;
            const b = {
              id: uid(), code: genCode(), service_id: svc.id, service_name: svc.name, price: svc.price, duration: svc.duration,
              barber_id: br.id, starts_at: st, ends_at: en, client_name: p.name, phone: p.phone, email: payment === 'local' ? '' : p.email,
              notes: '', payment, pay_status: 'aguardando', status: 'confirmado', mp_payment_id: payment === 'local' ? null : String(10000000 + Math.floor(rnd() * 8999999)),
              card_brand: payment === 'card' ? pick(['visa', 'master', 'elo']) : null, card_last4: payment === 'card' ? String(1000 + Math.floor(rnd() * 8999)) : null,
              installments: 1, pix_qr: null, pix_qr_base64: null, pix_expires_at: null, paid_method: null, created_at: isoNow(),
              kind: 'normal', source: payment === 'local' ? 'balcao' : 'site', parent_id: null, confirmed_at: payment === 'local' ? null : isoNow(),
            };
            if (payment !== 'local') b.pay_status = 'pago';
            if (cancelled) { b.status = 'cancelado'; if (b.pay_status === 'pago') b.pay_status = 'estornado'; }
            else if (past) {
              b.status = 'concluido';
              const extra = rnd() < 0.22 ? pick(products) : null;
              if (payment === 'local' || extra) {
                const method = pick(['dinheiro', 'pix', 'pix', 'debito', 'credito']);
                const items = [];
                if (payment === 'local') items.push({ kind: 'service', ref_id: svc.id, name: svc.name, qty: 1, price: svc.price, cost: 0 });
                if (extra) items.push({ kind: 'product', ref_id: extra.id, name: extra.name, qty: 1, price: extra.price, cost: extra.cost });
                const sub = items.reduce((s, i) => s + i.qty * i.price, 0);
                sales.push({ id: uid(), created_at: new Date(`${ds}T${fromMin(t + svc.duration)}:00`).toISOString(), day: ds, booking_id: payment === 'local' ? b.id : null, barber_id: br.id, client_name: p.name, phone: p.phone, items, subtotal: sub, discount: 0, total: sub, method, status: 'ok', notes: '' });
                if (payment === 'local') { b.pay_status = 'pago'; b.paid_method = method; }
              }
            }
            bookings.push(b);
            t += svc.duration;
          } else t += 30;
        }
      }
    }
    // Clientes com ficha completa (aniversário e observações)
    const clients = people.slice(0, 10).map((p, i) => {
      const bd = addDays(today, i * 9 - 4);
      return { phone: p.phone, name: p.name, email: p.email, birthday: `${1985 + i}-${pad(bd.getMonth() + 1)}-${pad(bd.getDate())}`, notes: i % 3 === 0 ? 'Prefere degradê baixo, máquina 1 nas laterais.' : '', created_at: isoNow() };
    });
    clients.push({ phone: '11955554444', name: 'Carlos Menezes', email: '', birthday: null, notes: 'Cadastrado no balcão.', created_at: isoNow() });

    // Despesas: fixas (mensais), variáveis, contas a pagar e uma compra parcelada
    const expenses = [];
    const todayS = ymd(today);
    const gid = { aluguel: uid(), internet: uid(), cadeira: uid() };
    for (let m = 2; m >= -1; m--) {
      const base = new Date(today.getFullYear(), today.getMonth() - m, 1);
      const fixed = [[5, 'Aluguel do salão', 'Aluguel', 3500, 'fixa', 'mensal', gid.aluguel], [10, 'Conta de energia', 'Energia/Água', 480 + Math.round(rnd() * 90), 'fixa', 'unica', null], [10, 'Conta de água', 'Energia/Água', 120, 'fixa', 'unica', null], [12, 'Internet e telefone', 'Internet', 150, 'fixa', 'mensal', gid.internet], [15, 'Reposição de produtos', 'Produtos/Estoque', 900 + Math.round(rnd() * 300), 'variavel', 'unica', null], [20, 'Anúncios Instagram', 'Marketing', 300, 'variavel', 'unica', null], [25, 'Lâminas, toalhas e descartáveis', 'Materiais', 260, 'variavel', 'unica', null]];
      for (const [day, description, category, amount, kind, recurrence, group_id] of fixed) {
        const ds = ymd(new Date(base.getFullYear(), base.getMonth(), day));
        if (m === -1 && !group_id) continue; // mês que vem: só as recorrentes já lançadas
        const paid = ds <= todayS && !(m === 0 && description === 'Conta de água');   // a conta de água deste mês ficou em atraso
        expenses.push({ id: uid(), day: ds, description, category, amount, barber_id: null, kind, recurrence, group_id, installment: group_id ? 3 - m : null, installments: group_id ? 12 : null, status: paid ? 'pago' : 'pendente', paid_on: paid ? ds : null, created_at: isoNow() });
      }
    }
    // Cadeira nova parcelada em 6x (2 parcelas pagas)
    for (let i = 0; i < 6; i++) {
      const ds = ymd(new Date(today.getFullYear(), today.getMonth() - 2 + i, 8));
      const paid = ds <= todayS;
      expenses.push({ id: uid(), day: ds, description: 'Cadeira hidráulica nova', category: 'Materiais', amount: 450, barber_id: null, kind: 'variavel', recurrence: 'parcelada', group_id: gid.cadeira, installment: i + 1, installments: 6, status: paid ? 'pago' : 'pendente', paid_on: paid ? ds : null, created_at: isoNow() });
    }

    // Bloqueios: almoço amanhã e uma folga
    const tm = ymd(addDays(today, 1)), fo = ymd(addDays(today, 3));
    const blocks = [
      { id: uid(), barber_id: barbers[0].id, starts_at: `${tm}T12:00:00`, ends_at: `${tm}T13:00:00`, reason: 'Almoço', created_at: isoNow() },
      { id: uid(), barber_id: barbers[0].id, starts_at: `${fo}T09:00:00`, ends_at: `${fo}T14:00:00`, reason: 'Folga (manhã)', created_at: isoNow() },
    ];
    // Libera conflitos com os bloqueios de exemplo
    const clash = b => blocks.some(k => (k.barber_id === b.barber_id) && b.starts_at < k.ends_at && b.ends_at > k.starts_at);
    return {
      services, barbers, products, clients, expenses, blocks, sales,
      bookings: withExtras(bookings.filter(b => !clash(b)), services, barbers),
      gallery: GALLERY.map(([img, title, svc], i) => ({ id: uid(), image_url: `https://images.unsplash.com/photo-${img}?w=900&q=75&auto=format&fit=crop`, title, service_id: svc != null ? services[svc].id : null, sort: i + 1, active: true, created_at: isoNow() })),
      queue: [
        { id: uid(), token: uid(), name: 'Marcelo Antunes', phone: '11977771111', service_id: services[1].id, service_name: services[1].name, duration: services[1].duration, barber_id: null, status: 'aguardando', booking_id: null, created_at: new Date(Date.now() - 18 * 60000).toISOString(), called_at: null },
        { id: uid(), token: uid(), name: 'Roberto Lima', phone: '11977772222', service_id: services[3].id, service_name: services[3].name, duration: services[3].duration, barber_id: null, status: 'aguardando', booking_id: null, created_at: new Date(Date.now() - 6 * 60000).toISOString(), called_at: null },
      ],
      orders: [
        { id: uid(), code: 'PK7M2Q', client_name: 'Felipe Ribeiro', phone: '11988776655', items: [{ product_id: products[0].id, name: products[0].name, qty: 1, price: products[0].price }, { product_id: products[3].id, name: products[3].name, qty: 1, price: products[3].price }], total: products[0].price + products[3].price, pickup: 'balcao', notes: '', status: 'novo', created_at: new Date(Date.now() - 25 * 60000).toISOString(), updated_at: isoNow() },
      ],
      bot_settings: [{ id: 1, enabled: true, ai_enabled: false, greeting: '', confirm_hours: 3, site_ai: false, site_ai_daily: 200 }],
      wa_sessions: [],
      wa_messages: [],
      settings: [{ id: 1, whatsapp: '11999990000', address: 'Rua dos Craques, 10 · Centro · São Paulo/SP', slot_interval: 30, hours, instagram: '', breaks: {}, min_advance_min: 10, max_days_ahead: 60, cancel_hours: 2, max_installments: 3, installment_min: 100, club_grace_days: 5 }],
      admins: [{ user_id: 'demo-admin' }],
    };
  }
  let DB;
  try { DB = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { DB = null; }
  if (!DB || !DB.sales) DB = seed();
  DB.barber_contacts = DB.barber_contacts || [];
  DB.notify_settings = DB.notify_settings || [{ id: 1, owner_email: '' }];
  ['gallery', 'queue', 'wa_sessions', 'wa_messages', 'orders', 'client_accounts'].forEach(t => DB[t] = DB[t] || []);
  if (DB.settings && DB.settings[0] && !('video_url' in DB.settings[0])) Object.assign(DB.settings[0], { video_url: '', video_title: '', video_text: '' });
  DB.bot_settings = DB.bot_settings || [{ id: 1, enabled: true, ai_enabled: false, greeting: '', confirm_hours: 3 }];
  if (!('site_ai' in DB.bot_settings[0])) Object.assign(DB.bot_settings[0], { site_ai: false, site_ai_daily: 200 });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } };

  // ---------- Clube de assinaturas (mesmas regras do supabase/clube.sql) ----------
  const today = () => ymd(new Date());
  // Regras de Configurações → Para o cliente (mesmos padrões do configuracoes.sql)
  const rule = k => { const st = (DB.settings && DB.settings[0]) || {}; const d = { min_advance_min: 10, max_days_ahead: 60, cancel_hours: 2, club_grace_days: 5 }; return st[k] != null ? st[k] : d[k]; };
  const ymdAdd = (ds, n) => ymd(addDays(new Date(ds + 'T12:00:00'), n));
  const addMonths = (ds, n) => { const [y, m, d] = ds.split('-').map(Number); const last = new Date(y, m - 1 + n + 1, 0).getDate(); return ymd(new Date(y, m - 1 + n, Math.min(d, last))); };
  const clubState = s => s.status === 'cancelada' ? 'cancelada' : !s.paid_until ? 'pendente' : s.paid_until >= today() ? (s.auto_renew ? 'ativa' : 'encerrando') : !s.auto_renew ? 'cancelada' : s.paid_until >= ymdAdd(today(), -rule('club_grace_days')) ? 'atrasada' : 'inadimplente';
  const clubUsed = (subId, day) => {
    const mk = String(day).slice(0, 7);
    return DB.subscription_uses.filter(u => u.subscription_id === subId && String(u.used_on).startsWith(mk)).length
      + DB.bookings.filter(b => b.subscription_id === subId && b.status === 'confirmado' && b.starts_at.startsWith(mk) && !DB.subscription_uses.some(u => u.booking_id === b.id)).length;
  };
  function clubCheck(subId, serviceId, day, ignoreBooking) {
    const s = DB.subscriptions.find(x => x.id === subId); if (!s) return 'Assinatura não encontrada.';
    const p = DB.plans.find(x => x.id === s.plan_id) || {}; const st = clubState(s);
    if (!['ativa', 'atrasada', 'encerrando'].includes(st)) return st === 'pendente' ? 'A primeira mensalidade do clube ainda não foi paga.' : st === 'inadimplente' ? 'A mensalidade do clube está atrasada. Regularize para usar o plano.' : 'A assinatura do clube está encerrada.';
    if (day > ymdAdd(s.paid_until, st === 'encerrando' ? 0 : 35)) return 'Essa data fica depois do período já pago do plano.';
    if (!(p.service_ids || []).includes(serviceId)) return 'Esse serviço não está incluído no seu plano.';
    if (p.uses_per_month != null) {
      let used = clubUsed(subId, day);
      const ib = ignoreBooking && DB.bookings.find(b => b.id === ignoreBooking && b.subscription_id === subId && b.status === 'confirmado' && !DB.subscription_uses.some(u => u.booking_id === b.id));
      if (ib) used--;
      if (used >= p.uses_per_month) return `Você já usou os ${p.uses_per_month} atendimentos do plano neste mês.`;
    }
    return '';
  }
  function clubExtend(subId, months, method, amount, note, when) {
    const s = DB.subscriptions.find(x => x.id === subId); if (!s) throw new Error('Assinatura não encontrada.');
    if (!(months >= 1 && months <= 12)) throw new Error('Informe de 1 a 12 meses.');
    if (!['dinheiro', 'pix', 'debito', 'credito'].includes(method)) throw new Error('Forma de pagamento inválida');
    const p = DB.plans.find(x => x.id === s.plan_id) || { name: 'Plano', price: 0 };
    const t = when || today();
    const base = s.paid_until && s.paid_until >= t ? ymdAdd(s.paid_until, 1) : t;
    s.paid_until = ymdAdd(addMonths(base, months), -1); s.status = 'ativa'; s.canceled_at = null; s.updated_at = isoNow();
    const v = amount != null ? Number(amount) : p.price * months;
    DB.sales.push({ id: uid(), created_at: when ? new Date(when + 'T10:00:00').toISOString() : isoNow(), day: t, booking_id: null, barber_id: null, client_name: s.client_name, phone: s.phone,
      items: [{ kind: 'plano', ref_id: s.id, name: `Clube · ${p.name} (${months === 1 ? base.slice(5, 7) + '/' + base.slice(0, 4) : months + ' meses'})`, qty: 1, price: v, cost: 0 }],
      subtotal: v, discount: 0, total: v, method, status: 'ok', notes: String(note || '').slice(0, 200) });
    return s.paid_until;
  }
  function mySub(u) {
    if (!u) return null; const em = (u.email || '').toLowerCase();
    const s = DB.subscriptions.filter(x => x.user_id === u.id || (em && (x.email || '').toLowerCase() === em)).sort((a, b) => ((b.status !== 'cancelada') - (a.status !== 'cancelada')) || (a.created_at < b.created_at ? 1 : -1))[0];
    if (!s) return null; const p = DB.plans.find(x => x.id === s.plan_id) || {};
    return { id: s.id, status: s.status, state: clubState(s), billing: s.billing, paid_until: s.paid_until, auto_renew: s.auto_renew, started_on: s.started_on, client_name: s.client_name, phone: s.phone,
      used: clubUsed(s.id, today()),
      plan: { id: p.id, name: p.name, price: p.price, service_ids: p.service_ids || [], uses_per_month: p.uses_per_month, product_discount: p.product_discount, perks: p.perks, service_names: DB.services.filter(x => (p.service_ids || []).includes(x.id)).map(x => x.name) },
      uses: DB.subscription_uses.filter(x => x.subscription_id === s.id).sort((a, b) => a.used_on < b.used_on ? 1 : -1).slice(0, 12).map(x => ({ used_on: x.used_on, service_name: x.service_name })) };
  }
  function seedClub() {
    const sv = names => DB.services.filter(s => names.includes(s.name)).map(s => s.id);
    DB.plans = [
      ['Clube Corte', 'Para quem mantém o corte sempre em dia.', 89, ['Corte Social', 'Degradê', 'Pezinho e Acabamento'], 4, 10, 'Agendamento sem pagar na hora\nPezinho entre um corte e outro', false, 1],
      ['Clube Corte + Barba', 'Corte e barba alinhados o mês todo.', 149, ['Corte Social', 'Degradê', 'Barba Completa', 'Corte + Barba', 'Pezinho e Acabamento', 'Sobrancelha'], 4, 15, 'Agendamento sem pagar na hora\nBebida por conta da casa\nPrioridade na fila de espera', true, 2],
      ['Clube Jogador Caro', 'Tudo liberado, quantas vezes quiser.', 249, ['Corte Social', 'Degradê', 'Barba Completa', 'Corte + Barba', 'Pezinho e Acabamento', 'Sobrancelha', 'Combo Jogador Caro'], null, 20, 'Atendimentos ilimitados no mês\nBebida por conta da casa\nPrioridade na fila de espera\nBrinde no aniversário', false, 3],
    ].map(([name, description, price, svcs, uses, disc, perks, featured, sort]) => ({ id: uid(), name, description, price, service_ids: sv(svcs), uses_per_month: uses, product_discount: disc, perks, active: true, featured, sort, created_at: isoNow() }));
    DB.subscriptions = []; DB.subscription_uses = [];
    // Clientes de exemplo que viram assinantes: [e-mail, plano, meses de casa, situação, cobrança]
    const people = {}; DB.bookings.forEach(b => { if (b.email && !people[b.email]) people[b.email] = b; });
    const list = [['lucas.silva@email.com', 1, 3, 'ativa', 'automatico'], ['gabriel.souza@email.com', 0, 2, 'ativa', 'balcao'], ['mateus.oliveira@email.com', 2, 3, 'ativa', 'automatico'],
      ['pedro.lima@email.com', 1, 1, 'ativa', 'balcao'], ['joao.pereira@email.com', 0, 2, 'atrasada', 'balcao'], ['rafael.costa@email.com', 1, 3, 'inadimplente', 'balcao'],
      ['bruno.almeida@email.com', 0, 2, 'encerrando', 'automatico'], ['felipe.ferreira@email.com', 1, 0, 'pendente', 'balcao'], ['gustavo.rodrigues@email.com', 0, 2, 'cancelada', 'balcao']];
    const t = today();
    list.forEach(([em, pi, months, st, billing], i) => {
      const b = people[em]; if (!b) return; const p = DB.plans[pi];
      const s = { id: uid(), plan_id: p.id, user_id: null, client_name: b.client_name, phone: b.phone, email: em, status: 'pendente', billing, paid_until: null, auto_renew: true, mp_preapproval_id: billing === 'automatico' ? 'demo-' + i : null, started_on: t, canceled_at: null, notes: '', created_at: isoNow(), updated_at: isoNow() };
      DB.subscriptions.push(s);
      if (!months) return;
      // Última mensalidade venceu/vence de acordo com a situação
      const endLast = st === 'atrasada' ? ymdAdd(t, -3) : st === 'inadimplente' ? ymdAdd(t, -12) : st === 'cancelada' ? ymdAdd(t, -20) : ymdAdd(t, 4 + i * 3);
      let start = ymdAdd(addMonths(ymdAdd(endLast, 1), -months), 0); s.started_on = start;
      for (let k = 0; k < months; k++) { const day = addMonths(start, k); clubExtend(s.id, 1, billing === 'automatico' ? 'credito' : ['pix', 'dinheiro', 'debito'][(i + k) % 3], null, billing === 'automatico' ? 'Mercado Pago (demonstração)' : '', day <= t ? day : t); }
      s.paid_until = endLast;
      if (st === 'encerrando') { s.auto_renew = false; s.canceled_at = isoNow(); }
      if (st === 'cancelada') { s.status = 'cancelada'; s.auto_renew = false; s.canceled_at = isoNow(); }
      // Usos do plano: atendimentos concluídos do cliente no período pago entram como uso
      const from = s.started_on;
      const perMonth = {};
      DB.bookings.filter(x => x.phone === s.phone && x.status === 'concluido' && x.starts_at.slice(0, 10) >= from && p.service_ids.includes(x.service_id))
        .filter(x => { const mk = x.starts_at.slice(0, 7); perMonth[mk] = (perMonth[mk] || 0) + 1; const cap = i === 0 && mk === t.slice(0, 7) ? 1 : p.uses_per_month; return !cap || perMonth[mk] <= cap; }).forEach(x => {
        x.subscription_id = s.id; DB.subscription_uses.push({ id: uid(), subscription_id: s.id, booking_id: x.id, sale_id: null, service_id: x.service_id, service_name: x.service_name, used_on: x.starts_at.slice(0, 10), created_at: isoNow() });
      });
    });
  }
  if (!DB.plans) seedClub();
  ['subscriptions', 'subscription_uses'].forEach(t => DB[t] = DB[t] || []);
  save();

  // ---------- Visão client_stats ----------
  function clientStats() {
    const now = nowLocal(), m = {};
    const viaSale = new Set(DB.sales.filter(s => s.status === 'ok' && s.booking_id).map(s => s.booking_id));
    const sorted = DB.bookings.filter(b => b.phone).sort((a, b) => a.starts_at < b.starts_at ? 1 : -1);
    for (const b of sorted) {
      const a = m[b.phone] || (m[b.phone] = { phone: b.phone, name: b.client_name, email: '', visits: 0, last_visit: null, next_visit: null, spent: 0, cancels: 0 });
      if (!a.email && b.email) a.email = b.email;
      if (b.status !== 'cancelado' && b.starts_at <= now) { a.visits++; if (!a.last_visit || b.starts_at > a.last_visit) a.last_visit = b.starts_at; }
      if (b.status === 'confirmado' && b.starts_at > now && (!a.next_visit || b.starts_at < a.next_visit)) a.next_visit = b.starts_at;
      if (b.pay_status === 'pago' && !viaSale.has(b.id)) a.spent += Number(b.price);
      if (b.status === 'cancelado') a.cancels++;
    }
    const sl = {}; DB.sales.filter(s => s.status === 'ok' && s.phone).forEach(s => sl[s.phone] = (sl[s.phone] || 0) + Number(s.total));
    const out = []; const seen = new Set();
    for (const c of DB.clients) {
      const a = m[c.phone] || {}; seen.add(c.phone);
      out.push({ phone: c.phone, name: c.name || a.name, email: c.email || a.email || '', birthday: c.birthday, notes: c.notes || '', visits: a.visits || 0, last_visit: a.last_visit || null, next_visit: a.next_visit || null, spent: (a.spent || 0) + (sl[c.phone] || 0), cancels: a.cancels || 0, registered: true });
    }
    for (const p in m) if (!seen.has(p)) { const a = m[p]; out.push({ ...a, birthday: null, notes: '', spent: a.spent + (sl[p] || 0), registered: false }); }
    return out;
  }

  // ---------- Construtor de consultas (subconjunto do supabase-js) ----------
  const DEFAULTS = {
    services: () => ({ id: uid(), description: '', active: true, featured: false, sort: 0, created_at: isoNow() }),
    barbers: () => ({ id: uid(), role: '', active: true, sort: 0, commission_service: 40, commission_product: 10, created_at: isoNow() }),
    bookings: () => ({ id: uid(), email: '', notes: '', pay_status: 'aguardando', status: 'confirmado', installments: 1, paid_method: null, mp_payment_id: null, kind: 'normal', source: 'site', parent_id: null, confirmed_at: null, created_at: isoNow() }),
    products: () => ({ id: uid(), category: '', cost: 0, stock: 0, min_stock: 0, description: '', image_url: '', featured: false, pack: 'pote', online: true, active: true, created_at: isoNow() }),
    orders: () => ({ id: uid(), notes: '', pickup: 'balcao', status: 'novo', user_id: null, created_at: isoNow(), updated_at: isoNow() }),
    client_accounts: () => ({ name: '', phone: '', birthday: null, prefs: '', whatsapp_ok: true, created_at: isoNow(), updated_at: isoNow() }),
    clients: () => ({ email: '', birthday: null, notes: '', created_at: isoNow() }),
    expenses: () => ({ id: uid(), category: 'Outros', barber_id: null, kind: 'variavel', status: 'pago', paid_on: null, recurrence: 'unica', group_id: null, installment: null, installments: null, created_at: isoNow() }),
    gallery: () => ({ id: uid(), title: '', service_id: null, sort: 0, active: true, created_at: isoNow() }),
    queue: () => ({ id: uid(), token: uid(), phone: '', service_id: null, service_name: '', duration: 30, barber_id: null, status: 'aguardando', booking_id: null, called_at: null, created_at: isoNow() }),
    blocks: () => ({ id: uid(), barber_id: null, reason: '', created_at: isoNow() }),
    plans: () => ({ id: uid(), description: '', service_ids: [], uses_per_month: null, product_discount: 0, perks: '', active: true, featured: false, sort: 0, created_at: isoNow() }),
    subscriptions: () => ({ id: uid(), user_id: null, email: '', status: 'pendente', billing: 'balcao', paid_until: null, auto_renew: true, mp_preapproval_id: null, started_on: ymd(new Date()), canceled_at: null, notes: '', created_at: isoNow(), updated_at: isoNow() }),
  };
  const PK = { clients: 'phone', barber_contacts: 'barber_id', wa_sessions: 'phone', client_accounts: 'user_id' };
  const same = (a, b) => a === b || (a != null && b != null && String(a) === String(b));
  function overlapErr(row, ignoreId) {
    if (row.status === 'cancelado' || row.kind === 'encaixe') return null;
    const hit = DB.bookings.some(b => b.id !== ignoreId && b.status !== 'cancelado' && b.kind !== 'encaixe' && b.barber_id === row.barber_id && b.starts_at < row.ends_at && b.ends_at > row.starts_at);
    return hit ? { code: '23P01', message: 'conflicting key value violates exclusion constraint "no_overlap"' } : null;
  }
  class Q {
    constructor(t) { this.t = t; this.op = 'select'; this.f = []; this.ord = []; this.lim = null; this.rng = null; this.one = null; }
    select() { return this; }
    insert(rows) { this.op = 'insert'; this.rows = Array.isArray(rows) ? rows : [rows]; return this; }
    upsert(rows) { this.op = 'upsert'; this.rows = Array.isArray(rows) ? rows : [rows]; return this; }
    update(p) { this.op = 'update'; this.patch = p; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c, v) { this.f.push(r => same(r[c], v)); return this; }
    neq(c, v) { this.f.push(r => !same(r[c], v)); return this; }
    gt(c, v) { this.f.push(r => r[c] != null && r[c] > v); return this; }
    gte(c, v) { this.f.push(r => r[c] != null && r[c] >= v); return this; }
    lt(c, v) { this.f.push(r => r[c] != null && r[c] < v); return this; }
    lte(c, v) { this.f.push(r => r[c] != null && r[c] <= v); return this; }
    in(c, arr) { this.f.push(r => arr.some(v => same(r[c], v))); return this; }
    order(c, o) { this.ord.push([c, !(o && o.ascending === false)]); return this; }
    limit(n) { this.lim = n; return this; }
    range(a, b) { this.rng = [a, b]; return this; }
    single() { this.one = 'single'; return this; }
    maybeSingle() { this.one = 'maybe'; return this; }
    then(res, rej) { return new Promise(r => setTimeout(r, 60)).then(() => this.exec()).then(res, rej); }
    rows_() { return this.t === 'client_stats' ? clientStats() : DB[this.t]; }
    exec() {
      const T = this.rows_();
      if (!T) return { data: null, error: { message: `Tabela ${this.t} não existe` } };
      const match = r => this.f.every(f => f(r));
      let out;
      if (this.op === 'select') {
        out = T.filter(match);
        if (this.ord.length) out.sort((a, b) => { for (const [c, asc] of this.ord) { if (a[c] === b[c]) continue; const x = a[c] ?? '', y = b[c] ?? ''; return (x < y ? -1 : 1) * (asc ? 1 : -1); } return 0; });
        if (this.rng) out = out.slice(this.rng[0], this.rng[1] + 1);
        if (this.lim != null) out = out.slice(0, this.lim);
        out = clone(out);
      } else if (this.op === 'insert' || this.op === 'upsert') {
        out = [];
        for (const r0 of this.rows) {
          const pk = PK[this.t] || 'id';
          const ex = this.op === 'upsert' && T.find(x => same(x[pk], r0[pk]));
          if (ex) { Object.assign(ex, r0); out.push(clone(ex)); continue; }
          const row = { ...(DEFAULTS[this.t] ? DEFAULTS[this.t]() : {}), ...r0 };
          if (pk !== 'id' && T.some(x => same(x[pk], row[pk]))) return { data: null, error: { code: '23505', message: 'Já existe um registro com esse identificador.' } };
          if (this.t === 'bookings') { const e = overlapErr(row); if (e) return { data: null, error: e }; }
          T.push(row); out.push(clone(row));
        }
      } else if (this.op === 'update') {
        const hit = T.filter(match);
        if (this.t === 'bookings') for (const r of hit) { const e = overlapErr({ ...r, ...this.patch }, r.id); if (e) return { data: null, error: e }; }
        hit.forEach(r => Object.assign(r, this.patch)); out = clone(hit);
      } else if (this.op === 'delete') {
        const hit = T.filter(match);
        DB[this.t] = T.filter(r => !match(r)); out = clone(hit);
        if (this.t === 'barbers') hit.forEach(b => { DB.blocks = DB.blocks.filter(k => k.barber_id !== b.id); DB.bookings.forEach(x => { if (x.barber_id === b.id) x.barber_id = null; }); });
        if (this.t === 'services') hit.forEach(s => DB.bookings.forEach(x => { if (x.service_id === s.id) x.service_id = null; }));
      }
      if (this.op !== 'select') save();
      if (this.one) {
        if (out.length === 1) return { data: out[0], error: null };
        if (this.one === 'maybe' && !out.length) return { data: null, error: null };
        return { data: null, error: { message: 'Registro não encontrado' } };
      }
      return { data: out, error: null };
    }
  }

  // ---------- Funções (RPC) ----------
  const authUser = () => { try { return JSON.parse(localStorage.getItem(AUTH)) || null; } catch (e) { return null; } };
  const isAdmin = () => { const a = authUser(); if (!a || !(a.role === 'admin' || a.id === 'demo-admin')) return false; const f = mfaGet(); return !(f && f.verified) || a.aal === 'aal2'; };
  const reserved = id => DB.orders.filter(o => o.status === 'novo' || o.status === 'separado').reduce((n, o) => n + o.items.filter(i => i.product_id === id).reduce((a, i) => a + i.qty, 0), 0);
  const RPC = {
    is_admin: () => isAdmin(),
    my_area: () => {
      const u = authUser(); if (!u || !u.email) throw new Error('Faça login para ver sua área.');
      const em = u.email.toLowerCase();
      return {
        account: DB.client_accounts.find(a => a.user_id === u.id) || null,
        bookings: DB.bookings.filter(b => (b.email || '').toLowerCase() === em).sort((a, b) => a.starts_at < b.starts_at ? 1 : -1).slice(0, 80)
          .map(b => ({ ...b, barber_name: (DB.barbers.find(x => x.id === b.barber_id) || {}).name || '' })),
        orders: DB.orders.filter(o => o.user_id === u.id).sort((a, b) => a.created_at < b.created_at ? 1 : -1).slice(0, 40),
        subscription: mySub(u),
      };
    },
    // ---------- Clube de assinaturas ----------
    public_plans: () => DB.plans.filter(p => p.active).sort((a, b) => a.sort - b.sort || a.price - b.price).map(p => ({ id: p.id, name: p.name, description: p.description, price: p.price, service_ids: p.service_ids,
      service_names: DB.services.filter(s => s.active && p.service_ids.includes(s.id)).sort((a, b) => a.sort - b.sort || a.price - b.price).map(s => s.name), uses_per_month: p.uses_per_month, product_discount: p.product_discount, perks: p.perks, featured: p.featured })),
    my_subscription: () => mySub(authUser()),
    club_subscribe: ({ p_plan }) => {
      const u = authUser(); if (!u) throw new Error('Entre na sua conta para assinar.');
      const a = DB.client_accounts.find(x => x.user_id === u.id);
      if (!a || String(a.name || '').length < 3 || String(a.phone || '').length < 10) throw new Error('Complete seu nome e celular em Meus dados antes de assinar.');
      const p = DB.plans.find(x => x.id === p_plan && x.active); if (!p) throw new Error('Plano indisponível.');
      const em = u.email.toLowerCase();
      const s = DB.subscriptions.find(x => x.status !== 'cancelada' && (x.user_id === u.id || x.phone === a.phone || (x.email || '').toLowerCase() === em));
      if (s) { if (clubState(s) === 'pendente') { s.plan_id = p.id; s.user_id = u.id; return s.id; } throw new Error('Você já tem uma assinatura do clube. Para trocar de plano, fale com a barbearia.'); }
      const n = { ...DEFAULTS.subscriptions(), plan_id: p.id, user_id: u.id, client_name: a.name, phone: a.phone, email: em };
      DB.subscriptions.push(n); return n.id;
    },
    club_cancel_mine: () => {
      const u = authUser(); if (!u) throw new Error('Entre na sua conta.');
      const s = DB.subscriptions.filter(x => x.user_id === u.id && x.status !== 'cancelada').sort((a, b) => a.created_at < b.created_at ? 1 : -1)[0];
      if (!s) return 'nao_encontrada';
      if (s.billing === 'automatico' && s.mp_preapproval_id && s.auto_renew) return 'usar_club_billing';
      s.auto_renew = false; s.canceled_at = isoNow(); if (!s.paid_until || s.paid_until < today()) s.status = 'cancelada';
      return 'ok';
    },
    club_pay: ({ p_sub, p_method, p_months, p_amount }) => {
      if (!isAdmin()) throw new Error('Acesso negado');
      if (p_amount != null && p_amount < 0) throw new Error('Valor inválido.');
      return clubExtend(p_sub, Number(p_months) || 1, p_method, p_amount, 'Mensalidade registrada no painel');
    },
    club_use: ({ p_sub, p_service, p_booking, p_sale }) => {
      if (!isAdmin()) throw new Error('Acesso negado');
      if (p_booking && DB.subscription_uses.some(u => u.booking_id === p_booking)) throw new Error('Esse atendimento já foi lançado no plano.');
      const msg = clubCheck(p_sub, p_service, today(), p_booking); if (msg) throw new Error(msg);
      const sv = DB.services.find(x => x.id === p_service);
      const row = { id: uid(), subscription_id: p_sub, booking_id: p_booking || null, sale_id: p_sale || null, service_id: p_service, service_name: sv ? sv.name : 'Serviço', used_on: today(), created_at: isoNow() };
      DB.subscription_uses.push(row);
      if (p_booking) { const b = DB.bookings.find(x => x.id === p_booking); if (b) b.subscription_id = p_sub; }
      return row.id;
    },
    public_products: () => DB.products.map(p => ({ p, free: p.stock - reserved(p.id) })).filter(x => x.p.active && x.p.online !== false && x.free > 0)
      .sort((a, b) => (b.p.featured - a.p.featured) || (a.p.category + a.p.name).localeCompare(b.p.category + b.p.name))
      .map(({ p, free }) => ({ id: p.id, name: p.name, category: p.category, price: p.price, last_units: free <= p.min_stock, description: p.description || '', image_url: p.image_url || '', featured: !!p.featured, pack: p.pack || 'pote', available: Math.min(10, free) })),
    place_order: ({ p_name, p_phone, p_items, p_pickup, p_notes }) => {
      const phone = digits(p_phone), name = String(p_name || '').trim();
      if (name.length < 3) throw new Error('Informe seu nome completo.');
      if (phone.length < 10 || phone.length > 11) throw new Error('Informe um celular com DDD.');
      if (!Array.isArray(p_items) || !p_items.length) throw new Error('A sacola está vazia.');
      if (DB.orders.filter(o => o.phone === phone && (o.status === 'novo' || o.status === 'separado')).length >= 3) throw new Error('Você já tem pedidos aguardando retirada. Retire-os ou fale com a barbearia.');
      const items = []; let total = 0;
      for (const it of p_items) {
        const qty = parseInt(it.qty) || 0; if (qty < 1 || qty > 10) throw new Error('Quantidade inválida.');
        const pr = DB.products.find(x => x.id === it.product_id && x.active && x.online !== false);
        if (!pr) throw new Error('Um dos produtos não está mais disponível. Atualize a página.');
        const free = pr.stock - reserved(pr.id);
        if (qty > free) throw new Error(free > 0 ? `Só temos ${free} unidade(s) de ${pr.name}.` : `${pr.name} acabou de esgotar.`);
        items.push({ product_id: pr.id, name: pr.name, qty, price: pr.price }); total += qty * pr.price;
      }
      const o = { id: uid(), code: 'P' + genCode().slice(2), client_name: name.slice(0, 80), phone, items, total, pickup: p_pickup === 'horario' ? 'horario' : 'balcao', notes: String(p_notes || '').slice(0, 300), user_id: (authUser() || {}).id || null, status: 'novo', created_at: isoNow(), updated_at: isoNow() };
      DB.orders.push(o);
      return [{ id: o.id, code: o.code, total: o.total, items: o.items }];
    },
    busy_slots: ({ p_date }) => {
      const next = ymd(addDays(new Date(p_date + 'T12:00:00'), 1));
      const a = DB.bookings.filter(b => b.status !== 'cancelado' && b.starts_at < next + 'T00:00:00' && b.ends_at > p_date + 'T00:00:00').map(b => ({ barber_id: b.barber_id, starts_at: b.starts_at, ends_at: b.ends_at }));
      const k = DB.blocks.filter(x => x.starts_at < next + 'T00:00:00' && x.ends_at > p_date + 'T00:00:00')
        .flatMap(x => DB.barbers.filter(br => !x.barber_id || br.id === x.barber_id).map(br => ({ barber_id: br.id, starts_at: x.starts_at, ends_at: x.ends_at })));
      const dow = String(new Date(p_date + 'T12:00:00').getDay()), br = ((DB.settings[0] || {}).breaks || {})[dow];
      const p = Array.isArray(br) ? DB.barbers.filter(x => x.active).map(x => ({ barber_id: x.id, starts_at: `${p_date}T${br[0]}:00`, ends_at: `${p_date}T${br[1]}:00` })) : [];
      return a.concat(k, p);
    },
    my_bookings: ({ p_phone, p_email }) => DB.bookings.filter(b => b.phone === digits(p_phone) && b.email && b.email.toLowerCase() === String(p_email || '').trim().toLowerCase())
      .sort((a, b) => a.starts_at < b.starts_at ? 1 : -1).slice(0, 30)
      .map(b => ({ ...b, barber_name: (DB.barbers.find(x => x.id === b.barber_id) || {}).name || '' })),
    booking_status: ({ p_id, p_code }) => DB.bookings.filter(b => b.id === p_id && b.code === String(p_code).toUpperCase()).map(b => ({ status: b.status, pay_status: b.pay_status })),
    cancel_booking: ({ p_id, p_phone, p_email }) => {
      const b = DB.bookings.find(x => x.id === p_id && x.phone === digits(p_phone) && x.email.toLowerCase() === String(p_email).trim().toLowerCase());
      if (!b) return 'nao_encontrado';
      if (b.status !== 'confirmado') return 'nao_cancelavel';
      if (b.starts_at < addMinTs(nowLocal(), 60 * rule('cancel_hours'))) return 'prazo';
      b.status = 'cancelado'; if (b.pay_status === 'aguardando') b.pay_status = 'expirado';
      return 'ok';
    },
    register_sale: ({ p }) => {
      if (!isAdmin()) throw new Error('Acesso negado');
      if (!['dinheiro', 'pix', 'debito', 'credito'].includes(p.method)) throw new Error('Forma de pagamento inválida');
      if (!p.items || !p.items.length) throw new Error('Comanda vazia');
      const items = []; let sub = 0;
      for (const it of p.items) {
        const qty = Math.max(1, parseInt(it.qty) || 1), price = Math.max(0, Number(it.price) || 0); let cost = 0;
        if (it.kind === 'product') {
          const pr = DB.products.find(x => x.id === it.ref_id);
          if (!pr) throw new Error('Produto não encontrado');
          if (pr.stock - qty < 0) throw new Error(`Estoque insuficiente de ${pr.name}`);
          cost = pr.cost;
        }
        items.push({ kind: it.kind, ref_id: it.ref_id, name: it.name, qty, price, cost }); sub += qty * price;
      }
      items.forEach(it => { if (it.kind === 'product') DB.products.find(x => x.id === it.ref_id).stock -= it.qty; });
      const disc = Math.min(Math.max(Number(p.discount) || 0, 0), sub);
      const s = { id: uid(), created_at: isoNow(), day: ymd(new Date()), booking_id: p.booking_id || null, barber_id: p.barber_id || null, client_name: String(p.client_name || '').slice(0, 80), phone: digits(p.phone), items, subtotal: sub, discount: disc, total: Math.round((sub - disc) * 100) / 100, method: p.method, status: 'ok', notes: String(p.notes || '').slice(0, 300) };
      DB.sales.push(s);
      if (p.booking_id) { const b = DB.bookings.find(x => x.id === p.booking_id); if (b) Object.assign(b, { pay_status: 'pago', status: 'concluido', paid_method: p.method }); }
      return s.id;
    },
    cancel_sale: ({ p_id }) => {
      if (!isAdmin()) throw new Error('Acesso negado');
      const s = DB.sales.find(x => x.id === p_id);
      if (!s) return 'nao_encontrada';
      if (s.status === 'cancelada') return 'ja_cancelada';
      s.items.forEach(it => { if (it.kind === 'product') { const pr = DB.products.find(x => x.id === it.ref_id); if (pr) pr.stock += it.qty; } });
      s.status = 'cancelada';
      if (s.booking_id) { const b = DB.bookings.find(x => x.id === s.booking_id); if (b) { b.pay_status = 'aguardando'; b.paid_method = null; } }
      return 'ok';
    },
    // ---------- Fila de autoatendimento ----------
    // (na demonstração a fila aceita entradas a qualquer hora; no sistema real, só com a barbearia aberta)
    queue_info: () => {
      const w = DB.queue.filter(q => q.status === 'aguardando' && Date.now() - new Date(q.created_at) < 14 * 3600e3);
      return [{ waiting: w.length, est_minutes: Math.round(w.reduce((s, q) => s + q.duration, 0) / Math.max(1, DB.barbers.filter(b => b.active).length)) }];
    },
    queue_join: ({ p_name, p_phone, p_service_id, p_barber_id }) => {
      const phone = digits(p_phone);
      if (String(p_name || '').trim().length < 2) throw new Error('Informe seu nome.');
      if (phone.length < 10 || phone.length > 11) throw new Error('Informe o celular com DDD.');
      const svc = DB.services.find(s => s.id === p_service_id && s.active);
      if (!svc) throw new Error('Escolha um serviço.');
      const ex = DB.queue.find(q => q.phone === phone && (q.status === 'aguardando' || q.status === 'chamado'));
      if (ex) return [{ id: ex.id, token: ex.token }];
      const q = { ...DEFAULTS.queue(), name: String(p_name).trim().slice(0, 60), phone, service_id: svc.id, service_name: svc.name, duration: svc.duration, barber_id: DB.barbers.some(b => b.id === p_barber_id && b.active) ? p_barber_id : null };
      DB.queue.push(q); return [{ id: q.id, token: q.token }];
    },
    queue_status: ({ p_id, p_token }) => {
      const q = DB.queue.find(x => x.id === p_id && x.token === p_token); if (!q) return [];
      const recent = DB.queue.filter(o => o.status === 'aguardando' && Date.now() - new Date(o.created_at) < 14 * 3600e3);
      const ahead = recent.filter(o => o.created_at < q.created_at);
      return [{ status: q.status, position: recent.filter(o => o.created_at <= q.created_at && (!q.barber_id || !o.barber_id || o.barber_id === q.barber_id)).length,
        ahead_minutes: Math.round(ahead.reduce((s, o) => s + o.duration, 0) / Math.max(1, DB.barbers.filter(b => b.active).length)),
        service_name: q.service_name, barber_name: (DB.barbers.find(b => b.id === q.barber_id) || {}).name || null, called_at: q.called_at }];
    },
    queue_leave: ({ p_id, p_token }) => { const q = DB.queue.find(x => x.id === p_id && x.token === p_token && (x.status === 'aguardando' || x.status === 'chamado')); if (q) q.status = 'desistiu'; return 'ok'; },
  };

  // ---------- QR Code ilustrativo (não é um Pix real) ----------
  function fakeQr(seedStr) {
    const c = document.createElement('canvas'), n = 29, s = 8; c.width = c.height = n * s;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    let h = 0; for (const ch of seedStr) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (rnd() < 0.5) g.fillRect(x * s, y * s, s, s);
    for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]]) { g.fillStyle = '#fff'; g.fillRect(ox * s - s, oy * s - s, 9 * s, 9 * s); g.fillStyle = '#000'; g.fillRect(ox * s, oy * s, 7 * s, 7 * s); g.fillStyle = '#fff'; g.fillRect((ox + 1) * s, (oy + 1) * s, 5 * s, 5 * s); g.fillStyle = '#000'; g.fillRect((ox + 2) * s, (oy + 2) * s, 3 * s, 3 * s); }
    return c.toDataURL('image/png').split(',')[1];
  }

  // ---------- Funções de borda (Edge Functions) ----------
  async function fn(name, body) {
    await new Promise(r => setTimeout(r, 500));
    const fail = (msg, code) => { const e = new Error(msg); e.code = code; throw e; };
    if (name === 'create-booking') {
      const svc = DB.services.find(s => s.id === body.service_id && s.active);
      if (!svc) fail('Serviço indisponível.');
      const viaPlan = body.payment === 'plano'; let subId = null;
      if (viaPlan) {
        const u = authUser(); if (!u || !u.email) fail('Entre na sua conta para usar o plano.');
        const s = DB.subscriptions.filter(x => x.status !== 'cancelada' && (x.user_id === u.id || (x.email || '').toLowerCase() === u.email.toLowerCase())).sort((a, b) => a.created_at < b.created_at ? 1 : -1)[0];
        if (!s) fail('Você não tem uma assinatura do clube.');
        const msg = clubCheck(s.id, svc.id, body.date); if (msg) fail(msg);
        subId = s.id;
      }
      const card = body.payment === 'card' ? (body.card || {}) : null;
      if (card && String(card.number || '').replace(/\D/g, '').endsWith('0002')) fail('Pagamento recusado pelo banco. Confira os dados ou use outro cartão.');
      const st = `${body.date}T${body.time}:00`, en = addMinTs(st, svc.duration);
      const minAdv = rule('min_advance_min');
      if (st < addMinTs(nowLocal(), minAdv)) fail(minAdv > 10 ? `Agende com pelo menos ${minAdv >= 60 ? Math.round(minAdv / 60) + ' hora(s)' : minAdv + ' minutos'} de antecedência.` : 'Esse horário já passou. Escolha outro.', 'slot_taken');
      if (body.date > ymdAdd(today(), rule('max_days_ahead'))) fail(`Agende com no máximo ${rule('max_days_ahead')} dias de antecedência.`);
      const brk = ((DB.settings[0] || {}).breaks || {})[String(new Date(body.date + 'T12:00:00').getDay())];
      if (Array.isArray(brk) && st.slice(11, 16) < brk[1] && en.slice(11, 16) > brk[0]) fail('Esse horário cai na pausa da barbearia. Escolha outro.', 'slot_taken');
      const blk = DB.blocks.filter(k => k.starts_at < en && k.ends_at > st);
      if (blk.some(k => !k.barber_id)) fail('A barbearia não atende nesse horário. Escolha outro.', 'slot_taken');
      let list = (body.barber_id && body.barber_id !== 'any' ? DB.barbers.filter(b => b.id === body.barber_id) : DB.barbers.slice().sort((a, b) => a.sort - b.sort)).filter(b => b.active && !blk.some(k => k.barber_id === b.id));
      let row = null, br = null;
      for (const b of list) {
        const cand = { ...DEFAULTS.bookings(), code: genCode(), service_id: svc.id, service_name: svc.name, price: svc.price, duration: svc.duration, barber_id: b.id, starts_at: st, ends_at: en, client_name: body.name, phone: digits(body.phone), email: body.email, notes: body.notes || '', payment: card ? 'card' : 'pix', mp_payment_id: 'demo-' + Date.now() };
        if (!overlapErr(cand)) { row = cand; br = b; break; }
      }
      if (!row) fail('Esse horário acabou de ser ocupado. Escolha outro.', 'slot_taken');
      if (viaPlan) {
        Object.assign(row, { payment: 'local', pay_status: 'aguardando', mp_payment_id: null, subscription_id: subId, notes: ('Clube · ' + (body.notes || '')).trim().replace(/ ·$/, '') });
        DB.bookings.push(row); save();
        return { ...clone(row), barber_name: br.name, payment: 'plano', pay_status: 'plano' };
      }
      if (card) {
        Object.assign(row, { pay_status: 'pago', card_brand: card.brand || null, card_last4: String(card.number || '').replace(/\D/g, '').slice(-4), installments: Number(card.installments) || 1 });
        DB.bookings.push(row); save();
        return { ...clone(row), barber_name: br.name };
      }
      row.pix_qr = '00020126580014BR.GOV.BCB.PIX0136DEMONSTRACAO-NAO-PAGUE-' + row.code + '5204000053039865802BR5913JOGADOR CARO6009SAO PAULO6304ABCD';
      row.pix_qr_base64 = fakeQr(row.code);
      row.pix_expires_at = new Date(Date.now() + 30 * 60000).toISOString();
      DB.bookings.push(row); save();
      // Simula o cliente pagando o Pix depois de alguns segundos
      setTimeout(() => { const b = DB.bookings.find(x => x.id === row.id); if (b && b.pay_status === 'aguardando' && b.status !== 'cancelado') { b.pay_status = 'pago'; save(); } }, 12000);
      return { ...clone(row), barber_name: br.name };
    }
    if (name === 'queue-call') {
      const q = DB.queue.find(x => x.id === body.id && (x.status === 'aguardando' || x.status === 'chamado'));
      if (!q) fail('Cliente não está mais na fila.');
      Object.assign(q, { status: 'chamado', called_at: isoNow() }, body.barber_id ? { barber_id: body.barber_id } : {}); save();
      return { ok: true, whatsapp: 'simulado' };
    }
    if (name === 'whatsapp-bot') return bot(body);
    if (name === 'club-billing') {
      if (body.action === 'cancel' && body.subscription_id) {
        if (!isAdmin()) fail('Acesso permitido só para administradores.');
        const s = DB.subscriptions.find(x => x.id === body.subscription_id); if (!s) fail('Assinatura não encontrada.');
        const end = body.now || !s.paid_until || s.paid_until < today();
        Object.assign(s, { auto_renew: false, canceled_at: isoNow(), updated_at: isoNow() }, end ? { status: 'cancelada' } : {}); save();
        return { ok: true, ended: end };
      }
      const u = authUser(); if (!u) fail('Entre na sua conta para continuar.');
      const s = DB.subscriptions.filter(x => x.user_id === u.id && x.status !== 'cancelada').sort((a, b) => a.created_at < b.created_at ? 1 : -1)[0];
      if (!s) fail('Você não tem uma assinatura do clube.');
      if (body.action === 'cancel') {
        const end = !s.paid_until || s.paid_until < today();
        Object.assign(s, { auto_renew: false, canceled_at: isoNow(), updated_at: isoNow() }, end ? { status: 'cancelada' } : {}); save();
        return { ok: true, ended: end };
      }
      if (body.action === 'checkout') {
        // Na demonstração o "Mercado Pago" aprova o cartão na hora e já cobra a primeira mensalidade
        if (s.billing === 'automatico' && s.auto_renew && s.mp_preapproval_id && clubState(s) === 'ativa') fail('A cobrança automática já está ativa para esta assinatura.');
        Object.assign(s, { billing: 'automatico', auto_renew: true, canceled_at: null, mp_preapproval_id: 'demo-' + uid().slice(0, 8) });
        if (!s.paid_until || s.paid_until < today()) clubExtend(s.id, 1, 'credito', null, 'Mercado Pago (demonstração)');
        save(); return { demo: true };
      }
      fail('Ação inválida.');
    }
    if (name === 'mp-refund') {
      const b = DB.bookings.find(x => x.id === body.booking_id);
      if (!b || b.pay_status !== 'pago') fail('Não há pagamento online aprovado para estornar.');
      b.pay_status = 'estornado'; if (b.status !== 'concluido') b.status = 'cancelado'; save();
      return { ok: true };
    }
    fail('Função desconhecida');
  }

  // ---------- Atendimento automático (usa o mesmo arquivo do servidor) ----------
  let core = null;
  async function bot(body) {
    if (!core) {
      try { core = await import('../supabase/functions/_shared/bot-core.js'); }
      catch (e) { const er = new Error('Para testar o robô na demonstração, abra o site pela pasta do projeto (python3 -m http.server na pasta barbearia-jogador-caro).'); throw er; }
    }
    const phone = digits(body.phone || '11900000000');
    if (body.reset) { DB.wa_sessions = DB.wa_sessions.filter(x => x.phone !== phone); save(); return { replies: [], staff: [] }; }
    const staff = [];
    const now = nowLocal().slice(0, 16);
    const deps = {
      now: () => now,
      catalog: async () => ({ services: DB.services.filter(s => s.active).sort((a, b) => a.sort - b.sort || a.price - b.price), barbers: DB.barbers.filter(b => b.active).sort((a, b) => a.sort - b.sort), settings: DB.settings[0], greeting: DB.bot_settings[0].greeting }),
      busy: async date => RPC.busy_slots({ p_date: date }),
      upcoming: async () => DB.bookings.filter(b => b.phone === phone && b.status === 'confirmado' && b.starts_at.slice(0, 16) > now).sort((a, b) => a.starts_at < b.starts_at ? -1 : 1).slice(0, 5).map(b => ({ ...b, barber_name: (DB.barbers.find(x => x.id === b.barber_id) || {}).name || '' })),
      clientName: async () => (DB.clients.find(c => c.phone === phone) || DB.bookings.slice().reverse().find(b => b.phone === phone) || {}).name || (DB.bookings.slice().reverse().find(b => b.phone === phone) || {}).client_name || null,
      createBooking: async ({ service, barber_id, date, time, name }) => {
        const st = `${date}T${time}:00`, en = addMinTs(st, service.duration);
        if (RPC.busy_slots({ p_date: date }).some(x => x.barber_id === barber_id && x.starts_at < en && x.ends_at > st)) return { ok: false };
        const row = { ...DEFAULTS.bookings(), code: genCode(), service_id: service.id, service_name: service.name, price: service.price, duration: service.duration, barber_id, starts_at: st, ends_at: en, client_name: name, phone, notes: 'Agendado pelo WhatsApp', payment: 'local', source: 'whatsapp' };
        if (overlapErr(row)) return { ok: false };
        DB.bookings.push(row); save(); return { ok: true, booking: clone(row) };
      },
      cancelBooking: async id => {
        const b = DB.bookings.find(x => x.id === id && x.phone === phone);
        if (!b) return 'nao_encontrado'; if (b.status !== 'confirmado') return 'nao_cancelavel';
        if (b.starts_at < addMinTs(nowLocal(), 60 * rule('cancel_hours'))) return 'prazo';
        b.status = 'cancelado'; if (b.pay_status === 'aguardando') b.pay_status = 'expirado'; save(); return 'ok';
      },
      confirmBooking: async id => { const b = DB.bookings.find(x => x.id === id && x.phone === phone); if (!b) return 'nao_encontrado'; b.confirmed_at = isoNow(); save(); return 'ok'; },
      getState: async () => (DB.wa_sessions.find(x => x.phone === phone) || {}).state || {},
      setState: async (_p, state) => { const x = DB.wa_sessions.find(y => y.phone === phone); if (x) x.state = state; else DB.wa_sessions.push({ phone, state }); save(); },
      handoff: async () => { },
      notifyStaff: async text => { staff.push(text); },
    };
    DB.wa_messages.push({ id: Date.now(), phone, direction: 'in', body: String(body.text || ''), created_at: isoNow() });
    const replies = await core.handleMessage(deps, phone, String(body.text || ''));
    replies.forEach((r, i) => DB.wa_messages.push({ id: Date.now() + i + 1, phone, direction: 'out', body: r, created_at: isoNow() }));
    DB.wa_messages = DB.wa_messages.slice(-300); save();
    return { replies, staff, ai: false };
  }

  // ---------- Atualização ao vivo entre abas (simula o Realtime do Supabase) ----------
  const listeners = [];
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    let next; try { next = JSON.parse(e.newValue); } catch (_) { return; }
    const prev = DB; DB = next;
    for (const l of listeners) {
      const before = new Set((prev[l.table] || []).map(r => r.id)), rows = DB[l.table] || [];
      const added = rows.filter(r => !before.has(r.id));
      if (added.length) added.forEach(r => l.cb({ eventType: 'INSERT', table: l.table, new: clone(r), old: {} }));
      else if (JSON.stringify(prev[l.table]) !== JSON.stringify(rows)) l.cb({ eventType: 'UPDATE', table: l.table, new: {}, old: {} });
    }
  });

  const client = {
    from: t => new Q(t),
    rpc: (name, args) => new Promise(r => setTimeout(r, 60)).then(() => {
      try { const data = RPC[name](args || {}); save(); return { data: clone(data ?? null), error: null }; }
      catch (e) { return { data: null, error: { message: e.message } }; }
    }),
    auth: {
      getSession: async () => { const u = authUser(); return { data: { session: u ? { user: u, access_token: 'demo' } : null } }; },
      // Cliente: na demonstração o código que "chega no e-mail" é sempre 123456
      signInWithOtp: async ({ email }) => { await new Promise(r => setTimeout(r, 500)); if (!/^\S+@\S+\.\S+$/.test(String(email))) return { error: { message: 'Unable to validate email address: invalid format' } }; return { error: null }; },
      verifyOtp: async ({ email, token }) => {
        await new Promise(r => setTimeout(r, 400));
        if (String(token) !== '123456') return { error: { message: 'Token has expired or is invalid' } };
        const em = String(email).trim().toLowerCase();
        const u = { id: isAdminEmail(em) ? 'demo-admin' : 'cli-' + em.replace(/[^a-z0-9]/g, ''), email: em, role: isAdminEmail(em) ? 'admin' : 'client', created_at: isoNow() };
        localStorage.setItem(AUTH, JSON.stringify(u)); return { data: { user: u, session: { user: u } }, error: null };
      },
      signInWithPassword: async ({ email, password }) => {
        await new Promise(r => setTimeout(r, 350));
        const em = String(email).trim().toLowerCase();
        if (!isAdminEmail(em) || password !== curPass()) return { error: { message: 'Invalid login credentials' } };
        const last = localStorage.getItem(LASTK); localStorage.setItem(LASTK, isoNow());
        const u = { id: 'demo-admin', email: em, role: 'admin', aal: 'aal1', last_sign_in_at: last || isoNow() };
        localStorage.setItem(AUTH, JSON.stringify(u)); return { data: { user: u }, error: null };
      },
      signOut: async (o = {}) => { if (o.scope !== 'others') localStorage.removeItem(AUTH); return { error: null }; },
      updateUser: async ({ password } = {}) => {
        if (password != null) { if (String(password).length < 6) return { error: { message: 'Password should be at least 6 characters.' } }; if (password === curPass()) return { error: { message: 'New password should be different from the old password.' } }; localStorage.setItem(PASSK, password); }
        return { data: { user: authUser() }, error: null };
      },
      getUser: async () => ({ data: { user: authUser() }, error: null }),
      // Verificação em duas etapas simulada: o "aplicativo" sempre mostra 123456
      mfa: {
        listFactors: async () => { const f = mfaGet(); const all = f ? [{ id: f.id, factor_type: 'totp', friendly_name: 'Celular', status: f.verified ? 'verified' : 'unverified', created_at: f.created_at }] : []; return { data: { all, totp: all.filter(x => x.status === 'verified') }, error: null }; },
        enroll: async () => { const f = { id: 'fac-' + uid().slice(0, 8), verified: false, created_at: isoNow() }; localStorage.setItem(MFAK, JSON.stringify(f)); const secret = 'JBSWY3DPEHPK3PXP'; return { data: { id: f.id, type: 'totp', totp: { secret, uri: `otpauth://totp/Jogador%20Caro:${encodeURIComponent(CREDS.email)}?secret=${secret}&issuer=Jogador%20Caro` } }, error: null }; },
        challengeAndVerify: async ({ code }) => {
          await new Promise(r => setTimeout(r, 300));
          if (String(code) !== '123456') return { error: { message: 'Invalid TOTP code entered' } };
          const f = mfaGet(); if (f) { f.verified = true; localStorage.setItem(MFAK, JSON.stringify(f)); }
          const u = authUser(); if (u) { u.aal = 'aal2'; localStorage.setItem(AUTH, JSON.stringify(u)); }
          return { data: {}, error: null };
        },
        unenroll: async () => { localStorage.removeItem(MFAK); return { data: {}, error: null }; },
        getAuthenticatorAssuranceLevel: async () => { const u = authUser(), f = mfaGet(); return { data: { currentLevel: u?.aal || 'aal1', nextLevel: f && f.verified ? 'aal2' : 'aal1' }, error: null }; },
      },
      resetPasswordForEmail: async () => { await new Promise(r => setTimeout(r, 400)); return { error: null }; },
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() { } } } }),
    },
    channel: () => ({ on(_ev, f, cb) { listeners.push({ table: f.table, cb }); return this; }, subscribe() { return this; } }),
    removeChannel: () => { },
  };

  window.JC_DEMO = { client, fn, creds: CREDS, reset() { [KEY, 'jc-demo-auth-equipe', 'jc-demo-auth-cliente', PASSK, MFAK, LASTK].forEach(k => localStorage.removeItem(k)); } };
})();
