-- Barbearia Jogador Caro · Clube de assinaturas
-- Rode DEPOIS de todos os outros arquivos (schema, gestao, melhorias, recursos, loja,
-- atendimento, clientes e seguranca). Pode rodar de novo sem problema.
--
-- Como funciona:
--   * Planos mensais com serviços incluídos (com ou sem limite por mês), desconto nos
--     produtos e benefícios extras (parcerias, prioridade, bebida etc.).
--   * O cliente assina pela Área do cliente. A mensalidade pode ser:
--       - cobrada automaticamente todo mês no cartão (Mercado Pago, função club-billing), ou
--       - paga na barbearia (o administrador registra em Painel → Clube).
--   * Cada mensalidade paga entra no Caixa/Financeiro como uma venda do tipo "plano".
--   * Situação calculada pela data "pago até":
--       ativa        → em dia
--       atrasada     → venceu há até N dias (carência, padrão 5; benefícios mantidos)
--       inadimplente → venceu há mais de N dias (benefícios suspensos)
--       encerrando   → cliente cancelou; vale até o fim do mês já pago
--       pendente     → assinou, mas ainda não pagou a primeira mensalidade
--       cancelada    → encerrada

-- Dias de tolerância depois do vencimento (Painel → Configurações → Para o cliente)
alter table public.settings add column if not exists club_grace_days int not null default 5 check (club_grace_days between 0 and 30);

-- ---------- Planos ----------
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price > 0),
  service_ids uuid[] not null default '{}',          -- serviços incluídos
  uses_per_month int check (uses_per_month is null or uses_per_month between 1 and 60), -- vazio = ilimitado
  product_discount numeric(5,2) not null default 0 check (product_discount between 0 and 50),
  perks text not null default '',                     -- um benefício por linha
  active boolean not null default true,
  featured boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Assinaturas ----------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans(id) on delete restrict,
  user_id uuid references auth.users(id) on delete set null,
  client_name text not null,
  phone text not null check (phone ~ '^\d{10,11}$'),
  email text not null default '',
  status text not null default 'pendente' check (status in ('pendente','ativa','cancelada')),
  billing text not null default 'balcao' check (billing in ('balcao','automatico')),
  paid_until date,                                    -- benefícios valem até este dia
  auto_renew boolean not null default true,           -- false = cliente pediu para cancelar
  mp_preapproval_id text,
  started_on date not null default (now() at time zone 'America/Sao_Paulo')::date,
  canceled_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Uma assinatura em aberto por celular
create unique index if not exists subscriptions_open_phone on public.subscriptions (phone) where status <> 'cancelada';
create index if not exists subscriptions_user_idx on public.subscriptions (user_id);
create index if not exists subscriptions_email_idx on public.subscriptions (lower(email));

-- ---------- Usos do plano (cada serviço feito pelo plano) ----------
create table if not exists public.subscription_uses (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  sale_id uuid references public.sales(id) on delete set null,
  service_id uuid,
  service_name text not null,
  used_on date not null default (now() at time zone 'America/Sao_Paulo')::date,
  created_at timestamptz not null default now()
);
create index if not exists subscription_uses_sub_idx on public.subscription_uses (subscription_id, used_on);

