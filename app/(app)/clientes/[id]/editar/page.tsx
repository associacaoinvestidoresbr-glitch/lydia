import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Formulario from "./formulario";

export const instant = false;

export default async function EditarClientePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: cliente } = await supabase
    .from("clientes")
    .select("*")
    .eq("id", id)
    .single();

  if (!cliente) notFound();

  const { data: referencias } = await supabase
    .from("clientes_referencias")
    .select("parentesco, nome, telefone")
    .eq("cliente_id", id)
    .order("criado_em");

  return (
    <Suspense fallback={<p className="p-6 text-slate-500">Carregando formulário...</p>}>
      <Formulario cliente={cliente} referenciasIniciais={referencias ?? []} />
    </Suspense>
  );
}
