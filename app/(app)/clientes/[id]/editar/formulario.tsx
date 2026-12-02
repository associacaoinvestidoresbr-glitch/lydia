"use client";

import { createClient } from "@/lib/supabase/client";
import { notFound } from "next/navigation";
import ClienteEditarClient from "./cliente-editar-client";

export const instant = false;

export default async function EditarClientePage({
  params,
}: {
  cliente: any;
  referenciasIniciais: Referencia[];
}) {
  const clienteId = cliente.id;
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

  return <ClienteEditarClient cliente={cliente} referenciasIniciais={referencias ?? []} />;
}