-- Pagamentos automáticos já processados (o Mercado Pago pode repetir o aviso)
create table if not exists public.club_mp_payments (
  mp_id text primary key,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Horário agendado pelo plano
alter table public.bookings add column if not exists subscription_id uuid references public.subscriptions(id) on delete set null;

-- ---------- Segurança: só o administrador lê e altera direto ----------
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.subscription_uses enable row level security;
alter table public.club_mp_payments enable row level security;
drop policy if exists "admin planos" on public.plans;
create policy "admin planos" on public.plans for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin assinaturas" on public.subscriptions;
create policy "admin assinaturas" on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin usos" on public.subscription_uses;
create policy "admin usos" on public.subscription_uses for select using (public.is_admin());  -- escrita pelas funções
drop policy if exists "admin mp clube" on public.club_mp_payments;
create policy "admin mp clube" on public.club_mp_payments for select using (public.is_admin());

-- ---------- Regras ----------
create or replace function public.club_today() returns date language sql stable as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Situação da assinatura (mesma regra usada no site)
create or replace function public.club_state(s public.subscriptions)
returns text language sql stable as $$
  select case
    when s.status = 'cancelada' then 'cancelada'
    when s.paid_until is null then 'pendente'
    when s.paid_until >= public.club_today() then case when s.auto_renew then 'ativa' else 'encerrando' end
    when not s.auto_renew then 'cancelada'
    when s.paid_until >= public.club_today() - coalesce((select club_grace_days from public.settings where id = 1), 5) then 'atrasada'
    else 'inadimplente' end;
$$;

-- Usos no mês de p_day: serviços já feitos + horários marcados pelo plano ainda não atendidos
create or replace function public.club_used(p_sub uuid, p_day date)
returns int language sql stable security definer set search_path = public as $$
  select (
    (select count(*) from public.subscription_uses u
      where u.subscription_id = p_sub and date_trunc('month', u.used_on) = date_trunc('month', p_day))
  + (select count(*) from public.bookings b
      where b.subscription_id = p_sub and b.status = 'confirmado'
        and date_trunc('month', b.starts_at) = date_trunc('month', p_day::timestamp)
        and not exists (select 1 from public.subscription_uses u where u.booking_id = b.id))
  )::int;
$$;
revoke execute on function public.club_used(uuid, date) from public, anon, authenticated;
grant execute on function public.club_used(uuid, date) to service_role;

-- Confere se a assinatura cobre o serviço na data. Devolve '' se pode, ou o motivo.
create or replace function public.club_check(p_sub uuid, p_service uuid, p_day date, p_ignore_booking uuid default null)
returns text language plpgsql stable security definer set search_path = public as $$
declare s public.subscriptions; p public.plans; v_state text; v_used int;
begin
  select * into s from public.subscriptions where id = p_sub;
  if not found then return 'Assinatura não encontrada.'; end if;
  select * into p from public.plans where id = s.plan_id;
  v_state := public.club_state(s);
  if v_state not in ('ativa','atrasada','encerrando') then
    return case v_state when 'pendente' then 'A primeira mensalidade do clube ainda não foi paga.'
                        when 'inadimplente' then 'A mensalidade do clube está atrasada. Regularize para usar o plano.'
                        else 'A assinatura do clube está encerrada.' end;
  end if;
  if p_day > s.paid_until + case when v_state = 'encerrando' then 0 else 35 end then
    return 'Essa data fica depois do período já pago do plano.';
  end if;
  if not (p_service = any(p.service_ids)) then return 'Esse serviço não está incluído no seu plano.'; end if;
  if p.uses_per_month is not null then
    v_used := public.club_used(p_sub, p_day)
      - case when p_ignore_booking is not null and exists (
          select 1 from public.bookings b where b.id = p_ignore_booking and b.subscription_id = p_sub and b.status = 'confirmado'
            and not exists (select 1 from public.subscription_uses u where u.booking_id = b.id)) then 1 else 0 end;
    if v_used >= p.uses_per_month then
      return format('Você já usou os %s atendimentos do plano neste mês.', p.uses_per_month);
    end if;
  end if;
  return '';
end $$;
revoke execute on function public.club_check(uuid, uuid, date, uuid) from public, anon, authenticated;
grant execute on function public.club_check(uuid, uuid, date, uuid) to service_role;   -- usada pela função create-booking

-- Prorroga a assinatura e lança a mensalidade no caixa (uso interno: painel e Mercado Pago)
create or replace function public.club_extend(p_sub uuid, p_months int, p_method text, p_amount numeric, p_note text default '')
returns date language plpgsql security definer set search_path = public as $$
declare s public.subscriptions; p public.plans; v_base date; v_until date; v_today date := public.club_today();
begin
  select * into s from public.subscriptions where id = p_sub for update;
  if not found then raise exception 'Assinatura não encontrada.'; end if;
  if p_months not between 1 and 12 then raise exception 'Informe de 1 a 12 meses.'; end if;
  if p_method not in ('dinheiro','pix','debito','credito') then raise exception 'Forma de pagamento inválida'; end if;
  select * into p from public.plans where id = s.plan_id;
  v_base := case when s.paid_until is not null and s.paid_until >= v_today then s.paid_until + 1 else v_today end;
  v_until := (v_base + make_interval(months => p_months) - interval '1 day')::date;
  update public.subscriptions set status = 'ativa', paid_until = v_until, canceled_at = null, updated_at = now() where id = p_sub;
  insert into public.sales (client_name, phone, items, subtotal, discount, total, method, notes)
  values (s.client_name, s.phone,
          jsonb_build_array(jsonb_build_object('kind','plano','ref_id',p_sub,'name',
            format('Clube · %s (%s)', p.name, case when p_months = 1 then to_char(v_base, 'MM/YYYY') else p_months || ' meses' end),
            'qty',1,'price',coalesce(p_amount, p.price * p_months),'cost',0)),
          coalesce(p_amount, p.price * p_months), 0, coalesce(p_amount, p.price * p_months), p_method, left(coalesce(p_note,''), 200));
  return v_until;
end $$;
revoke execute on function public.club_extend(uuid, int, text, numeric, text) from public, anon, authenticated;
grant execute on function public.club_extend(uuid, int, text, numeric, text) to service_role;

-- ---------- Funções do painel (administrador) ----------
create or replace function public.club_pay(p_sub uuid, p_method text, p_months int default 1, p_amount numeric default null)
returns date language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso negado'; end if;
  if p_amount is not null and p_amount < 0 then raise exception 'Valor inválido.'; end if;
  return public.club_extend(p_sub, p_months, p_method, p_amount, 'Mensalidade registrada no painel');
end $$;
grant execute on function public.club_pay(uuid, text, int, numeric) to authenticated;

-- Registra o uso do plano no caixa (serviço sem cobrança)
create or replace function public.club_use(p_sub uuid, p_service uuid, p_booking uuid default null, p_sale uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_msg text; v_name text; v_id uuid;
begin
  if not public.is_admin() then raise exception 'Acesso negado'; end if;
  if p_booking is not null and exists (select 1 from public.subscription_uses where booking_id = p_booking) then
    raise exception 'Esse atendimento já foi lançado no plano.';
  end if;
  v_msg := public.club_check(p_sub, p_service, public.club_today(), p_booking);
  if v_msg <> '' then raise exception '%', v_msg; end if;
  select name into v_name from public.services where id = p_service;
  insert into public.subscription_uses (subscription_id, booking_id, sale_id, service_id, service_name)
  values (p_sub, p_booking, p_sale, p_service, coalesce(v_name, 'Serviço')) returning id into v_id;
  if p_booking is not null then update public.bookings set subscription_id = p_sub where id = p_booking; end if;
  return v_id;
end $$;
grant execute on function public.club_use(uuid, uuid, uuid, uuid) to authenticated;

-- ---------- Funções públicas ----------
-- Vitrine dos planos (sem dados de assinantes)
create or replace function public.public_plans()
returns table (id uuid, name text, description text, price numeric, service_ids uuid[], service_names text[],
               uses_per_month int, product_discount numeric, perks text, featured boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.description, p.price, p.service_ids,
         coalesce((select array_agg(s.name order by s.sort, s.price) from public.services s where s.id = any(p.service_ids) and s.active), '{}'),
         p.uses_per_month, p.product_discount, p.perks, p.featured
  from public.plans p where p.active
  order by p.sort, p.price;
$$;
grant execute on function public.public_plans() to anon, authenticated;

-- Assinatura do cliente logado (ou nula)
create or replace function public.my_subscription()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_email text := lower(coalesce(auth.jwt()->>'email', '')); s public.subscriptions; p public.plans;
begin
  if v_uid is null then return null; end if;
  select * into s from public.subscriptions x
   where (x.user_id = v_uid or (v_email <> '' and lower(x.email) = v_email))
   order by (x.status <> 'cancelada') desc, x.created_at desc limit 1;
  if not found then return null; end if;
  select * into p from public.plans where id = s.plan_id;
  return jsonb_build_object(
    'id', s.id, 'status', s.status, 'state', public.club_state(s), 'billing', s.billing, 'paid_until', s.paid_until,
    'auto_renew', s.auto_renew, 'started_on', s.started_on, 'client_name', s.client_name, 'phone', s.phone,
    'used', public.club_used(s.id, public.club_today()),
    'plan', jsonb_build_object('id', p.id, 'name', p.name, 'price', p.price, 'service_ids', p.service_ids,
      'uses_per_month', p.uses_per_month, 'product_discount', p.product_discount, 'perks', p.perks,
      'service_names', coalesce((select to_jsonb(array_agg(sv.name)) from public.services sv where sv.id = any(p.service_ids)), '[]'::jsonb)),
    'uses', coalesce((select jsonb_agg(u order by u.used_on desc) from (
      select used_on, service_name from public.subscription_uses where subscription_id = s.id order by used_on desc limit 12) u), '[]'::jsonb));
end $$;
revoke execute on function public.my_subscription() from public, anon;
grant execute on function public.my_subscription() to authenticated;

-- Área do cliente: agora também traz a assinatura do clube
create or replace function public.my_area()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt()->>'email', ''));
  v_acc jsonb;
begin
  if v_uid is null or v_email = '' then raise exception 'Faça login para ver sua área.'; end if;
  select to_jsonb(a) into v_acc from public.client_accounts a where a.user_id = v_uid;
  return jsonb_build_object(
    'account', v_acc,
    'bookings', coalesce((
      select jsonb_agg(x order by x.starts_at desc) from (
        select b.id, b.code, b.client_name, b.service_id, b.service_name, b.price, b.duration, b.starts_at, b.status,
               b.pay_status, b.payment, b.phone, b.barber_id, br.name as barber_name,
               b.pix_qr, b.pix_qr_base64, b.card_brand, b.card_last4, b.installments, b.subscription_id
        from public.bookings b left join public.barbers br on br.id = b.barber_id
        where lower(b.email) = v_email
        order by b.starts_at desc limit 80) x), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(o order by o.created_at desc) from (
        select id, code, items, total, pickup, status, created_at
        from public.orders where user_id = v_uid
        order by created_at desc limit 40) o), '[]'::jsonb),
    'subscription', public.my_subscription()
  );
