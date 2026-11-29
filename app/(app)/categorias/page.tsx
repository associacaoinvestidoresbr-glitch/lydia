import { createClient } from "@/lib/supabase/server";
import CategoriasClient from "./categorias-client";
import { getPerfilUsuario } from "@/lib/perfil";
import { redirect } from "next/navigation";

export const instant = false;

export default async function CategoriasPage() {
  const supabase = await createClient();
  const perfil = await getPerfilUsuario();
  if (perfil?.papel === "visualizador_compacto") redirect("/dashboard");
  const podeEditar = perfil?.papel === "administrador";

  const { data: categorias } = await supabase
    .from("categorias")
    .select("id, nome, tipo, ativo, criado_em")
    .order("tipo")
    .order("nome");

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Categorias</h2>
      <CategoriasClient categoriasIniciais={categorias ?? []} podeEditar={podeEditar} />
    </div>
  );
}

