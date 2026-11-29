import { getPerfilUsuario } from "@/lib/perfil";
import { redirect } from "next/navigation";

// dentro da função:
const perfil = await getPerfilUsuario();
if (perfil?.papel === "visualizador_compacto") redirect("/dashboard");

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, BotaoLink, EmptyState } from "@/components/ui";
import { Plus, Landmark } from "lucide-react";
import { getPerfilUsuario } from "@/lib/perfil";
import { redirect } from "next/navigation";

export const instant = false;

const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function ContasPage() {
  const supabase = await createClient();
  const perfil = await getPerfilUsuario();
  if (perfil?.papel === "visualizador_compacto") redirect("/dashboard");
  const podeEditar = perfil?.papel === "administrador";

  const { data: contas } = await supabase
    .from("contas")
    .select("id, nome, banco, agencia, conta, saldo_inicial")
    .order("nome");

  const { data: movs } = await supabase
    .from("movimentacoes")
    .select("conta_id, tipo, valor, data_movimentacao");

  const { data: emprestimos } = await supabase
    .from("emprestimos")
    .select("conta_id, valor_total_a_pagar, status")
    .in("status", ["em_dia", "atrasado", "renegociado"]);

  const hojeStr = new Date().toISOString().slice(0, 10);

  function calcular(contaId: string, saldoInicial: number) {
    const daConta = (movs ?? []).filter((m) => m.conta_id === contaId);
    let atual = Number(saldoInicial);
    let futuro = Number(saldoInicial);
    for (const m of daConta) {
      const delta = m.tipo === "entrada" ? Number(m.valor) : -Number(m.valor);
      futuro += delta;
      if (m.data_movimentacao <= hojeStr) atual += delta;
    }
    const aReceber = (emprestimos ?? [])
      .filter((e) => e.conta_id === contaId)
      .reduce((s, e) => s + Number(e.valor_total_a_pagar), 0);
    futuro += aReceber;
    return { atual, futuro, aReceber };
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Contas Bancárias</h2>
          <p className="text-sm text-slate-500 mt-0.5">{contas?.length ?? 0} conta(s) cadastrada(s)</p>
        </div>
        {podeEditar && (
          <BotaoLink href="/contas/novo">
            <Plus size={16} /> Nova Conta
          </BotaoLink>
        )}
      </div>

      <Card>
        {(!contas || contas.length === 0) ? (
          <EmptyState titulo="Nenhuma conta cadastrada" descricao="Clique em 'Nova Conta' para começar." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 font-medium">Conta</th>
                  <th className="px-5 py-3 font-medium">Banco</th>
                  <th className="px-5 py-3 font-medium text-right">Saldo atual</th>
                  <th className="px-5 py-3 font-medium text-right">A receber</th>
                  <th className="px-5 py-3 font-medium text-right">Saldo futuro</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {contas.map((c) => {
                  const { atual, futuro, aReceber } = calcular(c.id, Number(c.saldo_inicial));
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded bg-indigo-100 text-indigo-700"><Landmark size={14} /></div>
                          <span className="font-medium text-slate-900">{c.nome}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{c.banco ?? "—"}</td>
                      <td className="px-5 py-3 text-right font-mono text-slate-800">{fmt(atual)}</td>
                      <td className="px-5 py-3 text-right font-mono text-blue-700">{fmt(aReceber)}</td>
                      <td className={`px-5 py-3 text-right font-mono ${futuro < atual ? "text-red-600" : futuro > atual ? "text-emerald-700" : "text-slate-800"}`}>
                        {fmt(futuro)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/contas/${c.id}`} className="text-indigo-600 hover:text-indigo-800 font-medium">Ver extrato</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

