# Barbearia Jogador Caro · Visão geral dos sistemas

Resumo atualizado em 17/11/2026. Para instalar e colocar no ar, siga o **LEIA-ME.md**.

## Os três sistemas

### 1. `barbearia-jogador-caro` (este projeto, o mais completo)
Sistema com servidor, usando Supabase (banco e funções) e Mercado Pago (pagamentos).

- **Barbeiro**: a barbearia tem um barbeiro só, o **Alex**. Com um único barbeiro, o site mostra a seção "Seu barbeiro" e o agendamento pula a escolha de profissional (4 passos). Se outro barbeiro for cadastrado em **Equipe**, o site volta sozinho a mostrar a seção "Equipe" e o passo de escolher o barbeiro.
- **Visual**: site formal em branco e cinza, com títulos em serifa (Playfair Display), foto do salão no topo e textos sóbrios. O painel também é branco e cinza, com o menu lateral cinza-escuro.
- **Início do site**:
  - Selo ao vivo "Aberto agora · até 18h" ou "Fechado · abre amanhã às 8h", calculado pelo horário de funcionamento.
  - Painel de **agendamento rápido**: o cliente escolhe o serviço e vê os próximos horários livres de verdade. Um toque abre o agendamento já na etapa "Seus dados".
  - Faixa com as vantagens (Pix ou cartão, cancelamento grátis, fila por QR Code, confirmação pelo WhatsApp).
  - Foto com zoom lento e seta "role para conhecer".
- **Animações**: entrada do topo (título, foto e selo), faixa de serviços correndo, seções e cartões que aparecem ao rolar, barra de progresso de leitura, brilho nos botões dourados e produto que "voa" até a sacola. Quem ativou "reduzir movimento" no celular ou no computador vê o site sem animações.
- **Portfólio**: galeria com as fotos dos cortes. O cliente amplia a foto e agenda o mesmo serviço. As fotos são enviadas pelo painel (**Portfólio**). As 12 que vêm instaladas mostram cortes prontos, são de exemplo e devem ser trocadas pelas reais. Tem filtro por serviço.
- **Site do cliente** (`site/index.html`): tabela de preços dos serviços, produtos, "Seu barbeiro", agendamento online e "Meus horários". Para ver os horários, o cliente informa o celular e o e-mail. Ele pode cancelar até 2h antes.
- **Pagamento**: Pix ou cartão pelo Mercado Pago. O Pix pago é reconhecido na hora e há reembolso (`supabase/functions/mp-webhook`, `mp-refund`).
- **Reserva segura**: a função `supabase/functions/create-booking` confere no banco se o horário está livre antes de criar a reserva.
- **Loja do site** (`supabase/loja.sql`): géis, pomadas, ceras, pó, spray e cuidados para barba, com filtro por categoria, sacola e pedido para retirar na barbearia (na hora ou junto com o próximo horário). O pagamento é na retirada, pelo Caixa. As unidades pedidas ficam reservadas; preço e estoque são conferidos no banco. Os pedidos chegam na aba **Pedidos da loja** do painel.
- **Login do administrador**: só pelo endereço do painel, `site/admin.html`. O site do cliente não mostra mais o acesso da equipe, e cada página guarda o próprio login: o administrador não entra pelo **Entrar** do site. Senha forte obrigatória (10+ caracteres, maiúscula, minúscula e número, recusa senhas comuns, com medidor). Bloqueio progressivo após 5 erros, que não zera ao recarregar. Aviso de Caps Lock. **Verificação em duas etapas** opcional (aplicativo autenticador), exigida também pelo banco e pelas funções (`supabase/seguranca.sql`). Na aba **Segurança**: trocar a senha (pede a atual), sair dos outros aparelhos, saída automática por inatividade e data do acesso anterior.
- **Gráficos** (aba no painel): período de 7 dias, 30 dias, 90 dias ou 12 meses, com comparação ao período anterior. Mostra receita, despesas, lucro e margem, atendimentos, ticket médio, faltas e cancelamentos. Os gráficos são: receita × despesas no tempo, atendimentos, mapa dos horários mais movimentados, serviços que mais faturam, formas de pagamento, clientes novos × recorrentes, situação dos agendamentos, produtos mais vendidos, despesas por categoria e atendimentos por barbeiro (quando houver mais de um). Todos têm detalhe ao passar o mouse e tabela com os dados. Tem mostrar senha, lembrar e-mail, **Esqueci minha senha** e espera de 30 segundos após 5 tentativas erradas.
- **Perfis (administrador × cliente)**: o site confere se o e-mail está na tabela `admins`. O administrador que entra pelo botão **Entrar** vai direto ao painel de gestão (Atendimento). Com ele conectado, o menu mostra **Painel** no lugar de Entrar/Equipe, e a "Minha conta" dele mostra o atalho "Abrir painel de gestão". Sair do painel desconecta também a conta no site.
- **Área do cliente** (`supabase/clientes.sql`, botão **Entrar** no menu): o cliente entra com o e-mail e um código de 6 números, sem senha.
  - Ele vê os próximos horários (pagar Pix pendente, adicionar à agenda do celular, cancelar até 2h antes), o histórico com **Repetir este corte**, os pedidos da loja e os seus dados.
  - Em **Como você gosta do seu corte**, o que ele escreve aparece para o barbeiro na tela de Atendimento e na ficha.
  - O agendamento e a sacola já vêm preenchidos. Os horários aparecem na conta quando foram marcados com o mesmo e-mail. Quem não quer conta continua usando "Meus horários" com celular e e-mail.
