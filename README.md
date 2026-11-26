# jogador-caro

Sistema da **Barbearia Jogador Caro**: site do cliente, painel da equipe, agendamento online, pagamentos e clube de assinaturas.

## O que tem
- **Site do cliente** (`site/index.html`): serviços e preços, agendamento online com Pix ou cartão, loja com retirada na barbearia, portfólio, clube de assinaturas e área do cliente (login por código no e-mail).
- **Painel da equipe** (`site/admin.html`): atendimento do dia, agenda, caixa, clientes, clube, estoque, financeiro, gráficos, folgas, serviços, equipe, WhatsApp, configurações e segurança.
- **Banco e servidor** (`supabase/`): 11 arquivos SQL e as funções de reserva, pagamento (Mercado Pago), avisos, lembretes, robô do WhatsApp, cobrança do clube e IA do chat do site.

## Ver funcionando sem configurar nada
```bash
python3 -m http.server 8765
```
- Site do cliente: http://localhost:8765/site/index.html?demo
- Painel: http://localhost:8765/site/admin.html?demo (login `admin@jogadorcaro.com.br`, senha `jogador123`)

Na demonstração, os dados ficam só no navegador e o pagamento é simulado.

## Colocar no ar
Siga o [LEIA-ME.md](LEIA-ME.md). O resumo de tudo que o sistema faz está na [VISAO-GERAL.md](VISAO-GERAL.md).
