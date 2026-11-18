-- =====================================================================
--  Barbearia Jogador Caro · Melhorias (avisos automáticos e vitrine)
--  Rode DEPOIS do schema.sql e do gestao.sql, no SQL Editor do Supabase.
--  Pode rodar de novo sem problema: nada é apagado.
-- =====================================================================

-- ---------- Contatos para os avisos (só o administrador lê) ----------
-- Ficam fora da tabela "barbers" de propósito: ela é pública (o site mostra a equipe),
-- e telefone e e-mail pessoais dos barbeiros não podem vazar para visitantes.
create table if not exists public.barber_contacts (
  barber_id uuid primary key references public.barbers(id) on delete cascade,
  whatsapp text not null default '' check (whatsapp = '' or whatsapp ~ '^\d{10,11}$'),
  email text not null default ''
);
create table if not exists public.notify_settings (
  id int primary key default 1 check (id = 1),
  owner_email text not null default ''          -- recebe cópia de cada agendamento (opcional)
);
insert into public.notify_settings (id) values (1) on conflict (id) do nothing;

alter table public.barber_contacts enable row level security;
alter table public.notify_settings enable row level security;
drop policy if exists "admin contatos" on public.barber_contacts;
create policy "admin contatos" on public.barber_contacts for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin avisos" on public.notify_settings;
create policy "admin avisos" on public.notify_settings for all using (public.is_admin()) with check (public.is_admin());

-- Controle para nunca mandar o mesmo aviso duas vezes
alter table public.bookings add column if not exists notified_at timestamptz;
alter table public.bookings add column if not exists reminded_at timestamptz;

-- ---------- Vitrine de produtos no site ----------
-- Mostra só nome, categoria e preço de venda. Custo e quantidade exata nunca saem do painel.
create or replace function public.public_products()
returns table (id uuid, name text, category text, price numeric, last_units boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.category, p.price, (p.stock <= p.min_stock)
  from public.products p
  where p.active and p.stock > 0
  order by p.category, p.name;
$$;
grant execute on function public.public_products() to anon, authenticated;
