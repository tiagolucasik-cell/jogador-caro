-- Barbearia Jogador Caro · Segurança do login do administrador
-- Rode DEPOIS de schema.sql. Pode rodar de novo sem problema.
--
-- Verificação em duas etapas (código do aplicativo autenticador, ex.: Google Authenticator):
-- se o administrador ativou no painel (Configurações → Segurança), o banco só libera os dados
-- quando ele entrou com o código. Quem tem só a senha não vê nada, nem pelas funções do servidor.
-- Administradores que ainda não ativaram continuam entrando só com a senha.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
     and (
       coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
       or not exists (
         select 1 from auth.mfa_factors f
         where f.user_id = auth.uid() and f.status = 'verified'
       )
     );
$$;
grant execute on function public.is_admin() to anon, authenticated;
