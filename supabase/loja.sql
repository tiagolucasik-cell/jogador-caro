-- Barbearia Jogador Caro · Loja online (gel, pomada, cera e demais produtos)
-- Rode DEPOIS de schema.sql, gestao.sql, melhorias.sql e recursos.sql.
-- Pode rodar de novo sem problema: só cria o que ainda não existe.
--
-- O cliente monta a sacola no site e faz o pedido para RETIRAR na barbearia.
-- O pagamento é feito na retirada (Pix, cartão ou dinheiro) pelo Caixa do painel,
-- que já baixa o estoque e entra no financeiro. Enquanto o pedido está aberto,
-- as unidades ficam reservadas e somem da vitrine.

-- ---------- Produtos: foto, descrição, destaque e tipo de embalagem ----------
alter table public.products add column if not exists description text not null default '';
alter table public.products add column if not exists image_url text not null default '';
alter table public.products add column if not exists featured boolean not null default false;
-- Desenho usado quando não há foto: pote, bisnaga, frasco, spray, oleo, lata
alter table public.products add column if not exists pack text not null default 'pote';
-- Aparece na loja do site? (bebidas do bar, por exemplo, ficam só no caixa)
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'products' and column_name = 'online') then
    alter table public.products add column online boolean not null default true;
    update public.products set online = false where category ilike 'bar';  -- só na primeira vez
  end if;
end $$;

-- ---------- Pedidos da loja ----------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  client_name text not null,
  phone text not null,
  items jsonb not null,                 -- [{product_id, name, qty, price}]
  total numeric(10,2) not null,
  pickup text not null default 'balcao' check (pickup in ('balcao','horario')),
  notes text not null default '',
  status text not null default 'novo' check (status in ('novo','separado','entregue','cancelado')),
  user_id uuid references auth.users(id) on delete set null,   -- cliente logado (Área do cliente)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status, created_at desc);
create index if not exists orders_phone_idx on public.orders (phone);

alter table public.orders enable row level security;
drop policy if exists "admin pedidos" on public.orders;
create policy "admin pedidos" on public.orders for all using (public.is_admin()) with check (public.is_admin());

-- Unidades reservadas por pedidos abertos
create or replace function public.reserved_qty(p_product uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum((i->>'qty')::int), 0)::int
  from public.orders o, jsonb_array_elements(o.items) i
  where o.status in ('novo','separado') and (i->>'product_id')::uuid = p_product;
$$;
revoke execute on function public.reserved_qty(uuid) from anon, authenticated;

-- ---------- Vitrine (substitui a versão do melhorias.sql) ----------
-- Continua sem mostrar custo nem estoque exato: só "disponível" limitado a 10.
drop function if exists public.public_products();
create function public.public_products()
returns table (id uuid, name text, category text, price numeric, last_units boolean,
               description text, image_url text, featured boolean, pack text, available int)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.category, p.price,
         (p.stock - public.reserved_qty(p.id) <= p.min_stock),
         p.description, p.image_url, p.featured, p.pack,
         least(10, p.stock - public.reserved_qty(p.id))::int
  from public.products p
  where p.active and p.online and p.stock - public.reserved_qty(p.id) > 0
  order by p.featured desc, p.category, p.name;
$$;
grant execute on function public.public_products() to anon, authenticated;

