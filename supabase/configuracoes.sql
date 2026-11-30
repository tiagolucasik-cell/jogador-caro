-- Barbearia Jogador Caro · Configurações ajustáveis pelo painel
-- Rode POR ÚLTIMO, depois de todos os outros arquivos (inclusive clube.sql).
-- Pode rodar de novo sem problema. Se rodar de novo o schema.sql ou o gestao.sql, rode este de novo depois.
--
-- Painel → Configurações → "Para o cliente":
--   * pausa de almoço por dia da semana (some da agenda online, do robô do WhatsApp e da reserva)
--   * antecedência mínima e até quantos dias à frente o cliente pode agendar
--   * prazo de cancelamento online
--   * parcelamento no cartão (máximo de parcelas e valor mínimo)
--   * carência do clube (coluna criada no clube.sql)
-- Painel → Configurações → "Barbearia e administrador": Instagram da barbearia.
-- Painel → Portfólio → "Vídeo do site": vídeo da seção "Conheça a barbearia" (link do YouTube ou arquivo
--   enviado para a pasta "galeria" do Storage, em videos/).

alter table public.settings add column if not exists instagram text not null default '';
alter table public.settings add column if not exists breaks jsonb not null default '{}';      -- {"1":["12:00","13:00"], ...}
alter table public.settings add column if not exists min_advance_min int not null default 10 check (min_advance_min between 0 and 10080);
alter table public.settings add column if not exists max_days_ahead int not null default 60 check (max_days_ahead between 1 and 365);
alter table public.settings add column if not exists cancel_hours int not null default 2 check (cancel_hours between 0 and 168);
alter table public.settings add column if not exists max_installments int not null default 3 check (max_installments between 1 and 12);
alter table public.settings add column if not exists installment_min numeric(10,2) not null default 100 check (installment_min >= 0);
alter table public.settings add column if not exists video_url text not null default '';
alter table public.settings add column if not exists video_title text not null default '';
alter table public.settings add column if not exists video_text text not null default '';
alter table public.settings add column if not exists club_grace_days int not null default 5 check (club_grace_days between 0 and 30);

-- Horários ocupados: agendamentos + bloqueios (gestao.sql) + pausa de almoço do dia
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
    and k.ends_at   >  p_date::timestamp
  union all
  select br.id,
         p_date + (s.breaks -> extract(dow from p_date)::int::text ->> 0)::time,
         p_date + (s.breaks -> extract(dow from p_date)::int::text ->> 1)::time
  from public.settings s cross join public.barbers br
  where s.id = 1 and br.active
    and jsonb_typeof(s.breaks -> extract(dow from p_date)::int::text) = 'array';
$$;
grant execute on function public.busy_slots(date) to anon, authenticated;

-- Cancelamento pelo cliente: prazo definido no painel
create or replace function public.cancel_booking(p_id uuid, p_phone text, p_email text)
returns text language plpgsql security definer set search_path = public as $$
declare b public.bookings; v_h int;
begin
  select * into b from public.bookings
   where id = p_id
     and phone = regexp_replace(coalesce(p_phone,''), '\D', '', 'g')
     and lower(email) = lower(trim(coalesce(p_email,'')));
  if not found then return 'nao_encontrado'; end if;
  if b.status <> 'confirmado' then return 'nao_cancelavel'; end if;
  select coalesce(cancel_hours, 2) into v_h from public.settings where id = 1;
  if b.starts_at < (now() at time zone 'America/Sao_Paulo') + make_interval(hours => coalesce(v_h, 2)) then return 'prazo'; end if;
  update public.bookings set status = 'cancelado',
         pay_status = case when pay_status = 'aguardando' then 'expirado' else pay_status end
   where id = p_id;
  return 'ok';
end; $$;
grant execute on function public.cancel_booking(uuid, text, text) to anon, authenticated;