end $$;
revoke execute on function public.my_area() from public, anon;
grant execute on function public.my_area() to authenticated;

-- Assinar (cliente logado). Começa "pendente" até a primeira mensalidade ser paga.
create or replace function public.club_subscribe(p_plan uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_email text := lower(coalesce(auth.jwt()->>'email', ''));
        a public.client_accounts; p public.plans; s public.subscriptions; v_id uuid;
begin
  if v_uid is null then raise exception 'Entre na sua conta para assinar.'; end if;
  select * into a from public.client_accounts where user_id = v_uid;
  if not found or length(coalesce(a.name,'')) < 3 or length(coalesce(a.phone,'')) < 10 then
    raise exception 'Complete seu nome e celular em Meus dados antes de assinar.';
  end if;
  select * into p from public.plans where id = p_plan and active;
  if not found then raise exception 'Plano indisponível.'; end if;
  select * into s from public.subscriptions
   where status <> 'cancelada' and (user_id = v_uid or phone = a.phone or (v_email <> '' and lower(email) = v_email)) limit 1;
  if found then
    if public.club_state(s) = 'pendente' then   -- ainda não pagou: troca de plano à vontade
      update public.subscriptions set plan_id = p.id, user_id = v_uid, updated_at = now() where id = s.id;
      return s.id;
    end if;
    raise exception 'Você já tem uma assinatura do clube. Para trocar de plano, fale com a barbearia.';
  end if;
  insert into public.subscriptions (plan_id, user_id, client_name, phone, email)
  values (p.id, v_uid, a.name, a.phone, v_email) returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.club_subscribe(uuid) from public, anon;
grant execute on function public.club_subscribe(uuid) to authenticated;

-- Cancelar (cliente logado). Mantém os benefícios até o fim do período pago.
-- Quem paga no cartão automático cancela pela função club-billing, que também avisa o Mercado Pago.
create or replace function public.club_cancel_mine()
returns text language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); s public.subscriptions;
begin
  if v_uid is null then raise exception 'Entre na sua conta.'; end if;
  select * into s from public.subscriptions where user_id = v_uid and status <> 'cancelada' order by created_at desc limit 1;
  if not found then return 'nao_encontrada'; end if;
  if s.billing = 'automatico' and s.mp_preapproval_id is not null and s.auto_renew then return 'usar_club_billing'; end if;
  if s.paid_until is null or s.paid_until < public.club_today() then
    update public.subscriptions set status = 'cancelada', auto_renew = false, canceled_at = now(), updated_at = now() where id = s.id;
  else
    update public.subscriptions set auto_renew = false, canceled_at = now(), updated_at = now() where id = s.id;
  end if;
  return 'ok';
