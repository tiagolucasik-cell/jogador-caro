# Barbearia Jogador Caro · Como colocar no ar

Este guia leva o sistema do modo demonstração até o site real, recebendo agendamentos, pagamentos e mandando avisos automáticos.

## O que tem na pasta

| Pasta / arquivo | O que é |
| --- | --- |
| `site/index.html` | O site do cliente |
| `site/admin.html` | O painel da equipe, num endereço separado do site |
| `site/app.js` e `site/app.css` | A lógica e o visual compartilhados pelas duas páginas |
| `site/config.js` | As chaves públicas do Supabase e do Mercado Pago (passo 3) |
| `site/chat.js` | O assistente (chat) do site e a ajuda do painel |
| `site/demo-backend.js` | Simulador usado só no modo demonstração (`?demo`) |
| `supabase/schema.sql` | Banco principal: serviços, equipe, agendamentos |
| `supabase/gestao.sql` | Caixa, clientes, estoque, despesas, comissões e bloqueios |
| `supabase/melhorias.sql` | Contatos para os avisos e vitrine de produtos no site |
| `supabase/recursos.sql` | Encaixes, retornos, portfólio de fotos, fila por QR Code, contas a pagar, parcelas e atendimento por WhatsApp |
| `supabase/atendimento.sql` | Tela de Atendimento: marca chegada, início do atendimento e falta de cada cliente |
| `supabase/clientes.sql` | Área do cliente: conta com e-mail e código, horários, histórico, pedidos e preferências |
| `supabase/seguranca.sql` | Login do administrador: exige o código do aplicativo quando a verificação em duas etapas está ativada |
| `supabase/loja.sql` | Loja do site: géis, pomadas e demais produtos com sacola, pedido para retirar e reserva de estoque |
| `supabase/clube.sql` | Clube de assinaturas: planos mensais, assinantes, uso do plano, inadimplência e renovação automática |
| `supabase/chat-site.sql` | Assistente do site: liga a IA opcional do chat e o limite de perguntas por dia |
| `supabase/functions/` | Funções do servidor: reserva, pagamento, estorno, avisos, lembretes, atendimento por WhatsApp e chamada da fila |

## Ver funcionando sem configurar nada

Abra um terminal na pasta do projeto e rode:

```bash
python3 -m http.server 8765
```

Depois abra `http://localhost:8765/site/index.html?demo` no navegador.

- Tudo roda no navegador, com dados de exemplo.
- O painel fica em outro endereço: `http://localhost:8765/site/admin.html?demo`. O site do cliente não mostra mais o acesso da equipe.
- Login da demonstração: e-mail `admin@jogadorcaro.com.br` e senha `jogador123`. A própria tela de login mostra esses dados e tem um botão **Preencher**.
- Para apagar o que você testou e voltar aos dados de exemplo, abra o endereço com `?demo&zerar` (ex.: `site/index.html?demo&zerar`).
- A tela da fila que o cliente vê ao escanear o QR Code da entrada fica em `http://localhost:8765/site/index.html?demo&fila`.
- No painel, em **WhatsApp**, há um simulador de conversa: escreva como se fosse um cliente e veja o robô responder e agendar.

---

## 1. Criar o projeto no Supabase (grátis)

1. Crie uma conta em https://supabase.com e clique em **New project**.
2. Escolha a região **South America (São Paulo)**.

## 2. Criar o banco de dados

No Supabase, abra **SQL Editor** e rode os arquivos **nesta ordem**. Para cada um: cole o arquivo inteiro e clique em **Run**.

1. `supabase/schema.sql`
2. `supabase/gestao.sql`
3. `supabase/melhorias.sql`
4. `supabase/recursos.sql`
5. `supabase/loja.sql`
6. `supabase/atendimento.sql`
7. `supabase/clientes.sql`
8. `supabase/seguranca.sql`
9. `supabase/clube.sql`
10. `supabase/chat-site.sql`
11. `supabase/configuracoes.sql` (sempre por último; se rodar de novo o `schema.sql` ou o `gestao.sql`, rode este de novo depois)

