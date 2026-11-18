-- =====================================================================
--  Barbearia Jogador Caro · Módulo de GESTÃO
--  Clientes, produtos/estoque, caixa (comandas), despesas, comissões
--  e bloqueios de agenda (folgas, almoço, feriados).
--
--  Rode DEPOIS do schema.sql, no SQL Editor do Supabase (cole tudo e RUN).
--  Pode rodar de novo sem problema: nada é apagado.
-- =====================================================================

-- ---------- Comissões dos barbeiros ----------
alter table public.barbers add column if not exists commission_service numeric(5,2) not null default 40
  check (commission_service between 0 and 100);
alter table public.barbers add column if not exists commission_product numeric(5,2) not null default 10
  check (commission_product between 0 and 100);

-- Forma de pagamento quando o agendamento é pago no balcão
alter table public.bookings add column if not exists paid_method text
  check (paid_method in ('dinheiro','pix','debito','credito'));

-- ---------- Clientes (ficha extra; o histórico vem dos agendamentos) ----------
create table if not exists public.clients (
  phone text primary key check (phone ~ '^\d{10,11}$'),
  name text not null,
  email text not null default '',
  birthday date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- ---------- Produtos ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default '',
  price numeric(10,2) not null check (price >= 0),
  cost numeric(10,2) not null default 0 check (cost >= 0),
  stock int not null default 0,
  min_stock int not null default 0 check (min_stock >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Vendas / comandas do caixa ----------
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  day date not null default (now() at time zone 'America/Sao_Paulo')::date,
  booking_id uuid references public.bookings(id) on delete set null,
  barber_id uuid references public.barbers(id) on delete set null,
  client_name text not null default '',
  phone text not null default '',
  items jsonb not null,               -- [{kind:'service'|'product', ref_id, name, qty, price, cost}]
  subtotal numeric(10,2) not null,
  discount numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  method text not null check (method in ('dinheiro','pix','debito','credito')),
  status text not null default 'ok' check (status in ('ok','cancelada')),
  notes text not null default ''
);
create index if not exists sales_day_idx on public.sales (day);
create index if not exists sales_booking_idx on public.sales (booking_id);

-- ---------- Despesas ----------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  description text not null,
  category text not null default 'Outros',
  amount numeric(10,2) not null check (amount > 0),
  barber_id uuid references public.barbers(id) on delete set null,  -- usado em pagamento de comissão
  created_at timestamptz not null default now()
);
create index if not exists expenses_day_idx on public.expenses (day);

-- ---------- Bloqueios de agenda ----------
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid references public.barbers(id) on delete cascade,  -- vazio = barbearia inteira
  starts_at timestamp not null,
  ends_at timestamp not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists blocks_starts_idx on public.blocks (starts_at);

-- ---------- Segurança: tudo isso é só do administrador ----------
alter table public.clients  enable row level security;
alter table public.products enable row level security;
alter table public.sales    enable row level security;
alter table public.expenses enable row level security;
alter table public.blocks   enable row level security;

drop policy if exists "admin clientes" on public.clients;
create policy "admin clientes" on public.clients for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin produtos" on public.products;
create policy "admin produtos" on public.products for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin vendas" on public.sales;
create policy "admin vendas" on public.sales for select using (public.is_admin());  -- escrita só pelas funções abaixo
drop policy if exists "admin despesas" on public.expenses;
create policy "admin despesas" on public.expenses for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin bloqueios" on public.blocks;
create policy "admin bloqueios" on public.blocks for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Horários ocupados agora consideram os bloqueios ----------
create or replace function public.busy_slots(p_date date)
returns table (barber_id uuid, starts_at timestamp, ends_at timestamp)
language sql stable security definer set search_path = public as $$
  select b.barber_id, b.starts_at, b.ends_at
  from public.bookings b
  where b.status <> 'cancelado'
    and b.starts_at < (p_date + 1)::timestamp
    and b.ends_at   >  p_date::timestamp
  union all
  select br.id, k.starts_at, k.ends_at
  from public.blocks k
  join public.barbers br on (k.barber_id is null or br.id = k.barber_id)
  where k.starts_at < (p_date + 1)::timestamp
    and k.ends_at   >  p_date::timestamp;
$$;

