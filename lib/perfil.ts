import { createClient } from "@/lib/supabase/server";

export async function getPerfilUsuario(): Promise<{ id: string; nome: string | null; papel: string } | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("perfis")
    .select("id, nome, papel")
    .eq("id", user.id)
    .single();

  return data ?? null;
}

export async function isAdministrador(): Promise<boolean> {
  const perfil = await getPerfilUsuario();
  return perfil?.papel === "administrador";
}