Todos podem ser rodados de novo sem perder dados. O `recursos.sql` também cria a pasta de fotos **galeria** no Storage e coloca 12 fotos de exemplo no portfólio. Troque essas fotos pelas reais (passo 7). O `loja.sql` cadastra os produtos de cabelo de exemplo (géis, pomadas, cera, pó, spray, óleo e balm) só se ainda não existirem com o mesmo nome; confira preços e quantidades em **Estoque**. O `clube.sql` cria 3 planos de exemplo (Clube Corte, Clube Corte + Barba e Clube Jogador Caro) só se ainda não houver nenhum plano; confira valores e serviços em **Painel → Clube → Planos**.

### Criar o login do administrador

1. Vá em **Authentication → Users → Add user** e crie seu e-mail e senha.
2. No **SQL Editor**, rode o comando abaixo, trocando pelo seu e-mail:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'seu-email@exemplo.com';
   ```
3. Em **Authentication → Sign In / Providers**, deixe **Allow new users to sign up** **ligado** e o provedor **Email** ativo. É assim que os clientes criam conta na **Área do cliente**.
   - Isso é seguro: conta de cliente só enxerga os próprios horários e pedidos. Tudo do painel exige estar na tabela `admins`, onde só entra quem você cadastrou no item 2 acima.
   - Em **Authentication → Emails → Magic Link**, troque o texto do e-mail por algo assim, para o cliente receber o **código de 6 números**:
     `<h2>Seu código de acesso</h2><p>Use o código <b>{{ .Token }}</b> para entrar na sua conta da Barbearia Jogador Caro. Ele vale por 1 hora.</p>`
   - O e-mail padrão do Supabase só envia poucos e-mails por hora. Para uso real, em **Authentication → Emails → SMTP Settings**, ligue um SMTP próprio. Pode ser o mesmo Resend dos avisos: host `smtp.resend.com`, porta `465`, usuário `resend` e, como senha, a sua chave do Resend.
4. **Senhas fortes também no servidor:** em **Authentication → Sign In / Providers → Email**, ponha **Minimum password length** em `10` e, em **Password requirements**, escolha letras maiúsculas, minúsculas e números. Ligue também **Secure password change**. O painel já exige isso na tela; aqui o Supabase passa a recusar senha fraca por qualquer caminho.
5. **Verificação em duas etapas:** em **Authentication → Multi-Factor**, confira se **TOTP (App Authenticator)** está habilitado (vem ligado por padrão). Depois, no painel da barbearia, vá em **Segurança → Ativar verificação em duas etapas** e escaneie o QR Code com o Google Authenticator ou o Microsoft Authenticator.
   - Com isso ativado, quem tiver só a senha não vê nada: o banco (`seguranca.sql`) e as funções do servidor também exigem o código.
   - **Guarde a chave de texto** que aparece embaixo do QR Code. Se perder o celular, ela recria o código em outro aparelho. Sem ela, um administrador precisa remover o fator em **Authentication → Users → (seu usuário) → MFA factors** no Supabase.
6. Em **Authentication → Rate Limits**, deixe o limite de tentativas de login baixo (o padrão já protege contra quem tenta adivinhar senhas).
7. Em **Authentication → URL Configuration**, coloque o endereço do seu site em **Site URL** e também em **Redirect URLs**. Exemplo: `https://jogadorcaro.com.br/`. Sem isso, o link de **Esqueci minha senha** não volta para o site.

**Como o login funciona:**
- A tela de login fica em `seu-site/admin.html`. Salve esse endereço nos favoritos: o site do cliente não tem mais link para o painel. Links antigos `seu-site/#admin` levam para o endereço novo.
- O login da equipe e o do cliente são separados. O e-mail do administrador não entra pelo botão **Entrar** do site.
- Tem botão para mostrar a senha, opção de lembrar o e-mail e **Esqueci minha senha**, que envia por e-mail um link para criar uma senha nova.
- Depois de 5 tentativas erradas seguidas, a tela espera 30 segundos.
- Para trocar a senha estando logado: **Configurações → Sua conta**.

## 3. Preencher o `site/config.js`

- **No Supabase:** em **Project Settings → API**, copie a **Project URL** e a chave **anon / publishable**.
- **No Mercado Pago:** em **Suas integrações → Credenciais de produção**, copie a **Public Key**.

