"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

type Resultado = { ok: boolean; erro?: string };

async function registrarMovimentacao(
  supabase: any,
  contaId: string | null,
  emprestimoId: string,
  tipo: "entrada" | "saida",
  categoria: string,
  valor: number,
  descricao: string
) {
  if (!contaId) return;
  await supabase.from("movimentacoes").insert({
    conta_id: contaId,
    emprestimo_id: emprestimoId,
    tipo,
    categoria,
    valor,
    descricao,
  });
}

async function registrarHistorico(
  supabase: any,
  emprestimoId: string,
  tipo: string,
  descricao: string,
  statusAnterior?: string | null,
  statusNovo?: string | null
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  await supabase.from("historico_emprestimo").insert({
    emprestimo_id: emprestimoId,
    tipo,
    descricao,
    status_anterior: statusAnterior ?? null,
    status_novo: statusNovo ?? null,
    usuario_id: user?.id ?? null,
  });
}

export async function pagamentoTotal(
  emprestimoId: string,
  valorPago: number,
  jurosAtraso: number
): Promise<Resultado> {
  const supabase = await createClient();

  const { data: e } = await supabase
    .from("emprestimos")
    .select("id, conta_id, valor_total_a_pagar, status")
    .eq("id", emprestimoId)
    .single();

  if (!e) return { ok: false, erro: "Empréstimo não encontrado." };
  if (e.status === "quitado") return { ok: false, erro: "Empréstimo já está quitado." };

  const { error: errPag } = await supabase.from("pagamentos").insert({
    emprestimo_id: emprestimoId,
    tipo: "total",
    valor_pago: valorPago,
    juros_atraso_cobrado: jurosAtraso,
    observacoes: "Pagamento total (quitação)",
  });

  if (errPag) return { ok: false, erro: errPag.message };

  const { error: errUpd } = await supabase
    .from("emprestimos")
    .update({ status: "quitado", atualizado_em: new Date().toISOString() })
    .eq("id", emprestimoId);

  if (errUpd) return { ok: false, erro: errUpd.message };

  await registrarMovimentacao(
    supabase,
    e.conta_id,
    emprestimoId,
    "entrada",
    "recebimento",
    valorPago,
    "Quitação de empréstimo"
  );

  await registrarHistorico(
    supabase,
    emprestimoId,
    "pagamento_total",
    `Quitação total no valor de R$ ${valorPago.toFixed(2)} (juros de atraso: R$ ${jurosAtraso.toFixed(2)})`,
    e.status,
    "quitado"
  );

  revalidatePath("/emprestimos");
  revalidatePath(`/emprestimos/${emprestimoId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function pagamentoJuros(
  emprestimoId: string,
  valorPago: number,
  jurosAtraso: number
): Promise<Resultado> {
  const supabase = await createClient();

  const { data: e } = await supabase
    .from("emprestimos")
    .select("id, conta_id, data_vencimento, status")
    .eq("id", emprestimoId)
    .single();

  if (!e) return { ok: false, erro: "Empréstimo não encontrado." };
  if (e.status === "quitado") return { ok: false, erro: "Empréstimo já está quitado." };

  const { error: errPag } = await supabase.from("pagamentos").insert({
    emprestimo_id: emprestimoId,
    tipo: "juros",
    valor_pago: valorPago,
    juros_atraso_cobrado: jurosAtraso,
    observacoes: "Pagamento de juros (rolagem +30 dias)",
  });

  if (errPag) return { ok: false, erro: errPag.message };

  const novoVenc = new Date();
  novoVenc.setDate(novoVenc.getDate() + 30);
  const novoVencStr = novoVenc.toISOString().slice(0, 10);

  const { error: errUpd } = await supabase
    .from("emprestimos")
    .update({
      data_vencimento: novoVencStr,
      status: "em_dia",
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", emprestimoId);

  if (errUpd) return { ok: false, erro: errUpd.message };

  await registrarMovimentacao(
    supabase,
    e.conta_id,
    emprestimoId,
    "entrada",
    "recebimento",
    valorPago,
    "Pagamento de juros (rolagem)"
  );

  await registrarHistorico(
    supabase,
    emprestimoId,
    "pagamento_juros",
    `Pagamento de juros no valor de R$ ${valorPago.toFixed(2)} (juros de atraso: R$ ${jurosAtraso.toFixed(2)}). Vencimento prorrogado para ${novoVencStr}`,
    e.status,
    "em_dia"
  );

  revalidatePath("/emprestimos");
  revalidatePath(`/emprestimos/${emprestimoId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function pagamentoParcial(
  emprestimoId: string,
  valorPago: number,
  jurosAtraso: number
): Promise<Resultado> {
  const supabase = await createClient();

  const { data: e } = await supabase
    .from("emprestimos")
    .select("id, conta_id, valor_total_a_pagar, status")
    .eq("id", emprestimoId)
    .single();

  if (!e) return { ok: false, erro: "Empréstimo não encontrado." };
  if (e.status === "quitado") return { ok: false, erro: "Empréstimo já está quitado." };

  const { error: errPag } = await supabase.from("pagamentos").insert({
    emprestimo_id: emprestimoId,
    tipo: "parcial",
    valor_pago: valorPago,
    juros_atraso_cobrado: jurosAtraso,
    observacoes: "Pagamento parcial",
  });

  if (errPag) return { ok: false, erro: errPag.message };

  const novoSaldo = Number(e.valor_total_a_pagar) - valorPago;
  const { error: errUpd } = await supabase
    .from("emprestimos")
    .update({
      valor_total_a_pagar: novoSaldo > 0 ? novoSaldo : 0,
      status: novoSaldo <= 0 ? "quitado" : e.status,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", emprestimoId);

  if (errUpd) return { ok: false, erro: errUpd.message };

  await registrarMovimentacao(
    supabase,
    e.conta_id,
    emprestimoId,
    "entrada",
    "recebimento",
    valorPago,
    "Pagamento parcial de empréstimo"
  );

  await registrarHistorico(
    supabase,
    emprestimoId,
    "pagamento_parcial",
    `Pagamento parcial no valor de R$ ${valorPago.toFixed(2)}. Saldo devedor restante: R$ ${(novoSaldo > 0 ? novoSaldo : 0).toFixed(2)}`,
    e.status,
    novoSaldo <= 0 ? "quitado" : e.status
  );

  revalidatePath("/emprestimos");
  revalidatePath(`/emprestimos/${emprestimoId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function renegociar(
  emprestimoId: string,
  novoValorEmprestado: number,
  novoValorTotal: number,
  novaDataVencimento: string,
  observacoes: string
): Promise<Resultado> {
  const supabase = await createClient();

  const { data: e } = await supabase
    .from("emprestimos")
    .select("id, valor_emprestado, valor_total_a_pagar, data_vencimento, status")
    .eq("id", emprestimoId)
    .single();

  if (!e) return { ok: false, erro: "Empréstimo não encontrado." };

  const { error: errRen } = await supabase.from("renegociacoes").insert({
    emprestimo_id: emprestimoId,
    valor_emprestado_anterior: e.valor_emprestado,
    valor_total_anterior: e.valor_total_a_pagar,
    vencimento_anterior: e.data_vencimento,
    valor_emprestado_novo: novoValorEmprestado,
    valor_total_novo: novoValorTotal,
    vencimento_novo: novaDataVencimento,
    observacoes,
  });

  if (errRen) return { ok: false, erro: errRen.message };

  const { error: errUpd } = await supabase
    .from("emprestimos")
    .update({
      valor_emprestado: novoValorEmprestado,
      valor_total_a_pagar: novoValorTotal,
      data_vencimento: novaDataVencimento,
      status: "renegociado",
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", emprestimoId);

  if (errUpd) return { ok: false, erro: errUpd.message };

  await registrarHistorico(
    supabase,
    emprestimoId,
    "renegociacao",
    `Renegociação: valor emprestado de R$ ${Number(e.valor_emprestado).toFixed(2)} para R$ ${novoValorEmprestado.toFixed(2)}, total a pagar de R$ ${Number(e.valor_total_a_pagar).toFixed(2)} para R$ ${novoValorTotal.toFixed(2)}, vencimento de ${e.data_vencimento} para ${novaDataVencimento}. ${observacoes}`,
    e.status,
    "renegociado"
  );

  revalidatePath("/emprestimos");
  revalidatePath(`/emprestimos/${emprestimoId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function perdoarJuros(
  emprestimoId: string,
  valorPerdoado: number,
  justificativa: string
): Promise<Resultado> {
  const supabase = await createClient();

  if (!justificativa.trim()) {
    return { ok: false, erro: "A justificativa é obrigatória." };
  }

  const { data: e } = await supabase
    .from("emprestimos")
    .select("id, valor_total_a_pagar, juros_embutidos, status")
    .eq("id", emprestimoId)
    .single();

  if (!e) return { ok: false, erro: "Empréstimo não encontrado." };

  const { error: errPer } = await supabase.from("perdoes_juros").insert({
    emprestimo_id: emprestimoId,
    valor_perdoado: valorPerdoado,
    justificativa,
  });

  if (errPer) return { ok: false, erro: errPer.message };

  const novoTotal = Number(e.valor_total_a_pagar) - valorPerdoado;
  const novoStatus = novoTotal <= 0 ? "perdoado_cancelado" : "em_dia";

  const { error: errUpd } = await supabase
    .from("emprestimos")
    .update({
      valor_total_a_pagar: novoTotal > 0 ? novoTotal : 0,
      status: novoStatus,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", emprestimoId);

  if (errUpd) return { ok: false, erro: errUpd.message };

  await registrarHistorico(
    supabase,
    emprestimoId,
    "perdao_juros",
    `Perdão de juros no valor de R$ ${valorPerdoado.toFixed(2)}. Justificativa: ${justificativa}. Novo total a pagar: R$ ${(novoTotal > 0 ? novoTotal : 0).toFixed(2)}`,
    e.status,
    novoStatus
  );

  revalidatePath("/emprestimos");
  revalidatePath(`/emprestimos/${emprestimoId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function marcarCalote(
  emprestimoId: string,
  justificativa: string
): Promise<Resultado> {
  const supabase = await createClient();

  if (!justificativa.trim()) {
    return { ok: false, erro: "A justificativa é obrigatória." };
  }

  const { data: e } = await supabase
    .from("emprestimos")
    .select("id, status")
    .eq("id", emprestimoId)
    .single();

  if (!e) return { ok: false, erro: "Empréstimo não encontrado." };
  if (e.status === "quitado") return { ok: false, erro: "Empréstimo já está quitado." };
  if (e.status === "calote") return { ok: false, erro: "Empréstimo já está marcado como calote." };

  const { error: errUpd } = await supabase
    .from("emprestimos")
    .update({
      status: "calote",
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", emprestimoId);

  if (errUpd) return { ok: false, erro: errUpd.message };

  await registrarHistorico(
    supabase,
    emprestimoId,
    "mudanca_status",
    `Empréstimo marcado como calote. Justificativa: ${justificativa}`,
    e.status,
    "calote"
  );

  revalidatePath("/emprestimos");
  revalidatePath(`/emprestimos/${emprestimoId}`);
  revalidatePath("/relatorios");
  revalidatePath("/dashboard");
  return { ok: true };
}
