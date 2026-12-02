"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, EmptyState, Badge } from "@/components/ui";

type Cliente = {
  id: string;
  nome: string;
  cpf: string | null;
  telefone: string | null;
  foto_url: string | null;
  criado_em: string;
  status_analise: string;
  data_limite_analise: string | null;
  limite_credito: number | null;
};

const STATUS_LABEL: Record<string, string> = {
  em_analise: "Em análise",
  aprovado: "Aprovado",
  reprovado: "Reprovado",
};

const STATUS_COR: Record<string, string> = {
  em_analise: "yellow",
  aprovado: "green",
  reprovado: "red",
};

export default function ClientesTabs({ clientes, podeEditar = true }: { clientes: Cliente[]; podeEditar?: boolean }) {
  const [aba, setAba] = useState<"todos" | "analises">("todos");
  const [filtro, setFiltro] = useState<string>("todos");

  const agora = new Date();

  function prazoVencido(c: Cliente) {
    if (c.status_analise !== "em_analise" || !c.data_limite_analise) return false;
    return new Date(c.data_limite_analise) < agora;
  }

  const clientesAnalise = clientes.filter((c) => {
    if (filtro === "todos") return true;
    if (filtro === "vencidos") return prazoVencido(c);
    return c.status_analise === filtro;
  });

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <button onClick={() => setAba("todos")} className={`px-4 py-2 rounded-lg text-sm border ${aba === "todos" ? "bg-slate-900 text-white border-slate-900" : "bg-white"}`}>
          Todos ({clientes.length})
        </button>
        <button onClick={() => setAba("analises")} className={`px-4 py-2 rounded-lg text-sm border ${aba === "analises" ? "bg-slate-900 text-white border-slate-900" : "bg-white"}`}>
          Análises ({clientes.filter((c) => c.status_analise === "em_analise").length})
        </button>
      </div>

      {aba === "todos" && (
        <Card>
          {clientes.length === 0 ? (
            <EmptyState titulo="Nenhum cliente cadastrado" descricao="Clique em 'Novo Cliente' para começar." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-5 py-3 font-medium">Cliente</th>
                    <th className="px-5 py-3 font-medium">CPF</th>
                    <th className="px-5 py-3 font-medium">Telefone</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clientes.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center text-slate-500 text-xs shrink-0">
                            {c.foto_url ? <img src={c.foto_url} alt={c.nome} className="w-full h-full object-cover" /> : c.nome.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-slate-900">{c.nome}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{c.cpf ?? "—"}</td>
                      <td className="px-5 py-3 text-slate-600">{c.telefone ?? "—"}</td>
                      <td className="px-5 py-3">
                        <Badge cor={STATUS_COR[c.status_analise] ?? "slate"}>{STATUS_LABEL[c.status_analise] ?? c.status_analise}</Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/clientes/${c.id}`} className="text-indigo-600 hover:text-indigo-800 font-medium">Ver</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {aba === "analises" && (
        <div>
          <div className="flex flex-wrap gap-2 mb-4">
            {[
              { valor: "todos", label: "Todos" },
              { valor: "em_analise", label: "Em análise" },
              { valor: "aprovado", label: "Aprovados" },
              { valor: "reprovado", label: "Reprovados" },
              { valor: "vencidos", label: "Prazo vencido" },
            ].map((f) => (
              <button key={f.valor} onClick={() => setFiltro(f.valor)} className={`px-3 py-1.5 rounded-lg text-xs border ${filtro === f.valor ? "bg-indigo-600 text-white border-indigo-600" : "bg-white"}`}>
                {f.label}
              </button>
            ))}
          </div>

          <Card>
            {clientesAnalise.length === 0 ? (
              <EmptyState titulo="Nenhum cliente neste filtro" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {clientesAnalise.map((c) => (
                  <li key={c.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <p className="font-medium text-slate-900">{c.nome}</p>
                      <p className="text-xs text-slate-500">{c.telefone ?? "—"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge cor={STATUS_COR[c.status_analise] ?? "slate"}>{STATUS_LABEL[c.status_analise] ?? c.status_analise}</Badge>
                      {prazoVencido(c) && <Badge cor="red">Prazo vencido</Badge>}
                      <Link href={`/clientes/${c.id}`} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium">Analisar</Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