-- ---------- Fazer pedido (chamado pelo site, sem login) ----------
-- Preço e estoque são conferidos aqui no banco; o valor enviado pelo navegador é ignorado.
create or replace function public.place_order(p_name text, p_phone text, p_items jsonb, p_pickup text default 'balcao', p_notes text default '')
returns table (id uuid, code text, total numeric, items jsonb)
language plpgsql security definer set search_path = public as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_name text := btrim(coalesce(p_name, ''));
  it jsonb; v_prod public.products; v_qty int; v_free int;
  v_items jsonb := '[]'::jsonb; v_total numeric := 0; v_code text; v_id uuid;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if length(v_name) < 3 then raise exception 'Informe seu nome completo.'; end if;
  if length(v_phone) not between 10 and 11 then raise exception 'Informe um celular com DDD.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'A sacola está vazia.'; end if;
  if jsonb_array_length(p_items) > 20 then raise exception 'Pedido grande demais. Fale com a barbearia pelo WhatsApp.'; end if;
  if (select count(*) from public.orders o where o.phone = v_phone and o.status in ('novo','separado')) >= 3 then
    raise exception 'Você já tem pedidos aguardando retirada. Retire-os ou fale com a barbearia.';
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((it->>'qty')::int, 0);
    if v_qty < 1 or v_qty > 10 then raise exception 'Quantidade inválida.'; end if;
    select * into v_prod from public.products p where p.id = (it->>'product_id')::uuid and p.active and p.online for update;
    if not found then raise exception 'Um dos produtos não está mais disponível. Atualize a página.'; end if;
    v_free := v_prod.stock - public.reserved_qty(v_prod.id);
    if v_qty > v_free then
      raise exception '%', case when v_free > 0 then format('Só temos %s unidade(s) de %s.', v_free, v_prod.name) else format('%s acabou de esgotar.', v_prod.name) end;
    end if;
    v_items := v_items || jsonb_build_object('product_id', v_prod.id, 'name', v_prod.name, 'qty', v_qty, 'price', v_prod.price);
    v_total := v_total + v_qty * v_prod.price;
  end loop;

  loop
    v_code := 'P';
    for i in 1..5 loop v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1); end loop;
    exit when not exists (select 1 from public.orders o where o.code = v_code);
  end loop;

  insert into public.orders (code, client_name, phone, items, total, pickup, notes, user_id)
  values (v_code, left(v_name, 80), v_phone, v_items, v_total,
          case when p_pickup = 'horario' then 'horario' else 'balcao' end, left(coalesce(p_notes, ''), 300), auth.uid())
  returning orders.id into v_id;

  return query select v_id, v_code, v_total, v_items;
end $$;
revoke execute on function public.place_order(text, text, jsonb, text, text) from public;
grant execute on function public.place_order(text, text, jsonb, text, text) to anon, authenticated;

-- Aviso em tempo real no painel quando chega pedido
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- ---------- Produtos de exemplo para cabelo (só os que ainda não existem pelo nome) ----------
insert into public.products (name, category, price, cost, stock, min_stock, description, pack, featured)
select v.* from (values
  ('Gel Fixador Extra Forte', 'Géis', 32.00, 12.00, 18, 4, 'Fixação máxima o dia todo, sem deixar resíduo branco. Ideal para topetes e penteados para trás.', 'pote', true),
  ('Gel Efeito Molhado', 'Géis', 34.00, 13.00, 14, 4, 'Brilho intenso e acabamento molhado com fixação forte. Sai fácil na lavagem.', 'bisnaga', false),
  ('Gel Cola Black', 'Géis', 29.00, 11.00, 10, 3, 'Gel cola de alta fixação para cabelos curtos, cachos definidos e baby hair.', 'pote', false),
  ('Pomada Modeladora Matte', 'Pomadas e ceras', 45.00, 18.00, 12, 4, 'Efeito seco e natural, fixação média. Remodela ao longo do dia.', 'lata', true),
  ('Pomada Brilho Clássica', 'Pomadas e ceras', 42.00, 16.00, 8, 4, 'Base d''água com brilho clássico de barbearia. Penteados alinhados e elegantes.', 'lata', false),
  ('Cera Modeladora Forte', 'Pomadas e ceras', 39.00, 15.00, 9, 3, 'Textura e separação de mechas com fixação forte e acabamento semibrilho.', 'pote', false),
  ('Pó Texturizador', 'Finalizadores', 49.00, 19.00, 7, 2, 'Volume instantâneo na raiz com acabamento invisível. Basta polvilhar e modelar.', 'frasco', false),
  ('Spray Fixador', 'Finalizadores', 38.00, 14.00, 6, 2, 'Finaliza e mantém o penteado no lugar, mesmo com vento e umidade.', 'spray', false),
  ('Óleo para Barba 30ml', 'Barba', 55.00, 22.00, 10, 3, 'Hidrata os fios e a pele, reduz a coceira e deixa a barba macia e perfumada.', 'oleo', true),
  ('Balm Pós-barba', 'Barba', 48.00, 19.00, 6, 3, 'Acalma a pele depois do barbear e ajuda a evitar irritações.', 'bisnaga', false),
  ('Shampoo Antiqueda', 'Cuidados', 60.00, 25.00, 5, 2, 'Limpeza suave com ativos que fortalecem a raiz.', 'frasco', false)
) as v(name, category, price, cost, stock, min_stock, description, pack, featured)
where not exists (select 1 from public.products p where lower(p.name) = lower(v.name));
