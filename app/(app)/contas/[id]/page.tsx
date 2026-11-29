import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardBody, BotaoLink, EmptyState, Badge } from "@/components/ui";
import { ArrowLeft, Wallet, TrendingUp, TrendingDown, Landmark, Plus } from "lucide-react";
import { getPerfilUsuario } from "@/lib/perfil";

export const instant = false;

const fmt = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const CATEGORIA_LABEL: Record<string, string> = {
  emprestimo: "Empréstimo",
  recebimento: "Recebimento",
  penhora: "Penhora",
  transferencia: "Transferência",
  despesa: "Despesa",
  outros: "Outros",
};

export default async function ContaDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const perfil = await getPerfilUsuario();
  const podeEditar = perfil?.papel === "administrador";

  const { data: conta } = await supabase
    .from("contas")
    .select("*")
    .eq("id", id)
    .single();

  if (!conta) notFound();

  const { data: movs } = await supabase
    .from("movimentacoes")
    .select(`
      id, tipo, categoria, categoria_id, valor, descricao, data_movimentacao, criado_em,
      categorias ( nome ),
      emprestimos ( id )
    `)
    .eq("conta_id", id)
    .order("data_movimentacao", { ascending: false });

  const { data: emprestimosAtivos } = await supabase
    .from("emprestimos")
    .select("valor_total_a_pagar")
    .eq("conta_id", id)
    .in("status", ["em_dia", "atrasado", "renegociado"]);

  const aReceber = (emprestimosAtivos ?? []).reduce((s, e) => s + Number(e.valor_total_a_pagar), 0);

  const hojeStr = new Date().toISOString().slice(0, 10);

  let saldoAtual = Number(conta.saldo_inicial);
  let saldoFuturo = Number(conta.saldo_inicial);
  for (const m of movs ?? []) {
    const delta = m.tipo === "entrada" ? Number(m.valor) : -Number(m.valor);
    saldoFuturo += delta;
    if (m.data_movimentacao <= hojeStr) saldoAtual += delta;
  }
  saldoFuturo += aReceber;

  const entradas = (movs ?? []).filter((m) => m.tipo === "entrada").reduce((s, m) => s + Number(m.valor), 0);
  const saidas = (movs ?? []).filter((m) => m.tipo === "saida").reduce((s, m) => s + Number(m.valor), 0);

  return (
    <div>
      <Link href="/contas" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4">
        <ArrowLeft size={16} /> Voltar para Contas
      </Link>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{conta.nome}</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {conta.banco ?? "Banco não informado"} · Ag. {conta.agencia ?? "—"} / Conta {conta.conta ?? "—"}
          </p>
        </div>
        {podeEditar && (
          <BotaoLink href={`/contas/${id}/nova-movimentacao`}>
            <Plus size={16} /> Nova Movimentação
          </BotaoLink>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <CardMini titulo="Saldo inicial" valor={fmt(Number(conta.saldo_inicial))} icone={<Landmark size={16} />} cor="slate" />
        <CardMini titulo="Saldo atual" valor={fmt(saldoAtual)} icone={<Wallet size={16} />} cor="indigo" />
        <CardMini titulo="Saldo futuro" valor={fmt(saldoFuturo)} icone={<TrendingUp size={16} />} cor="emerald" />
        <CardMini titulo="A receber" valor={fmt(aReceber)} icone={<TrendingDown size={16} />} cor="blue" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card>
          <CardBody className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700"><TrendingUp size={18} /></div>
            <div>
              <p className="text-sm text-slate-500">Total de entradas</p>
              <p className="text-lg font-bold text-emerald-700">{fmt(entradas)}</p>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-100 text-red-700"><TrendingDown size={18} /></div>
            <div>
              <p className="text-sm text-slate-500">Total de saídas</p>
              <p className="text-lg font-bold text-red-700">{fmt(saidas)}</p>
            </div>
          </CardBody>
        </Card>
      </div>

      <section>
        <h3 className="font-semibold text-slate-900 mb-2">Extrato</h3>
        <Card>
          {(!movs || movs.length === 0) ? (
            <EmptyState titulo="Nenhuma movimentação registrada" descricao="Clique em 'Nova Movimentação' para começar." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-5 py-3 font-medium">Data</th>
                    <th className="px-5 py-3 font-medium">Tipo</th>
                    <th className="px-5 py-3 font-medium">Categoria</th>
                    <th className="px-5 py-3 font-medium">Descrição</th>
                    <th className="px-5 py-3 font-medium">Empréstimo</th>
                    <th className="px-5 py-3 font-medium text-right">Valor</th>
                    <th className="px-5 py-3 font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movs.map((m: any) => {
                    const futura = m.data_movimentacao > hojeStr;
                    return (
                      <tr key={m.id} className={futura ? "bg-slate-50/60 text-slate-500" : "hover:bg-slate-50 transition-colors"}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            {m.data_movimentacao}
                            {futura && <Badge cor="yellow">agendada</Badge>}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className={m.tipo === "entrada" ? "text-emerald-700" : "text-red-700"}>
                            {m.tipo === "entrada" ? "Entrada" : "Saída"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-slate-600">{m.categorias?.nome ?? CATEGORIA_LABEL[m.categoria] ?? m.categoria}</td>
                        <td className="px-5 py-3 text-slate-600">{m.descricao ?? "—"}</td>
                        <td className="px-5 py-3">
                          {m.emprestimos?.id ? (
                            <Link href={`/emprestimos/${m.emprestimos.id}`} className="text-indigo-600 hover:text-indigo-800">Ver</Link>
                          ) : "—"}
                        </td>
                        <td className={`px-5 py-3 text-right font-mono ${m.tipo === "entrada" ? "text-emerald-700" : "text-red-700"} ${futura ? "opacity-60" : ""}`}>
                          {m.tipo === "entrada" ? "+" : "−"} {fmt(Number(m.valor))}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link href={`/contas/${id}/movimentacao/${m.id}`} className="text-indigo-600 hover:text-indigo-800 text-xs font-medium">
                            Anexos
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}

function CardMini({ titulo, valor, icone, cor }: { titulo: string; valor: string; icone: React.ReactNode; cor: "slate" | "indigo" | "emerald" | "blue" }) {
  const cores = {
    slate: "bg-slate-100 text-slate-700",
    indigo: "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
    blue: "bg-blue-100 text-blue-700",
  };
  return (
    <Card>
      <CardBody className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${cores[cor]}`}>{icone}</div>
        <div>
          <p className="text-xs text-slate-500">{titulo}</p>
          <p className="text-lg font-bold text-slate-900">{valor}</p>
        </div>
      </CardBody>
    </Card>
  );
}
