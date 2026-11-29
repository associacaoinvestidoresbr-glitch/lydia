"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

type Resultado = { ok: boolean; erro?: string };

function adicionarMeses(dataBase: Date, meses: number): Date {
  const d = new Date(dataBase);
  const dia = d.getDate();
  d.setMonth(d.getMonth() + meses);
  // Se o dia "transbordou" (ex.: 31/01 + 1 mês = 03/03), volta para o último dia do mês alvo
  if (d.getDate() !== dia) d.setDate(0);
  return d;
}

export async function criarMovimentacao(payload: {
  conta_id: string;
  emprestimo_id: string | null;
  tipo: "entrada" | "saida";
  categoria?: string;
  categoria_id?: string | null;
  valor: number;
  descricao: string;
  data_movimentacao: string;
  repetir_meses?: number;
}): Promise<Resultado> {
  const supabase = await createClient();

  if (!payload.conta_id) return { ok: false, erro: "Conta é obrigatória." };
  if (!payload.valor || payload.valor <= 0) return { ok: false, erro: "Valor deve ser maior que zero." };

  const repetir = payload.tipo === "saida" ? Math.max(1, Number(payload.repetir_meses) || 1) : 1;

  const base = new Date(payload.data_movimentacao + "T00:00:00");

  const inserts: any[] = [];
  for (let i = 0; i < repetir; i++) {
    const data = i === 0 ? base : adicionarMeses(base, i);
    const dataStr = data.toISOString().slice(0, 10);
    const item: any = {
      conta_id: payload.conta_id,
      emprestimo_id: payload.emprestimo_id,
      tipo: payload.tipo,
      categoria: payload.categoria ?? "outros",
      valor: payload.valor,
      descricao: payload.descricao,
      data_movimentacao: dataStr,
    };
    if (payload.categoria_id) item.categoria_id = payload.categoria_id;
    inserts.push(item);
  }

  const { error } = await supabase.from("movimentacoes").insert(inserts);
  if (error) return { ok: false, erro: error.message };

  revalidatePath("/contas");
  revalidatePath(`/contas/${payload.conta_id}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