Cole essas três chaves no `site/config.js`. Elas são públicas e podem ficar no site.
Preencha também `SITE_URL` com o endereço final do site (ex.: `https://jogadorcaro.com.br/`). É ele que vai dentro dos QR Codes.
**Nunca** coloque nesse arquivo o Access Token do Mercado Pago nem a chave `service_role` do Supabase.

## 4. Publicar as funções do servidor

É preciso ter o Node instalado. No terminal, dentro da pasta do projeto:

```bash
npx supabase login
npx supabase link --project-ref SEU-PROJETO
npx supabase functions deploy create-booking  --no-verify-jwt
npx supabase functions deploy mp-webhook      --no-verify-jwt
npx supabase functions deploy mp-refund
npx supabase functions deploy send-reminders  --no-verify-jwt
npx supabase functions deploy whatsapp-bot    --no-verify-jwt
npx supabase functions deploy queue-call
npx supabase functions deploy club-billing
npx supabase functions deploy site-chat
```

`SEU-PROJETO` é o código que aparece na URL do projeto: `https://SEU-PROJETO.supabase.co`.

## 5. Segredos (senhas que ficam só no servidor)

No Supabase, vá em **Edge Functions → Secrets** e cadastre:

| Segredo | Para quê | Onde conseguir |
| --- | --- | --- |
| `MP_ACCESS_TOKEN` | Cobrar Pix e cartão | Mercado Pago → Credenciais de produção → Access Token |
| `CRON_SECRET` | Proteger os lembretes | Invente uma senha longa (30+ caracteres) |
| `RESEND_API_KEY` | Enviar e-mails | https://resend.com → API Keys |
| `EMAIL_FROM` | Remetente dos e-mails | Ex.: `Jogador Caro <agenda@seudominio.com.br>` |
| `WHATSAPP_PROVIDER` | Qual WhatsApp usar | `zapi` ou `meta` |
| `WA_WEBHOOK_SECRET` | Proteger o atendimento automático | Invente outra senha longa (30+ caracteres) |
| `WA_VERIFY_TOKEN` | Só para a Meta: confirmar o webhook | Invente uma palavra-chave e use a mesma no painel da Meta |
| `ANTHROPIC_API_KEY` | Opcional: IA para entender mensagens livres | https://console.anthropic.com → API Keys |

**Se escolher Z-API** (mais fácil; mensagens saem do número da barbearia):

| Segredo | Onde conseguir |
| --- | --- |
| `ZAPI_INSTANCE_ID` | Painel da Z-API → sua instância |
| `ZAPI_TOKEN` | Painel da Z-API → sua instância |
| `ZAPI_CLIENT_TOKEN` | Painel da Z-API → Segurança → Token de segurança da conta |

Antes de usar, conecte o WhatsApp da barbearia lendo o QR Code no painel da Z-API.

**Se escolher a API oficial da Meta:**

| Segredo | Onde conseguir |
| --- | --- |
| `META_WA_TOKEN` | Token permanente do usuário do sistema (Meta Business) |
| `META_WA_PHONE_ID` | ID do número no WhatsApp Manager |
| `META_TEMPLATE_BARBEIRO` | Nome do modelo aprovado. Variáveis: {{1}} cliente, {{2}} serviço, {{3}} data e hora, {{4}} celular do cliente |
| `META_TEMPLATE_CLIENTE` | Nome do modelo aprovado. Variáveis: {{1}} primeiro nome, {{2}} serviço, {{3}} barbeiro, {{4}} data e hora |
| `META_TEMPLATE_LEMBRETE` | Nome do modelo aprovado. Mesmas variáveis do modelo do cliente |

Os modelos são cadastrados no WhatsApp Manager, em português (`pt_BR`). A Meta precisa aprová-los antes do primeiro envio.
Se for usar o atendimento automático com a Meta, termine o texto do modelo de lembrete com: *Responda 1 para confirmar ou 2 se não puder comparecer.*

O que não for configurado é simplesmente pulado: sem os segredos do WhatsApp, por exemplo, só o e-mail é enviado. O agendamento nunca falha por causa de um aviso.

### Configurar o Mercado Pago

Em **Suas integrações → Webhooks**, cadastre o endereço abaixo e marque o evento **Pagamentos** (`payment`) e os dois eventos de assinaturas, `subscription_preapproval` e `subscription_authorized_payment`, que são as mensalidades do clube no cartão. O nome que aparece no painel do Mercado Pago pode variar, por exemplo "Planos e assinaturas":