- **Atendimento** (`supabase/atendimento.sql`): primeira tela do painel. Mostra o cliente na cadeira ou o próximo, com as preferências da ficha, e a lista do dia com Chegou → Iniciar → Concluir e cobrar, atrasos e faltas. Também tem a busca de clientes, a fila de espera e as retiradas da loja.
- **Clube de assinaturas** (`supabase/clube.sql`, função `club-billing`):
  - Três planos mensais de exemplo, configuráveis no painel: serviços incluídos, atendimentos por mês (ou ilimitado), desconto nos produtos e outros benefícios.
  - No site, a seção **Clube** mostra os planos e o botão Assinar. Na Área do cliente, a aba **Clube** mostra o plano, a situação, a data até quando está pago, o uso do mês e os últimos atendimentos. Também permite pagar no cartão ou cancelar.
  - Pagamento no cartão com **renovação automática todo mês** (Mercado Pago, assinatura recorrente) ou **na barbearia** (registrado no painel).
  - O assinante em dia agenda pelo site com **Usar meu plano**, sem pagar. O banco confere o limite do mês. No Caixa, o serviço sai **pelo plano** (R$ 0) e o desconto nos produtos entra sozinho.
  - **Inadimplência**: até 5 dias de atraso os benefícios continuam; depois ficam suspensos até o pagamento. A aba **Clube** do painel mostra assinantes ativos, receita recorrente, atrasados, quem renova em 7 dias e cancelamentos, com botão de cobrança pelo WhatsApp.
  - As mensalidades entram no Caixa, no Financeiro ("Clube de assinaturas") e nos Gráficos.
- **Configurações** (painel), em duas partes:
  - **Barbearia e administrador:** WhatsApp, endereço, Instagram, e-mail do dono, atalho para Segurança e endereço do painel.
  - **Para o cliente:** horário de funcionamento com pausa de almoço, intervalo entre horários, antecedência mínima, até quantos dias à frente o cliente pode agendar, prazo de cancelamento, parcelamento e tolerância do clube.
  - Uma prévia mostra como o cliente vê as regras. Elas valem no site, na reserva e no robô do WhatsApp (`supabase/configuracoes.sql`).
- **Cores**: site e painel em branco e cinza. O logotipo continua com o escudo dourado.
- **Área administrativa** (`site/admin.html`): atendimento, painel, agenda, caixa, clientes, clube, estoque, financeiro, folgas e bloqueios, serviços, portfólio, equipe, link e QR Code, WhatsApp e configurações.
- **Agenda**: visão do dia em colunas por profissional, com a **fila de espera** numa coluna ao lado. Tem também a visão em lista. Inclui encaixes (podem ocupar um intervalo livre ou o mesmo horário de outro cliente), retornos com data própria ligados ao atendimento original, bloqueios e folgas na grade e confirmação de presença. A trava contra clique duplo funciona nos botões e no banco de dados.
- **Agendamento online com a marca**: link e QR Code com o logotipo (cartaz pronto para imprimir), abrindo só a barbearia, sem concorrentes. Há link por profissional quando houver mais de um.
- **Autoatendimento**: QR Code na entrada. O cliente entra na fila pelo celular, acompanha a posição e o tempo estimado e é avisado na tela e no WhatsApp quando é chamado. A equipe recebe um aviso sonoro.
- **Financeiro**: despesas fixas e variáveis, contas a pagar com vencimento e alerta de vencidas, lançamentos parcelados e mensais com reajuste das próximas parcelas, comissões e relatório por período (impressão/PDF e CSV).
- **Atendimento automático no WhatsApp** (`supabase/functions/whatsapp-bot`): funciona sem IA (menu e palavras-chave) ou com IA opcional (Claude) para frases livres. O robô responde, sugere horários livres, agenda, cancela e pede confirmação de presença no lembrete. Avisa o responsável sobre agendamentos, cancelamentos, pedidos de atendente e clientes que não confirmaram.
- **Avisos automáticos**: a cada agendamento pago, o barbeiro recebe por WhatsApp e e-mail, o cliente recebe a confirmação e, até 24h antes, um lembrete (`supabase/functions/_shared/notify.ts` e `send-reminders`).
- **Assistente (chat)** (`site/chat.js`, desde 26/11/2026): no site, o botão **Dúvidas?** responde preços, horários livres, endereço, funcionamento, pagamento, clube, loja, fila e conta, e abre o agendamento já preenchido com o horário escolhido. Funciona sem IA; a IA opcional (`supabase/chat-site.sql` + função `site-chat`) responde o que estiver fora do roteiro, com limite de perguntas por dia. No painel, o botão **Ajuda** explica cada função, abre a aba certa e mostra o resumo do dia.
- **Entrar e Agendar** (melhorias de 26/11/2026):
  - O site lembra o último e-mail e avisa erros de digitação ("gmal.com").
  - O tempo para reenviar o código conta ao vivo.
  - Um botão abre o Gmail ou o Outlook do cliente.
  - O agendamento já começa no primeiro dia com vaga e tem o botão "Ver o próximo dia com vaga".
  - No celular, depois de escolher o horário, a tela rola até o botão Continuar.
  - Opção "Lembrar meus dados neste aparelho".
