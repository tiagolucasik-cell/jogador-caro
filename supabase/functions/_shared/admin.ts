// Barbearia Jogador Caro · confere se quem chamou a função é administrador.
// Usa a mesma regra do banco (public.is_admin): estar na tabela admins e, se a verificação
// em duas etapas estiver ativada para esse usuário, ter entrado com o código do aplicativo.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

export async function requireAdmin(req: Request): Promise<{ ok: true; userId: string } | { ok: false; status: number; error: string }> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!/^Bearer\s+\S+/i.test(auth)) return { ok: false, status: 401, error: "Faça login novamente." };
  const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data: u } = await asUser.auth.getUser();
  if (!u?.user) return { ok: false, status: 401, error: "Faça login novamente." };
  const { data, error } = await asUser.rpc("is_admin");
  if (error || data !== true) {
    return { ok: false, status: 403, error: "Acesso permitido só para administradores. Se a verificação em duas etapas estiver ativada, entre de novo com o código do aplicativo." };
  }
  return { ok: true, userId: u.user.id };
}