end $$;
revoke execute on function public.club_cancel_mine() from public, anon;
grant execute on function public.club_cancel_mine() to authenticated;

-- Aviso em tempo real no painel
do $$ begin
  alter publication supabase_realtime add table public.subscriptions;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- ---------- Planos de exemplo (só se ainda não houver nenhum) ----------
-- Confira preços e serviços em Painel → Clube → Planos.
insert into public.plans (name, description, price, service_ids, uses_per_month, product_discount, perks, featured, sort)
select v.name, v.description, v.price,
       coalesce((select array_agg(s.id) from public.services s where s.name = any(v.svcs)), '{}'),
       v.uses, v.disc, v.perks, v.featured, v.sort
from (values
  ('Clube Corte', 'Para quem mantém o corte sempre em dia.', 89.00, array['Corte Social','Degradê','Pezinho e Acabamento'], 4, 10.00,
   E'Agendamento sem pagar na hora\nPezinho entre um corte e outro', false, 1),
  ('Clube Corte + Barba', 'Corte e barba alinhados o mês todo.', 149.00, array['Corte Social','Degradê','Barba Completa','Corte + Barba','Pezinho e Acabamento','Sobrancelha'], 4, 15.00,
   E'Agendamento sem pagar na hora\nBebida por conta da casa\nPrioridade na fila de espera', true, 2),
  ('Clube Jogador Caro', 'Tudo liberado, quantas vezes quiser.', 249.00, array['Corte Social','Degradê','Barba Completa','Corte + Barba','Pezinho e Acabamento','Sobrancelha','Combo Jogador Caro'], null, 20.00,
   E'Atendimentos ilimitados no mês\nBebida por conta da casa\nPrioridade na fila de espera\nBrinde no aniversário', false, 3)
) as v(name, description, price, svcs, uses, disc, perks, featured, sort)
where not exists (select 1 from public.plans);