```
https://SEU-PROJETO.supabase.co/functions/v1/mp-webhook
```

Sem os dois eventos de assinatura, a mensalidade é cobrada no cartão do cliente, mas o sistema não fica sabendo e a assinatura aparece como atrasada. Nesse caso, registre o pagamento em **Painel → Clube → Receber**.

### Clube de assinaturas

- **Planos:** em **Painel → Clube → Planos**, defina a mensalidade, os serviços incluídos, quantos atendimentos por mês (vazio = ilimitado), o desconto nos produtos e outros benefícios (um por linha).
- **Como o cliente assina:** pela seção **Clube** do site ou pela aba **Clube** da Área do cliente (precisa estar logado e com nome e celular preenchidos). Depois ele escolhe pagar no **cartão, com cobrança automática todo mês** (Mercado Pago), ou **na barbearia**.
- **Mensalidade na barbearia:** em **Painel → Clube**, clique em **Receber**. Também aparece no **Caixa** quando o celular da comanda é de um assinante em atraso. O valor entra no Caixa e no Financeiro como "Clube de assinaturas".
- **Uso do plano:** o assinante em dia agenda pelo site escolhendo **Usar meu plano**, sem pagar. No **Caixa**, o serviço incluído aparece com o botão **Pelo plano** (sai por R$ 0 e conta 1 uso no mês). Nos produtos, o desconto do plano entra sozinho.
- **Situação:** *Ativa* (em dia); *Pagamento atrasado* (venceu há até 5 dias e os benefícios continuam); *Suspensa por atraso* (mais de 5 dias, sem benefícios); *Cancelada · vale até o fim do mês* (o cliente cancelou, mas usa até a data já paga); *Aguardando pagamento* (assinou e ainda não pagou).
- O cliente cancela sozinho na Área do cliente, e o cartão deixa de ser cobrado. No painel, **Detalhes → Cancelar renovação** ou **Encerrar assinatura**.
- O endereço de retorno do Mercado Pago usa o `SITE_URL` do `site/config.js`, que precisa começar com **https://**.

### Ligar o atendimento automático no WhatsApp

O robô responde os clientes, mostra valores, sugere horários livres, agenda, cancela e pede confirmação de presença. Ele recebe as mensagens por um endereço (webhook) que você cadastra no provedor:

```
https://SEU-PROJETO.supabase.co/functions/v1/whatsapp-bot?key=SEU-WA_WEBHOOK_SECRET
```

- **Z-API:** painel da instância → **Webhooks** → campo **Ao receber**. Cole o endereço acima.
- **Meta:** WhatsApp Manager → **Configuração → Webhook**. Use o endereço acima como **URL de retorno**, o `WA_VERIFY_TOKEN` como **Token de verificação** e assine o campo **messages**.

Depois, no painel da barbearia, abra **WhatsApp**, ligue **Atendimento automático** e clique em **Salvar**. Use o simulador da mesma tela para testar antes de divulgar o número.

**Com ou sem IA:** sem IA, o robô funciona com menu numerado e palavras-chave e entende datas como "amanhã", "sábado", "20/11" e "16h30". Com a chave `ANTHROPIC_API_KEY` e a opção **Usar IA** ligada, ele entende frases livres como "tem vaga sábado de manhã pra degradê?". A IA só interpreta a mensagem: quem confere a agenda e grava o horário é sempre o sistema.

### Vídeo do site

Em **Painel → Portfólio → Vídeo do site**, cole um link do YouTube ou envie um arquivo de vídeo (MP4, WebM ou MOV, até 50 MB) e clique em **Salvar vídeo**. O site passa a mostrar a seção **Conheça a barbearia**, depois de "Como funciona". Para esconder a seção, use **Tirar do site**. Se o quadro pedir, rode de novo o `supabase/configuracoes.sql` (ele cria os campos do vídeo).

O limite de 50 MB é o padrão do plano grátis do Supabase. Vídeos curtos, de até 1 minuto, carregam mais rápido no celular. Para vídeos longos, prefira o YouTube.

### Assistente do site (chat)

No canto de baixo do site aparece o botão **Dúvidas?**. O assistente:

