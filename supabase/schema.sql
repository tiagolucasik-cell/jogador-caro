-- =====================================================================
--  Barbearia Jogador Caro · Banco de dados (Supabase / PostgreSQL)
--  Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- =====================================================================

create extension if not exists btree_gist;

-- ---------- Administradores ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Serviços ----------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  duration int not null check (duration between 5 and 480),
  active boolean not null default true,
  featured boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Barbeiros ----------
create table if not exists public.barbers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default '',
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Configurações (linha única) ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  whatsapp text not null default '',
  address text not null default '',
  slot_interval int not null default 30 check (slot_interval between 10 and 120),
  hours jsonb not null
);

-- ---------- Agendamentos ----------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  service_id uuid references public.services(id) on delete set null,
  service_name text not null,
  price numeric(10,2) not null,
  duration int not null,
  barber_id uuid references public.barbers(id) on delete set null,
  starts_at timestamp not null,          -- horário local da barbearia (America/Sao_Paulo)
  ends_at timestamp not null,
  client_name text not null,
  phone text not null,                   -- só dígitos, com DDD
  email text not null default '',
  notes text not null default '',
  payment text not null check (payment in ('pix','card','local')),
  pay_status text not null default 'aguardando'
    check (pay_status in ('aguardando','processando','pago','recusado','expirado','estornado')),
  status text not null default 'confirmado'
    check (status in ('confirmado','concluido','cancelado')),
  mp_payment_id text,
  card_brand text,
  card_last4 text,
  installments int not null default 1,
  pix_qr text,
  pix_qr_base64 text,
  pix_expires_at timestamptz,
  created_at timestamptz not null default now(),
  -- Impede dois clientes no mesmo barbeiro no mesmo horário (mesmo com cliques simultâneos)
  constraint no_overlap exclude using gist (
    barber_id with =, tsrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelado')
);
create index if not exists bookings_starts_idx on public.bookings (starts_at);
create index if not exists bookings_phone_idx on public.bookings (phone);

-- ---------- Segurança (RLS) ----------
alter table public.admins   enable row level security;
alter table public.services enable row level security;
alter table public.barbers  enable row level security;
alter table public.settings enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "admin ve a si mesmo" on public.admins;
create policy "admin ve a si mesmo" on public.admins for select using (user_id = auth.uid());

drop policy if exists "publico le servicos" on public.services;
create policy "publico le servicos" on public.services for select using (active or public.is_admin());
drop policy if exists "admin gerencia servicos" on public.services;
create policy "admin gerencia servicos" on public.services for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "publico le barbeiros" on public.barbers;
create policy "publico le barbeiros" on public.barbers for select using (active or public.is_admin());
drop policy if exists "admin gerencia barbeiros" on public.barbers;
create policy "admin gerencia barbeiros" on public.barbers for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "publico le config" on public.settings;
create policy "publico le config" on public.settings for select using (true);
drop policy if exists "admin altera config" on public.settings;
create policy "admin altera config" on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- Agendamentos: só o admin lê/escreve direto. Clientes usam as funções abaixo.
drop policy if exists "admin gerencia agendamentos" on public.bookings;
create policy "admin gerencia agendamentos" on public.bookings for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Funções públicas (expõem só o necessário) ----------

-- Horários ocupados de um dia (sem dados de clientes)
create or replace function public.busy_slots(p_date date)
returns table (barber_id uuid, starts_at timestamp, ends_at timestamp)
language sql stable security definer set search_path = public as $$
  select b.barber_id, b.starts_at, b.ends_at
  from public.bookings b
  where b.status <> 'cancelado'
    and b.starts_at < (p_date + 1)::timestamp
    and b.ends_at   >  p_date::timestamp;
$$;

-- "Meus horários": exige celular + e-mail usados no agendamento
create or replace function public.my_bookings(p_phone text, p_email text)
returns table (id uuid, code text, service_name text, price numeric, starts_at timestamp,
               barber_name text, status text, pay_status text, payment text,
               pix_qr text, pix_qr_base64 text)
language sql stable security definer set search_path = public as $$
  select b.id, b.code, b.service_name, b.price, b.starts_at, br.name, b.status, b.pay_status,
         b.payment, b.pix_qr, b.pix_qr_base64
  from public.bookings b left join public.barbers br on br.id = b.barber_id
  where b.phone = regexp_replace(coalesce(p_phone,''), '\D', '', 'g')
    and lower(b.email) = lower(trim(coalesce(p_email,'')))
    and b.email <> ''
  order by b.starts_at desc
  limit 30;
$$;

-- Situação de um agendamento (usada para detectar o Pix pago em tempo real)
create or replace function public.booking_status(p_id uuid, p_code text)
returns table (status text, pay_status text)
language sql stable security definer set search_path = public as $$
  select status, pay_status from public.bookings where id = p_id and code = upper(trim(p_code));
$$;

-- Cancelamento pelo cliente (até 2h antes)
create or replace function public.cancel_booking(p_id uuid, p_phone text, p_email text)
returns text language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings
   where id = p_id
     and phone = regexp_replace(coalesce(p_phone,''), '\D', '', 'g')
     and lower(email) = lower(trim(coalesce(p_email,'')));
  if not found then return 'nao_encontrado'; end if;
  if b.status <> 'confirmado' then return 'nao_cancelavel'; end if;
  if b.starts_at < (now() at time zone 'America/Sao_Paulo') + interval '2 hours' then return 'prazo'; end if;
  update public.bookings set status = 'cancelado',
         pay_status = case when pay_status = 'aguardando' then 'expirado' else pay_status end
   where id = p_id;
  return 'ok';
end; $$;

grant execute on function public.busy_slots(date) to anon, authenticated;
grant execute on function public.my_bookings(text, text) to anon, authenticated;
grant execute on function public.booking_status(uuid, text) to anon, authenticated;
grant execute on function public.cancel_booking(uuid, text, text) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Atualização ao vivo no painel do admin
do $$ begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null; end $$;

-- ---------- Dados iniciais ----------
insert into public.settings (id, whatsapp, address, slot_interval, hours) values
 (1, '11999990000', 'Rua dos Craques, 10 · Centro · São Paulo/SP', 30,
  '{"0":null,"1":["09:00","20:00"],"2":["09:00","20:00"],"3":["09:00","20:00"],"4":["09:00","20:00"],"5":["09:00","21:00"],"6":["08:00","18:00"]}')
on conflict (id) do nothing;

insert into public.services (name, description, price, duration, featured, sort)
select * from (values
 ('Corte Social','Tesoura e máquina, finalização com pomada.',45,30,false,1),
 ('Degradê','Fade navalhado com acabamento na navalha.',55,45,false,2),
 ('Barba Completa','Toalha quente, navalha e balm hidratante.',40,30,false,3),
 ('Corte + Barba','O combo clássico, com toalha quente.',85,60,false,4),
 ('Pezinho e Acabamento','Contorno, nuca e laterais entre um corte e outro.',20,15,false,5),
 ('Sobrancelha','Limpeza e desenho na navalha.',15,15,false,6),
 ('Pigmentação','Preenchimento de falhas no corte ou na barba.',35,30,false,7),
 ('Platinado','Descoloração global com matização.',160,120,false,8),
 ('Combo Jogador Caro','Corte, barba, sobrancelha e hidratação capilar.',120,90,true,0)
) v where not exists (select 1 from public.services);

insert into public.barbers (name, role, sort)
select * from (values
 ('Alex','Barbeiro · corte, barba e acabamento',1)
) v where not exists (select 1 from public.barbers);
