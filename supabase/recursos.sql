-- =====================================================================
--  Barbearia Jogador Caro · Recursos avançados
--  Agenda (encaixes, retornos, confirmação de presença), portfólio de
--  fotos, fila de autoatendimento, financeiro completo (fixas/variáveis,
--  contas a pagar, parcelas e recorrências) e atendimento por WhatsApp.
--
--  Rode DEPOIS do schema.sql, gestao.sql e melhorias.sql, no SQL Editor
--  do Supabase (cole tudo e RUN). Pode rodar de novo: nada é apagado.
-- =====================================================================

-- ---------- Agenda: tipo, origem, retorno e confirmação ----------
alter table public.bookings add column if not exists kind text not null default 'normal'
  check (kind in ('normal','encaixe','retorno'));
alter table public.bookings add column if not exists parent_id uuid references public.bookings(id) on delete set null;
alter table public.bookings add column if not exists source text not null default 'site'
  check (source in ('site','balcao','whatsapp','fila'));
alter table public.bookings add column if not exists confirmed_at timestamptz;          -- cliente confirmou presença
alter table public.bookings add column if not exists noconfirm_alerted_at timestamptz;  -- responsável já foi avisado

-- Encaixe pode ocupar o mesmo horário de outro cliente (decisão do barbeiro).
-- Os demais tipos continuam travados: o banco recusa dois clientes no mesmo horário,
-- mesmo com clique duplo ou dois aparelhos ao mesmo tempo.
alter table public.bookings drop constraint if exists no_overlap;
alter table public.bookings add constraint no_overlap exclude using gist (
  barber_id with =, tsrange(starts_at, ends_at) with &&
) where (status <> 'cancelado' and kind <> 'encaixe');

-- ---------- Financeiro: fixas/variáveis, contas a pagar, parcelas e recorrências ----------
alter table public.expenses add column if not exists kind text not null default 'variavel'
  check (kind in ('fixa','variavel'));
alter table public.expenses add column if not exists status text not null default 'pago'
  check (status in ('pago','pendente'));
alter table public.expenses add column if not exists paid_on date;
alter table public.expenses add column if not exists recurrence text not null default 'unica'
  check (recurrence in ('unica','parcelada','mensal'));
alter table public.expenses add column if not exists group_id uuid;
alter table public.expenses add column if not exists installment int;
alter table public.expenses add column if not exists installments int;
create index if not exists expenses_status_idx on public.expenses (status);
create index if not exists expenses_group_idx on public.expenses (group_id);

-- ---------- Portfólio (fotos dos cortes) ----------
create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  title text not null default '',
  service_id uuid references public.services(id) on delete set null,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.gallery enable row level security;
drop policy if exists "publico le galeria" on public.gallery;
create policy "publico le galeria" on public.gallery for select using (active or public.is_admin());
drop policy if exists "admin galeria" on public.gallery;
create policy "admin galeria" on public.gallery for all using (public.is_admin()) with check (public.is_admin());

-- Pasta pública de fotos (Storage). Só o administrador envia ou apaga.
insert into storage.buckets (id, name, public) values ('galeria', 'galeria', true)
on conflict (id) do nothing;
drop policy if exists "admin envia fotos" on storage.objects;
create policy "admin envia fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'galeria' and public.is_admin());
drop policy if exists "admin altera fotos" on storage.objects;
create policy "admin altera fotos" on storage.objects for update to authenticated
  using (bucket_id = 'galeria' and public.is_admin());
drop policy if exists "admin apaga fotos" on storage.objects;
create policy "admin apaga fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'galeria' and public.is_admin());

-- Troca as fotos de exemplo antigas (só elas; fotos enviadas por você não são tocadas)
delete from public.gallery where image_url like 'https://images.unsplash.com/photo-%' and (image_url like '%1599351431202-1e0f0137899a%' or image_url like '%1622286342621-4bd786c2447c%' or image_url like '%1635273051937-a0ddef9573b6%' or image_url like '%1517832606299-7ae9b720a186%' or image_url like '%1647140655214-e4a2d914971f%' or image_url like '%1596728325488-58c87691e9af%' or image_url like '%1520338661084-680395057c93%' or image_url like '%1503951914875-452162b0f3f1%');