-- ---------- Registrar venda (atômico: baixa estoque e quita o agendamento) ----------
create or replace function public.register_sale(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; it jsonb; v_items jsonb := '[]'::jsonb;
  v_qty int; v_price numeric; v_cost numeric; v_sub numeric := 0; v_disc numeric; v_prod public.products;
  v_method text := p->>'method';
begin
  if not public.is_admin() then raise exception 'Acesso negado'; end if;
  if v_method not in ('dinheiro','pix','debito','credito') then raise exception 'Forma de pagamento inválida'; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 then raise exception 'Comanda vazia'; end if;

  for it in select * from jsonb_array_elements(p->'items') loop
    v_qty := greatest(1, coalesce((it->>'qty')::int, 1));
    v_price := greatest(0, coalesce((it->>'price')::numeric, 0));
    v_cost := 0;
    if it->>'kind' = 'product' then
      update public.products set stock = stock - v_qty where id = (it->>'ref_id')::uuid returning * into v_prod;
      if not found then raise exception 'Produto não encontrado'; end if;
      if v_prod.stock < 0 then raise exception 'Estoque insuficiente de %', v_prod.name; end if;
      v_cost := v_prod.cost;
    elsif it->>'kind' <> 'service' then
      raise exception 'Item inválido';
    end if;
    v_items := v_items || jsonb_build_object('kind', it->>'kind', 'ref_id', it->>'ref_id', 'name', it->>'name',
                                             'qty', v_qty, 'price', v_price, 'cost', v_cost);
    v_sub := v_sub + v_qty * v_price;
  end loop;

  v_disc := least(greatest(coalesce((p->>'discount')::numeric, 0), 0), v_sub);
  insert into public.sales (booking_id, barber_id, client_name, phone, items, subtotal, discount, total, method, notes)
  values (nullif(p->>'booking_id','')::uuid, nullif(p->>'barber_id','')::uuid,
          left(coalesce(p->>'client_name',''), 80), regexp_replace(coalesce(p->>'phone',''), '\D', '', 'g'),
          v_items, v_sub, v_disc, v_sub - v_disc, v_method, left(coalesce(p->>'notes',''), 300))
  returning id into v_id;

  if nullif(p->>'booking_id','') is not null then
    update public.bookings set pay_status = 'pago', status = 'concluido', paid_method = v_method
     where id = (p->>'booking_id')::uuid;
  end if;
  return v_id;
end; $$;

-- ---------- Cancelar venda (devolve estoque e reabre o agendamento) ----------
create or replace function public.cancel_sale(p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare s public.sales; it jsonb;
begin
  if not public.is_admin() then raise exception 'Acesso negado'; end if;
  select * into s from public.sales where id = p_id for update;
  if not found then return 'nao_encontrada'; end if;
  if s.status = 'cancelada' then return 'ja_cancelada'; end if;
  for it in select * from jsonb_array_elements(s.items) loop
    if it->>'kind' = 'product' then
      update public.products set stock = stock + (it->>'qty')::int where id = (it->>'ref_id')::uuid;
    end if;
  end loop;
  update public.sales set status = 'cancelada' where id = p_id;
  if s.booking_id is not null then
    update public.bookings set pay_status = 'aguardando', paid_method = null where id = s.booking_id;
  end if;
  return 'ok';
end; $$;

revoke execute on function public.register_sale(jsonb) from anon;
revoke execute on function public.cancel_sale(uuid) from anon;
grant execute on function public.register_sale(jsonb) to authenticated;
grant execute on function public.cancel_sale(uuid) to authenticated;

-- ---------- Visão de clientes (histórico agregado por celular) ----------
create or replace view public.client_stats with (security_invoker = on) as
with nowsp as (select (now() at time zone 'America/Sao_Paulo') as t),
bk as (
  select b.*, row_number() over (partition by b.phone order by b.starts_at desc) as rn,
         exists (select 1 from public.sales x where x.booking_id = b.id and x.status = 'ok') as via_sale
  from public.bookings b where b.phone <> ''
),
agg as (
  select phone,
    max(client_name) filter (where rn = 1) as name,
    max(email) filter (where email <> '') as email,
    count(*) filter (where status <> 'cancelado' and starts_at <= (select t from nowsp)) as visits,
    max(starts_at) filter (where status <> 'cancelado' and starts_at <= (select t from nowsp)) as last_visit,
    min(starts_at) filter (where status = 'confirmado' and starts_at > (select t from nowsp)) as next_visit,
    coalesce(sum(price) filter (where pay_status = 'pago' and not via_sale), 0) as spent,
    count(*) filter (where status = 'cancelado') as cancels
  from bk group by phone
),
sl as (
  select phone, sum(total) as spent from public.sales where status = 'ok' and phone <> '' group by phone
)
select coalesce(c.phone, a.phone) as phone,
       coalesce(c.name, a.name) as name,
       coalesce(nullif(c.email, ''), a.email, '') as email,
       c.birthday, coalesce(c.notes, '') as notes,
       coalesce(a.visits, 0) as visits, a.last_visit, a.next_visit,
       coalesce(a.spent, 0) + coalesce(sl.spent, 0) as spent,
       coalesce(a.cancels, 0) as cancels,
       (c.phone is not null) as registered
from public.clients c
full outer join agg a on a.phone = c.phone
left join sl on sl.phone = coalesce(c.phone, a.phone);

grant select on public.client_stats to authenticated;

-- Painel ao vivo também para vendas
do $$ begin
  alter publication supabase_realtime add table public.sales;
exception when duplicate_object then null; end $$;

-- ---------- Produtos iniciais (só se a tabela estiver vazia) ----------
insert into public.products (name, category, price, cost, stock, min_stock)
select * from (values
 ('Pomada Modeladora Matte','Finalizadores',45,18,12,4),
 ('Pomada Brilho Clássica','Finalizadores',42,16,8,4),
 ('Óleo para Barba 30ml','Barba',55,22,10,3),
 ('Balm Pós-barba','Barba',48,19,6,3),
 ('Shampoo Antiqueda','Cabelo',60,25,5,2),
 ('Minoxidil 5%','Barba',89,48,4,2),
 ('Cerveja Long Neck','Bar',12,5,24,12),
 ('Refrigerante Lata','Bar',7,3,18,12)
) v where not exists (select 1 from public.products);
