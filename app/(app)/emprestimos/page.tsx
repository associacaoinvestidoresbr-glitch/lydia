import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, BotaoLink, EmptyState, Badge } from "@/components/ui";
import { Plus } from "lucide-react";
import { getPerfilUsuario } from "@/lib/perfil";

export const instant = false;

const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const STATUS_LABEL: Record<string, string> = {
  em_dia: "Em dia",
  atrasado: "Atrasado",
  quitado: "Quitado",
  renegociado: "Renegociado",
  perdoado_cancelado: "Perdoado",
  calote: "Calote",
};

const STATUS_COR: Record<string, string> = {
  em_dia: "green",
  atrasado: "red",
  quitado: "slate",
  renegociado: "yellow",
  perdoado_cancelado: "purple",
  calote: "red",
};

function diasAtraso(vencimento: string, status: string) {
  if (status === "quitado" || status === "perdoado_cancelado") return 0;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const v = new Date(vencimento);
  v.setHours(0, 0, 0, 0);
  const diff = Math.floor((hoje.getTime() - v.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export default async function EmprestimosPage() {
  const supabase = await createClient();
  const perfil = await getPerfilUsuario();
  const podeEditar = perfil?.papel === "administrador";

  const { data: emprestimos } = await supabase
    .from("emprestimos")
    .select(`
      id, valor_emprestado, valor_total_a_pagar, data_vencimento, status,
      clientes ( nome )
    `)
    .order("criado_em", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Empréstimos</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {emprestimos?.length ?? 0} empréstimo(s) cadastrado(s)
          </p>
        </div>
        {podeEditar && (
          <BotaoLink href="/emprestimos/novo">
            <Plus size={16} /> Novo Empréstimo
          </BotaoLink>
        )}
      </div>

      <Card>
        {(!emprestimos || emprestimos.length === 0) ? (
          <EmptyState
            titulo="Nenhum empréstimo cadastrado"
            descricao="Clique em 'Novo Empréstimo' para começar."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 font-medium">Cliente</th>
                  <th className="px-5 py-3 font-medium">Emprestado</th>
                  <th className="px-5 py-3 font-medium">Total a pagar</th>
                  <th className="px-5 py-3 font-medium">Vencimento</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {emprestimos.map((e: any) => {
                  const atraso = diasAtraso(e.data_vencimento, e.status);
                  const statusEfetivo =
                    e.status === "em_dia" && atraso > 0 ? "atrasado" : e.status;
                  return (
                    <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {e.clientes?.nome ?? "—"}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-600">
                        {fmt(Number(e.valor_emprestado))}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-800">
                        {fmt(Number(e.valor_total_a_pagar))}
                      </td>
                      <td className="px-5 py-3 text-slate-600">{e.data_vencimento}</td>
                      <td className="px-5 py-3">
                        <Badge cor={STATUS_COR[statusEfetivo] ?? "slate"}>
                          {STATUS_LABEL[statusEfetivo] ?? statusEfetivo}
                          {atraso > 0 && statusEfetivo === "atrasado" ? ` (${atraso}d)` : ""}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/emprestimos/${e.id}`} className="text-indigo-600 hover:text-indigo-800 font-medium">
                          Ver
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
    </div>
  );
}