-- Fotos de exemplo (só se a galeria estiver vazia). Troque pelas fotos reais no painel → Portfólio.
insert into public.gallery (image_url, title, sort)
select * from (values
 ('https://images.unsplash.com/photo-1618049049816-43a00d5b0c3d?w=900&q=75&auto=format&fit=crop','Topete com degradê',1),
 ('https://images.unsplash.com/photo-1630827020718-3433092696e7?w=900&q=75&auto=format&fit=crop','Degradê com barba desenhada',2),
 ('https://images.unsplash.com/photo-1568339434343-2a640a1a9946?w=900&q=75&auto=format&fit=crop','Degradê com risco na navalha',3),
 ('https://images.unsplash.com/photo-1562004760-aceed7bb0fe3?w=900&q=75&auto=format&fit=crop','Pompadour clássico',4),
 ('https://images.unsplash.com/photo-1578390432942-d323db577792?w=900&q=75&auto=format&fit=crop','Crop texturizado',5),
 ('https://images.unsplash.com/photo-1629189784191-9afdcbcb0398?w=900&q=75&auto=format&fit=crop','Barba cheia alinhada',6),
 ('https://images.unsplash.com/photo-1764592358977-a181a6e71af4?w=900&q=75&auto=format&fit=crop','Flat top com degradê',7),
 ('https://images.unsplash.com/photo-1599834562135-b6fc90e642ca?w=900&q=75&auto=format&fit=crop','Social com barba curta',8),
 ('https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=900&q=75&auto=format&fit=crop','Cabelo médio e barba',9),
 ('https://images.unsplash.com/photo-1599011176306-4a96f1516d4d?w=900&q=75&auto=format&fit=crop','Barba na tesoura',10),
 ('https://images.unsplash.com/photo-1648221122323-572c13a31663?w=900&q=75&auto=format&fit=crop','Acabamento na máquina',11),
 ('https://images.unsplash.com/photo-1567894340315-735d7c361db0?w=900&q=75&auto=format&fit=crop','Platinado',12)
) v(image_url, title, sort) where not exists (select 1 from public.gallery);

-- ---------- Fila de autoatendimento (QR Code na entrada) ----------
create table if not exists public.queue (
  id uuid primary key default gen_random_uuid(),
  token text not null default replace(gen_random_uuid()::text, '-', ''),
  name text not null,
  phone text not null default '',
  service_id uuid references public.services(id) on delete set null,
  service_name text not null default '',
  duration int not null default 30,
  barber_id uuid references public.barbers(id) on delete set null,   -- vazio = qualquer barbeiro
  status text not null default 'aguardando'
    check (status in ('aguardando','chamado','atendendo','concluido','desistiu')),
  booking_id uuid references public.bookings(id) on delete set null,
  created_at timestamptz not null default now(),
  called_at timestamptz
);
create index if not exists queue_created_idx on public.queue (created_at);
-- Um lugar por celular na fila
create unique index if not exists queue_phone_active on public.queue (phone)
  where phone <> '' and status in ('aguardando','chamado');
alter table public.queue enable row level security;
drop policy if exists "admin fila" on public.queue;
create policy "admin fila" on public.queue for all using (public.is_admin()) with check (public.is_admin());

-- Situação da fila agora (para a tela de entrada): quantos esperam e tempo estimado
create or replace function public.queue_info()
returns table (waiting int, est_minutes int)
language sql stable security definer set search_path = public as $$
  select count(*)::int,
         (coalesce(sum(duration), 0) / greatest(1, (select count(*) from public.barbers where active)))::int
  from public.queue
  where status = 'aguardando' and created_at > now() - interval '14 hours';
$$;

-- Entrar na fila (público). Devolve o lugar já existente se o celular já estiver na fila.
create or replace function public.queue_join(p_name text, p_phone text, p_service_id uuid, p_barber_id uuid)
returns table (id uuid, token text)
language plpgsql security definer set search_path = public as $$
declare v_phone text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
        v_svc public.services; v_hours jsonb; v_now timestamp := now() at time zone 'America/Sao_Paulo';
        v_id uuid; v_tok text;
