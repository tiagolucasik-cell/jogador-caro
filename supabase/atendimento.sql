-- Barbearia Jogador Caro · Tela de Atendimento (recepção do dia)
-- Rode DEPOIS de schema.sql. Pode rodar de novo sem problema.
--
-- Guarda em que ponto está cada cliente do dia, para o painel → Atendimento:
--   chegou na barbearia → em atendimento → concluído  (ou "faltou")
alter table public.bookings add column if not exists arrived_at timestamptz;   -- marcou "Chegou"
alter table public.bookings add column if not exists started_at timestamptz;   -- marcou "Iniciar atendimento"
alter table public.bookings add column if not exists no_show boolean not null default false; -- não compareceu

create index if not exists bookings_day_idx on public.bookings (starts_at) where status <> 'cancelado';
