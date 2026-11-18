-- Barbearia Jogador Caro · Área do cliente (conta no site)
-- Rode DEPOIS de schema.sql, gestao.sql, melhorias.sql, recursos.sql e loja.sql.
-- Pode rodar de novo sem problema.
--
-- O cliente entra com o e-mail e um código de 6 dígitos (sem senha).
-- Ele vê só o que é dele: os agendamentos feitos com o mesmo e-mail e os pedidos da loja
-- feitos logado. Nada do painel fica acessível: todas as tabelas da barbearia continuam
-- liberadas só para administradores (public.is_admin()).
--
-- IMPORTANTE (no painel do Supabase, veja o LEIA-ME):
--   Authentication → Sign In / Providers → "Allow new users to sign up" LIGADO
--   Authentication → Emails → "Magic Link": incluir o código {{ .Token }} no e-mail

-- ---------- Conta do cliente ----------
create table if not exists public.client_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  phone text not null default '',
  birthday date,
  prefs text not null default '',          -- "como gosto do meu corte", visto pelo barbeiro
  whatsapp_ok boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists client_accounts_phone_idx on public.client_accounts (phone);

alter table public.client_accounts enable row level security;
drop policy if exists "cliente le a propria conta" on public.client_accounts;
create policy "cliente le a propria conta" on public.client_accounts for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "cliente cria a propria conta" on public.client_accounts;
create policy "cliente cria a propria conta" on public.client_accounts for insert
  with check (user_id = auth.uid() and lower(email) = lower(coalesce(auth.jwt()->>'email', '')));
drop policy if exists "cliente altera a propria conta" on public.client_accounts;
create policy "cliente altera a propria conta" on public.client_accounts for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and lower(email) = lower(coalesce(auth.jwt()->>'email', '')));
drop policy if exists "admin contas" on public.client_accounts;
create policy "admin contas" on public.client_accounts for all using (public.is_admin()) with check (public.is_admin());

-- Campos que o cliente pode mexer, com limite de tamanho
create or replace function public.client_accounts_clean() returns trigger language plpgsql as $$
begin
  new.name := left(btrim(coalesce(new.name, '')), 80);
  new.phone := left(regexp_replace(coalesce(new.phone, ''), '\D', '', 'g'), 11);
  new.prefs := left(coalesce(new.prefs, ''), 500);
  new.updated_at := now();
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  return new;
end $$;
drop trigger if exists client_accounts_clean on public.client_accounts;
create trigger client_accounts_clean before insert or update on public.client_accounts
  for each row execute function public.client_accounts_clean();

-- ---------- Tudo o que o cliente vê na área dele ----------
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
               b.pix_qr, b.pix_qr_base64, b.card_brand, b.card_last4, b.installments
        from public.bookings b left join public.barbers br on br.id = b.barber_id
        where lower(b.email) = v_email
        order by b.starts_at desc limit 80) x), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(o order by o.created_at desc) from (
        select id, code, items, total, pickup, status, created_at
        from public.orders where user_id = v_uid
        order by created_at desc limit 40) o), '[]'::jsonb)
  );
end $$;
revoke execute on function public.my_area() from public, anon;
grant execute on function public.my_area() to authenticated;