begin
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Informe seu nome.'; end if;
  if length(v_phone) not between 10 and 11 then raise exception 'Informe o celular com DDD.'; end if;
  select * into v_svc from public.services where services.id = p_service_id and active;
  if not found then raise exception 'Escolha um serviço.'; end if;
  select hours -> extract(dow from v_now)::int::text into v_hours from public.settings where settings.id = 1;
  if v_hours is null or jsonb_typeof(v_hours) <> 'array'
     or v_now::time < (v_hours->>0)::time or v_now::time >= (v_hours->>1)::time then
    raise exception 'A barbearia está fechada agora. Agende um horário pelo site.';
  end if;
  select q.id, q.token into v_id, v_tok from public.queue q
   where q.phone = v_phone and q.status in ('aguardando','chamado');
  if found then return query select v_id, v_tok; return; end if;
  if (select count(*) from public.queue where status = 'aguardando' and created_at > now() - interval '14 hours') >= 30 then
    raise exception 'A fila está cheia no momento. Fale com a recepção.';
  end if;
  insert into public.queue (name, phone, service_id, service_name, duration, barber_id)
  values (left(trim(p_name), 60), v_phone, v_svc.id, v_svc.name, v_svc.duration,
          (select b.id from public.barbers b where b.id = p_barber_id and b.active))
  returning queue.id, queue.token into v_id, v_tok;
  return query select v_id, v_tok;
end; $$;

-- Posição na fila (só quem tem o código do lugar consegue ver)
create or replace function public.queue_status(p_id uuid, p_token text)
returns table (status text, position int, ahead_minutes int, service_name text, barber_name text, called_at timestamptz)
language sql stable security definer set search_path = public as $$
  select q.status,
         (select count(*) from public.queue o where o.status = 'aguardando' and o.created_at <= q.created_at
            and o.created_at > now() - interval '14 hours'
            and (q.barber_id is null or o.barber_id is null or o.barber_id = q.barber_id))::int,
         ((select coalesce(sum(o.duration), 0) from public.queue o where o.status = 'aguardando' and o.created_at < q.created_at
            and o.created_at > now() - interval '14 hours')
          / greatest(1, (select count(*) from public.barbers where active)))::int,
         q.service_name, br.name, q.called_at
  from public.queue q left join public.barbers br on br.id = q.barber_id
  where q.id = p_id and q.token = p_token;
$$;

-- Sair da fila
create or replace function public.queue_leave(p_id uuid, p_token text)
returns text language sql security definer set search_path = public as $$
  update public.queue set status = 'desistiu'
   where id = p_id and token = p_token and status in ('aguardando','chamado');
  select 'ok';
$$;

grant execute on function public.queue_info() to anon, authenticated;
grant execute on function public.queue_join(text, text, uuid, uuid) to anon, authenticated;
grant execute on function public.queue_status(uuid, text) to anon, authenticated;
grant execute on function public.queue_leave(uuid, text) to anon, authenticated;

-- ---------- Atendimento automático pelo WhatsApp ----------
create table if not exists public.bot_settings (
  id int primary key default 1 check (id = 1),
  enabled boolean not null default false,       -- robô responde sozinho
  ai_enabled boolean not null default false,    -- usa IA para entender mensagens livres (opcional)
  greeting text not null default '',            -- frase de boas-vindas (opcional)
  confirm_hours int not null default 3 check (confirm_hours between 1 and 24)  -- avisa o responsável se o cliente não confirmou até X horas antes
);
insert into public.bot_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.wa_sessions (
  phone text primary key,
  state jsonb not null default '{}',
  human_until timestamptz,                      -- cliente pediu atendente: robô fica em silêncio até aqui
  updated_at timestamptz not null default now()
);
create table if not exists public.wa_messages (
  id bigint generated always as identity primary key,
  phone text not null,
  direction text not null check (direction in ('in','out')),
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists wa_messages_created_idx on public.wa_messages (created_at desc);

alter table public.bot_settings enable row level security;
alter table public.wa_sessions  enable row level security;
alter table public.wa_messages  enable row level security;
drop policy if exists "admin robo" on public.bot_settings;
create policy "admin robo" on public.bot_settings for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin sessoes" on public.wa_sessions;
create policy "admin sessoes" on public.wa_sessions for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin mensagens" on public.wa_messages;
create policy "admin mensagens" on public.wa_messages for select using (public.is_admin());

-- Painel ao vivo: fila e conversas
do $$ begin
  alter publication supabase_realtime add table public.queue;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.wa_messages;
exception when duplicate_object then null; end $$;
