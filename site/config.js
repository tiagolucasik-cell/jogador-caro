// =============================================================
//  CONFIGURAÇÃO · Barbearia Jogador Caro
//  Preencha com os dados do SEU projeto (veja o LEIA-ME.md).
//  Estas chaves são PÚBLICAS por natureza e podem ficar aqui.
//  NUNCA coloque aqui o Access Token do Mercado Pago nem a
//  service_role key do Supabase.
// =============================================================
window.JC_CONFIG = {
  // Supabase → Project Settings → API (ou Data API)
  SUPABASE_URL: "https://SEU-PROJETO.supabase.co",
  SUPABASE_ANON_KEY: "COLE-AQUI-A-ANON-OU-PUBLISHABLE-KEY",

  // Mercado Pago → Suas integrações → Credenciais de produção → Public Key
  MP_PUBLIC_KEY: "APP_USR-COLE-AQUI-A-PUBLIC-KEY",

  // Endereço público do site (ex.: "https://jogadorcaro.com.br/"). Usado nos links e
  // QR Codes de agendamento e da fila (Painel → Link e QR Code).
  SITE_URL: "https://SEU-SITE.com.br/",
};