- mostra preços, horários livres de verdade (entende "sábado de manhã", "amanhã às 10h", "com o Alex"), endereço, funcionamento, pagamento, clube, loja, fila e como entrar na conta;
- agenda em poucos toques: o cliente escolhe um horário no chat e o agendamento abre já preenchido, na etapa "Seus dados";
- leva para o WhatsApp da barbearia quando o cliente quer falar com uma pessoa.

Ele funciona **sem IA e sem custo**, usando os mesmos dados do site. Para responder também as perguntas fora do roteiro, rode o `supabase/chat-site.sql`, publique a função `site-chat` e, em **Painel → WhatsApp**, ligue **Usar IA no chat do site** (usa a mesma `ANTHROPIC_API_KEY`). Escolha ali o **limite de perguntas por dia** para controlar o gasto. A IA só conversa: não agenda, não cancela e não vê dados de clientes.

No painel, o botão **Ajuda** responde como fazer cada coisa ("como lanço uma despesa?", "dar folga para um barbeiro") e abre a aba certa. "Resumo de hoje" mostra os agendamentos do dia, o próximo cliente, a fila, o estoque baixo, os pedidos novos e os assinantes atrasados.

**Sem marcações vazias:**
- O lembrete pede confirmação (1 · Confirmo, 2 · Não poderei ir). Quem responde 2 libera a cadeira na hora.
- Se o cliente não pagou e não confirmou até X horas antes (você escolhe em **WhatsApp**), o barbeiro e o dono recebem um alerta para ligar ou liberar o horário.
- Cada número pode ter no máximo 2 horários futuros marcados pelo WhatsApp.
- Se o cliente pedir para falar com a equipe (opção 6), o robô avisa o responsável e fica em silêncio por 2 horas naquela conversa.

## 6. Ligar os lembretes automáticos

1. No Supabase, em **Database → Extensions**, ative **pg_cron** e **pg_net**.
2. No **SQL Editor**, rode o comando abaixo, trocando `SEU-PROJETO` e `SUA-SENHA`. `SUA-SENHA` é o mesmo valor do `CRON_SECRET`.

```sql
select cron.schedule('lembretes-jogador-caro', '0 11-23 * * *', $$
  select net.http_post(
    url := 'https://SEU-PROJETO.supabase.co/functions/v1/send-reminders',
    headers := '{"Content-Type":"application/json","x-cron-secret":"SUA-SENHA"}'::jsonb,
    body := '{}'::jsonb);
$$);
```

**Como os lembretes funcionam:**
- O comando roda de hora em hora, das 8h às 20h no horário de Brasília.
- Cada cliente recebe **um** lembrete quando faltam menos de 24 horas para o horário.
- Quem marcou há menos de 2 horas não recebe, porque acabou de agendar.
- Ninguém recebe mensagem de madrugada.
- Com o atendimento automático ligado, o lembrete de quem vai pagar na barbearia pede confirmação de presença, e o mesmo agendador manda o alerta de "cliente não confirmou".

## 7. Cadastrar os contatos no painel

Entre no painel (`seu-site/admin.html`) e confira:

- **Atendimento** (primeira tela depois do login): a recepção do dia.
  - No alto fica o cliente que está na cadeira ou o próximo. O cartão mostra serviço, valor, se já pagou, quantas visitas ele tem e as **preferências da ficha** (ex.: "degradê na 1, topo 4 cm").
  - Abaixo vem a lista do dia. Cada cliente passa por **Chegou → Iniciar atendimento → Concluir e cobrar**: se ele pagou online, o botão só conclui; se não, leva para o Caixa.
  - O cliente que passa 10 minutos do horário aparece como **atrasado**, com o botão **Faltou**.
  - Na lateral ficam **Buscar cliente** (por nome ou celular, abre a ficha), a **fila de espera** do QR Code e as **retiradas da loja**.
  - Os botões **Encaixe** e **Novo agendamento** ficam no topo. A tela se atualiza sozinha a cada minuto e na hora em que chega agendamento, cliente na fila ou pedido.

- **Equipe → Editar:** WhatsApp, e-mail e comissão do Alex. É para esse WhatsApp e e-mail que chega cada agendamento pago.
  - O sistema vem com um barbeiro só, o Alex, com comissão de 0% (troque se ele for funcionário).
  - Se contratar outro barbeiro, cadastre-o aqui. O site passa sozinho a mostrar a seção "Equipe" e a pergunta "Com quem?" no agendamento.