- **Vídeo do site** (desde 30/11/2026): seção “Conheça a barbearia” no site, logo depois de “Como funciona”, que só aparece quando há vídeo. Em **Painel → Portfólio → Vídeo do site**, cole um link do YouTube ou envie um arquivo (MP4, WebM ou MOV, até 50 MB, guardado na pasta `galeria` do Storage), com título e texto. O vídeo do YouTube só carrega quando o cliente toca no play, para não pesar o site. As colunas ficam no `configuracoes.sql`.
- **Pendente**: criar o projeto no Supabase, rodar os 11 arquivos SQL e ajustar o login por código no Supabase (passo 2 do LEIA-ME), preencher `site/config.js` (incluindo `SITE_URL`), cadastrar os segredos (Mercado Pago, Resend e WhatsApp), configurar o webhook do WhatsApp, trocar os valores de exemplo pelos reais e as fotos de exemplo pelas dos cortes do Alex. O passo a passo está no LEIA-ME.md.

### 2. `jogador-caro` (site institucional em React + Vite)
- Página de apresentação: início, serviços, galeria, depoimentos e equipe.
- O agendamento é **simulado** e não salva em lugar nenhum. Ao final, só gera um link do WhatsApp.
- Endereço, telefone e depoimentos são fictícios (veja o README dele).

### 3. Sistema feito no Claude (artifact)
- Link: https://claude.ai/artifact/4oXiT11kQ1zSNNELS8XBJA
- Tem área do cliente (agendar, clube de assinaturas, meu visual) e aba Administrador (agenda, clientes, assinantes, caixa e estoque, comissões, cadastros).
- Funciona com dados de verdade, mas só para quem tem conta no Claude e recebe acesso pelo menu Share.
- Os avisos ao barbeiro abrem o WhatsApp ou o e-mail com a mensagem pronta, e alguém aperta enviar. Não é automático.

## Como ver este projeto funcionando (modo demonstração)

Não precisa configurar nada: tudo roda dentro do navegador, com dados de exemplo.

1. Abra um terminal na pasta `barbearia-jogador-caro` e rode:
   ```bash
   python3 -m http.server 8765
   ```
2. No navegador, abra: `http://localhost:8765/site/index.html?demo`
3. Para entrar como administrador, abra `http://localhost:8765/site/admin.html?demo`. Login da demonstração: e-mail `admin@jogadorcaro.com.br` e senha `jogador123`.

Na demonstração, os dados ficam só no seu navegador e o pagamento é simulado. Para apagar o que você testou, abra o endereço com `?demo&zerar`.

## Avisos automáticos: falta escolher o WhatsApp

O código está pronto, inclusive o atendimento automático. Falta contratar e configurar os serviços (LEIA-ME.md, passo 5):

- **E-mail**: Resend ou SendGrid. Os dois têm plano gratuito para pouco volume.
- **WhatsApp**, falta escolher:
  - **Z-API**: brasileira. Você liga o número lendo um QR Code. Plano mensal por volta de R$ 100. É a mais fácil e a que melhor combina com o robô, porque aceita texto livre a qualquer momento.
  - **API oficial da Meta (Cloud API)**: cobra por conversa e tem cota gratuita no começo. Exige conta Business verificada e modelos de mensagem aprovados.
  - **Twilio**: API oficial por um intermediário. Paga em dólar, por mensagem.
- O Alex precisa ter **e-mail e WhatsApp cadastrados** (vale também para quem for contratado depois) no painel, em **Equipe → Editar**. Esses contatos ficam numa tabela que só o administrador lê.

## Requisitos originais do projeto

**Área do cliente**
- Agendamento inteligente: serviços, escolha do barbeiro e horários livres.
- Clube de assinaturas e fidelidade: planos mensais, benefícios e parcerias.
- Histórico de visual: cortes anteriores, preferências e produtos.

**Gestão interna**
- Agenda dos profissionais em tempo real, comissões e otimização da cadeira.
- Assinantes: status, inadimplência e renovações automáticas.
- Estoque e caixa (PDV): produtos de grooming e serviços extras.

**Requisitos técnicos**
- Visual dark/clean de alto padrão, rápido e intuitivo.
- Notificações por WhatsApp/SMS para confirmação e lembrete, para reduzir faltas.

> Observação: o clube de assinaturas agora existe também neste projeto (desde 17/11/2026, `supabase/clube.sql`).
