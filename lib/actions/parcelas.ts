"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { getJurosAtrasoDia } from "@/lib/juros";

type Resultado = { ok: boolean; erro?: string };

function diasAtraso(vencimento: string, dataRef: string): number {
  const ref = new Date(dataRef + "T00:00:00");
  ref.setHours(0, 0, 0, 0);
  const v = new Date(vencimento + "T00:00:00");
  v.setHours(0, 0, 0, 0);
  const diff = Math.floor((ref.getTime() - v.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export async function pagarParcela(
  parcelaId: string,
  valorPago: number,
  dataPagamento: string
): Promise<Resultado> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!valorPago || valorPago <= 0) return { ok: false, erro: "Valor inválido." };
  if (!dataPagamento) return { ok: false, erro: "Data do pagamento é obrigatória." };

  const { data: parcela } = await supabase
    .from("parcelas")
    .select("id, emprestimo_id, numero, valor, valor_pago, data_vencimento, status")
    .eq("id", parcelaId)
    .single();

  if (!parcela) return { ok: false, erro: "Parcela não encontrada." };
  if (parcela.status === "paga") return { ok: false, erro: "Parcela já está paga." };

  const saldo = Number(parcela.valor) - Number(parcela.valor_pago);
  if (valorPago > saldo + 0.001) {
    return { ok: false, erro: `Valor maior que o saldo da parcela (${saldo.toFixed(2)}).` };
  }

  const dias = diasAtraso(parcela.data_vencimento, dataPagamento);
  const valorDia = await getJurosAtrasoDia();
  const jurosAtraso = dias * valorDia;

  const { data: emp } = await supabase
    .from("emprestimos")
    .select("id, conta_id")
    .eq("id", parcela.emprestimo_id)
    .single();

  const { error: errPag } = await supabase.from("pagamentos").insert({
    emprestimo_id: parcela.emprestimo_id,
    parcela_id: parcelaId,
    tipo: "parcial",
    valor_pago: valorPago,
    juros_atraso_cobrado: jurosAtraso,
    data_pagamento: dataPagamento,
    observacoes: `Pagamento da parcela ${parcela.numero ?? ""}`,
  });
  if (errPag) return { ok: false, erro: errPag.message };

  const novoPago = Number(parcela.valor_pago) + valorPago;
  const novoStatus = novoPago >= Number(parcela.valor) - 0.001 ? "paga" : "parcial";

  const { error: errParc } = await supabase
    .from("parcelas")
    .update({ valor_pago: novoPago, status: novoStatus })
    .eq("id", parcelaId);
  if (errParc) return { ok: false, erro: errParc.message };

  if (emp?.conta_id) {
    await supabase.from("movimentacoes").insert({
      conta_id: emp.conta_id,
      emprestimo_id: emp.id,
      tipo: "entrada",
      categoria: "recebimento",
      valor: valorPago,
      descricao: "Pagamento de parcela",
      data_movimentacao: dataPagamento,
    });
  }

  const { data: todas } = await supabase
    .from("parcelas")
    .select("status")
    .eq("emprestimo_id", parcela.emprestimo_id);

  const todasPagas = (todas ?? []).every((p) => p.status === "paga");
  if (todasPagas) {
    await supabase
      .from("emprestimos")
      .update({ status: "quitado", atualizado_em: new Date().toISOString() })
      .eq("id", parcela.emprestimo_id);
  }

  await supabase.from("historico_emprestimo").insert({
    emprestimo_id: parcela.emprestimo_id,
    tipo: "pagamento_parcial",
    descricao: `Pagamento de R$ ${valorPago.toFixed(2)} na parcela (data ${dataPagamento}, juros atraso: R$ ${jurosAtraso.toFixed(2)})`,
    usuario_id: user?.id ?? null,
  });

  revalidatePath(`/emprestimos/${parcela.emprestimo_id}`);
  revalidatePath("/emprestimos");
  revalidatePath("/dashboard");
  return { ok: true };
}