- **Configurações:**
  - WhatsApp da barbearia, endereço e horário de funcionamento;
  - "E-mail do dono", se quiser receber cópia de todos os agendamentos.
- **Serviços:** nomes, **valores dos cortes** e durações. Os valores que vêm instalados são **exemplos**: troque pelos seus.
- **Estoque:** produtos, preço de venda, custo e quantidade. Em **Editar** dá para escrever a descrição, enviar uma foto (sem foto, o site desenha uma embalagem com a marca), marcar como "Mais vendido" e escolher se o produto é vendido na loja do site (chave **Loja do site**; bebidas do bar vêm desligadas).
- **Pedidos da loja:** cada pedido feito no site chega aqui na hora, com aviso sonoro. O cliente paga na retirada:
  - **Separado** avisa que já está pronto no balcão;
  - **Cobrar no caixa** leva os itens para a comanda; ao fechar a venda, o pedido vira **entregue** e o estoque é baixado;
  - **Cancelar** devolve as unidades para a loja. Enquanto o pedido está em aberto, as unidades ficam reservadas e somem do site.
- **Portfólio:** envie as fotos reais dos cortes (pode arrastar várias de uma vez) e exclua as 12 fotos de exemplo. Em cada foto dá para escrever a legenda e ligar a um serviço: no site, o cliente toca na foto e agenda aquele serviço.
- **Link e QR Code:** copie o link de agendamento para o Instagram e o Google e imprima os dois cartazes:
  - **Agende seu horário**, para balcão, espelho e cartão de visita;
  - **Chegou sem horário?**, para a porta. Quem escaneia entra na fila pelo celular e aparece na coluna **Fila de espera**, ao lado da agenda, com aviso sonoro. Em **Chamar**, o cliente recebe "É a sua vez" na tela e no WhatsApp; em **Atender**, ele vira um encaixe na agenda.
- **Financeiro:** lance as despesas fixas (aluguel, internet) como **mensal recorrente** e as compras grandes como **parcelada**. As futuras aparecem em **Contas a pagar**. O **Relatório por período** imprime ou exporta para planilha (CSV).

## 8. Publicar o site

A pasta `site/` é estática. Publique-a em qualquer hospedagem gratuita:

- **Netlify:** arraste a pasta em https://app.netlify.com/drop.
- **Cloudflare Pages** ou **Vercel:** também funcionam.

Depois, aponte o seu domínio (por exemplo `jogadorcaro.com.br`) para o site publicado.

---

## Quando cada aviso é enviado

| Momento | Quem recebe | Como |
| --- | --- | --- |
| Pagamento aprovado (Pix caiu ou cartão aprovado) | Barbeiro escolhido | WhatsApp e e-mail |
| Pagamento aprovado | Cliente | WhatsApp e e-mail de confirmação |
| Pagamento aprovado | Dono (se tiver e-mail cadastrado) | E-mail com cópia |
| Até 24h antes do horário | Cliente | Lembrete por WhatsApp e e-mail (com pedido de confirmação, se o robô estiver ligado) |
| Agendamento ou cancelamento pelo WhatsApp | Barbeiro e dono | WhatsApp e e-mail |
| Cliente pediu atendente no WhatsApp | Barbeiro e dono | WhatsApp e e-mail |
| Cliente não confirmou presença até X horas antes | Barbeiro do horário e dono | WhatsApp e e-mail |
| Cliente da fila foi chamado | Cliente | Tela do celular e WhatsApp |
| Cliente entrou na fila | Equipe | Aviso sonoro e contador no painel |

**Detalhes:**
- Um Pix gerado e não pago **não** dispara aviso. Depois de 30 minutos ele é cancelado sozinho.
- Cada aviso sai **uma vez só**, mesmo que o Mercado Pago mande a confirmação repetida.
- Agendamentos feitos pelo próprio painel (**Novo agendamento**, **Encaixe** ou **Retorno**) não disparam aviso.

**Se um aviso não chegar:** no Supabase, abra **Edge Functions → mp-webhook** (ou **send-reminders**, **whatsapp-bot**) **→ Logs**. As linhas que começam com `[aviso]` mostram o que foi enviado, pulado ou deu erro, e o motivo.
