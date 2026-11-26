-- =====================================================================
--  Barbearia Jogador Caro · Assistente do site (chat)
--  Rode DEPOIS do recursos.sql (usa a tabela bot_settings).
--
--  O assistente funciona sem nada disto: responde preços, horários livres,
--  endereço, clube, loja etc. direto no navegador. Este arquivo só liga a
--  IA opcional para perguntas fora do roteiro, com um limite diário para
--  ninguém gastar seus créditos da Anthropic.
-- =====================================================================

alter table public.bot_settings add column if not exists site_ai boolean not null default false;
alter table public.bot_settings add column if not exists site_ai_daily int not null default 200
  check (site_ai_daily between 0 and 5000);

-- Contador de perguntas respondidas pela IA por dia (só a função do servidor mexe aqui)
create table if not exists public.site_chat_usage (
  day date primary key,
  n int not null default 0
);
alter table public.site_chat_usage enable row level security;
drop policy if exists "admin uso chat" on public.site_chat_usage;
create policy "admin uso chat" on public.site_chat_usage for select using (public.is_admin());

-- Soma 1 ao dia de hoje (horário de São Paulo) e diz se ainda está dentro do limite.
create or replace function public.site_chat_tick(p_limit int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v int;
begin
  insert into public.site_chat_usage (day, n) values ((now() at time zone 'America/Sao_Paulo')::date, 1)
  on conflict (day) do update set n = site_chat_usage.n + 1
  returning n into v;
  return v <= p_limit;
end $$;
revoke all on function public.site_chat_tick(int) from public, anon, authenticated;
