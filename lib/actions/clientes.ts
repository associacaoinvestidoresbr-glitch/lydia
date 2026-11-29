"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

type Resultado = { ok: boolean; erro?: string };

export async function aprovarCliente(
  clienteId: string,
  limite: number,
  parecer: string
): Promise<Resultado> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!limite || limite <= 0) return { ok: false, erro: "Informe um limite válido." };

  const { error } = await supabase
    .from("clientes")
    .update({
      status_analise: "aprovado",
      limite_credito: limite,
      data_analise: new Date().toISOString(),
      aprovado_por: user?.id ?? null,
      observacao_analise: parecer || null,
    })
    .eq("id", clienteId);

  if (error) return { ok: false, erro: error.message };

  await supabase.from("analises_credito").insert({
    cliente_id: clienteId,
    decisao: "aprovado",
    limite,
    parecer: parecer || null,
    usuario_id: user?.id ?? null,
  });

  await supabase.from("historico_cliente").insert({
    cliente_id: clienteId,
    tipo: "analise",
    descricao: `Cliente APROVADO com limite de R$ ${limite.toFixed(2)}. Parecer: ${parecer || "—"}`,
    usuario_id: user?.id ?? null,
  });

  revalidatePath(`/clientes/${clienteId}`);
  revalidatePath("/clientes");
  return { ok: true };
}

export async function reprovarCliente(
  clienteId: string,
  parecer: string
): Promise<Resultado> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!parecer.trim()) return { ok: false, erro: "Informe o parecer da reprovação." };

  const { error } = await supabase
    .from("clientes")
    .update({
      status_analise: "reprovado",
      limite_credito: null,
      data_analise: new Date().toISOString(),
      aprovado_por: user?.id ?? null,
      observacao_analise: parecer,
    })
    .eq("id", clienteId);

  if (error) return { ok: false, erro: error.message };

  await supabase.from("analises_credito").insert({
    cliente_id: clienteId,
    decisao: "reprovado",
    parecer,
    usuario_id: user?.id ?? null,
  });

  await supabase.from("historico_cliente").insert({
    cliente_id: clienteId,
    tipo: "analise",
    descricao: `Cliente REPROVADO. Parecer: ${parecer}`,
    usuario_id: user?.id ?? null,
  });

  revalidatePath(`/clientes/${clienteId}`);
  revalidatePath("/clientes");
  return { ok: true };
}
