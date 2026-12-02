import { createClient } from "@/lib/supabase/server";
import RelatoriosClient from "./relatorios-client";
import { getJurosAtrasoDia } from "@/lib/juros";

export const instant = false;

export default async function RelatoriosPage() {
  const supabase = await createClient();
  const jurosDia = await getJurosAtrasoDia();

  const { data: pagamentos } = await supabase
    .from("pagamentos")
    .select(`
      id, tipo, valor_pago, juros_atraso_cobrado, data_pagamento,
      emprestimos ( id, juros_embutidos, clientes ( nome ) )
    `)
    .order("data_pagamento", { ascending: false });

  const { data: emprestimos } = await supabase
    .from("emprestimos")
    .select(`
      id, valor_emprestado, valor_total_a_pagar, juros_embutidos,
      data_vencimento, data_inicio, status,
      clientes ( nome, telefone )
    `)
    .order("data_vencimento", { ascending: true });

  const { data: parcelasAbertas } = await supabase
    .from("parcelas")
    .select(`
      id, emprestimo_id, numero, valor, valor_pago, data_vencimento, status,
      emprestimos ( id, clientes ( nome ) )
    `)
    .in("status", ["pendente", "atrasada", "parcial"]);

  const { data: contas } = await supabase
    .from("contas")
    .select("id, nome, saldo_inicial")
    .order("nome");

  const { data: movs } = await supabase
    .from("movimentacoes")
    .select(`
      id, conta_id, tipo, valor, data_movimentacao, descricao,
      categorias ( nome ),
      emprestimos ( id )
    `)
    .order("data_movimentacao", { ascending: false });

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Relatórios</h2>
      <RelatoriosClient
        jurosDia={jurosDia}
        pagamentosIniciais={(pagamentos ?? []) as any}
        emprestimosIniciais={(emprestimos ?? []) as any}
        parcelasIniciais={(parcelasAbertas ?? []) as any}
        contasIniciais={(contas ?? []) as any}
        movimentacoesIniciais={(movs ?? []) as any}
      />
    </div>
  );
}

