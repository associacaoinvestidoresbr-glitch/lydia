"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type Pagamento = {
  id: string;
  tipo: string;
  valor_pago: number;
  juros_atraso_cobrado: number;
  data_pagamento: string;
  emprestimos: { id: string; juros_embutidos: number; clientes: { nome: string } | null } | null;
};

type Emprestimo = {
  id: string;
  valor_emprestado: number;
  valor_total_a_pagar: number;
  juros_embutidos: number;
  data_vencimento: string;
  data_inicio: string;
  status: string;
  clientes: { nome: string; telefone: string | null } | null;
};

type Parcela = {
  id: string;
  emprestimo_id: string;
  numero: number;
  valor: number;
  valor_pago: number;
  data_vencimento: string;
  status: string;
  emprestimos: { id: string; clientes: { nome: string } | null } | null;
};

type Conta = { id: string; nome: string; saldo_inicial: number };

type Movimentacao = {
  id: string;
  conta_id: string;
  tipo: "entrada" | "saida";
  valor: number;
  data_movimentacao: string;
  descricao: string | null;
  categorias: { nome: string } | null;
  emprestimos: { id: string } | null;
};

type Aba = "juros" | "atrasados" | "calotes" | "movimentacao";

export default function RelatoriosClient({
  jurosDia,
  pagamentosIniciais,
  emprestimosIniciais,
  parcelasIniciais,
  contasIniciais,
  movimentacoesIniciais,
}: {
  jurosDia: number;
  pagamentosIniciais: Pagamento[];
  emprestimosIniciais: Emprestimo[];
  parcelasIniciais: Parcela[];
  contasIniciais: Conta[];
  movimentacoesIniciais: Movimentacao[];
}) {
  const [aba, setAba] = useState<Aba>("juros");

  const hoje = new Date();
  const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString().slice(0, 10);
  const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).toISOString().slice(0, 10);
  const [dataIni, setDataIni] = useState(inicioMes);
  const [dataFim, setDataFim] = useState(fimMes);

  const jurosPeriodo = useMemo(() => {
    const dentro = pagamentosIniciais.filter(
      (p) => p.data_pagamento >= dataIni && p.data_pagamento <= dataFim
    );
    let jurosEmbutidos = 0;
    let jurosAtraso = 0;
    for (const p of dentro) {
      const jurosEmp = Number(p.emprestimos?.juros_embutidos ?? 0);
      const total = Number(p.emprestimos?.juros_embutidos ?? 0) + Number(p.valor_pago);
      const pct = total > 0 ? Number(p.valor_pago) / total : 0;
      if (p.tipo === "total") jurosEmbutidos += jurosEmp;
      else jurosEmbutidos += jurosEmp * pct;
      jurosAtraso += Number(p.juros_atraso_cobrado);
    }
    return { jurosEmbutidos, jurosAtraso, total: jurosEmbutidos + jurosAtraso, quantidade: dentro.length };
  }, [pagamentosIniciais, dataIni, dataFim]);

  const atrasados = useMemo(() => {
    const hojeStr = new Date().toISOString().slice(0, 10);
    return parcelasIniciais
      .filter((p) => p.data_vencimento < hojeStr)
      .map((p) => {
        const venc = new Date(p.data_vencimento + "T00:00:00");
        const hj = new Date(hojeStr + "T00:00:00");
        const dias = Math.floor((hj.getTime() - venc.getTime()) / (1000 * 60 * 60 * 24));
        return { ...p, diasAtraso: dias, jurosAtraso: dias * jurosDia };
      })
      .sort((a, b) => b.diasAtraso - a.diasAtraso);
  }, [parcelasIniciais, jurosDia]);

  const calotes = useMemo(
    () => emprestimosIniciais.filter((e) => e.status === "calote"),
    [emprestimosIniciais]
  );

  const [contaFiltro, setContaFiltro] = useState<string>("");
  const movimentacao = useMemo(() => {
    const dentro = movimentacoesIniciais.filter((m) => {
      if (m.data_movimentacao < dataIni || m.data_movimentacao > dataFim) return false;
      if (contaFiltro && m.conta_id !== contaFiltro) return false;
      return true;
    });
    const entradas = dentro.filter((m) => m.tipo === "entrada").reduce((s, m) => s + Number(m.valor), 0);
    const saidas = dentro.filter((m) => m.tipo === "saida").reduce((s, m) => s + Number(m.valor), 0);
    return { dentro, entradas, saidas, saldo: entradas - saidas };
  }, [movimentacoesIniciais, dataIni, dataFim, contaFiltro]);

  return (
    <div>
      <div className="bg-white rounded-lg shadow p-4 mb-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-slate-600 mb-1">De</label>
          <input type="date" value={dataIni} onChange={(e) => setDataIni(e.target.value)} className="border rounded px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-600 mb-1">Até</label>
          <input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} className="border rounded px-3 py-2 text-sm" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <BotaoAba ativo={aba === "juros"} onClick={() => setAba("juros")}>Lucro de juros</BotaoAba>
        <BotaoAba ativo={aba === "atrasados"} onClick={() => setAba("atrasados")}>Parcelas em atraso ({atrasados.length})</BotaoAba>
        <BotaoAba ativo={aba === "calotes"} onClick={() => setAba("calotes")}>Calotes ({calotes.length})</BotaoAba>
        <BotaoAba ativo={aba === "movimentacao"} onClick={() => setAba("movimentacao")}>Movimentação por conta</BotaoAba>
      </div>

      {aba === "juros" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card titulo="Juros embutidos" valor={fmt(jurosPeriodo.jurosEmbutidos)} />
            <Card titulo="Juros de atraso" valor={fmt(jurosPeriodo.jurosAtraso)} />
            <Card titulo="Total de juros" valor={fmt(jurosPeriodo.total)} />
            <Card titulo="Pagamentos no período" valor={String(jurosPeriodo.quantidade)} />
          </div>
          <TabelaPagamentos pagamentos={pagamentosIniciais.filter((p) => p.data_pagamento >= dataIni && p.data_pagamento <= dataFim)} />
        </div>
      )}

      {aba === "atrasados" && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {atrasados.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">Nenhuma parcela em atraso.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-4 py-2">Cliente</th>
                  <th className="px-4 py-2">Parcela</th>
                  <th className="px-4 py-2">Vencimento</th>
                  <th className="px-4 py-2 text-right">Dias de atraso</th>
                  <th className="px-4 py-2 text-right">Juros de atraso</th>
                  <th className="px-4 py-2 text-right">Saldo</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {atrasados.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2">{p.emprestimos?.clientes?.nome ?? "—"}</td>
                    <td className="px-4 py-2">#{p.numero}</td>
                    <td className="px-4 py-2">{new Date(p.data_vencimento + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                    <td className="px-4 py-2 text-right text-red-700">{p.diasAtraso}</td>
                    <td className="px-4 py-2 text-right font-mono text-red-700">{fmt(p.jurosAtraso)}</td>
                    <td className="px-4 py-2 text-right font-mono">{fmt(Number(p.valor) - Number(p.valor_pago))}</td>
                    <td className="px-4 py-2 text-right">
                      <Link href={`/emprestimos/${p.emprestimo_id}`} className="text-blue-600 hover:underline">Ver</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {aba === "calotes" && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {calotes.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">Nenhum calote registrado.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-4 py-2">Cliente</th>
                  <th className="px-4 py-2">Vencimento</th>
                  <th className="px-4 py-2 text-right">Valor emprestado</th>
                  <th className="px-4 py-2 text-right">Total a pagar</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {calotes.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-2">{e.clientes?.nome ?? "—"}</td>
                    <td className="px-4 py-2">{e.data_vencimento}</td>
                    <td className="px-4 py-2 text-right font-mono">{fmt(Number(e.valor_emprestado))}</td>
                    <td className="px-4 py-2 text-right font-mono text-red-700">{fmt(Number(e.valor_total_a_pagar))}</td>
                    <td className="px-4 py-2 text-right">
                      <Link href={`/emprestimos/${e.id}`} className="text-blue-600 hover:underline">Ver</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {aba === "movimentacao" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow p-4 flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs text-slate-600 mb-1">Conta</label>
              <select value={contaFiltro} onChange={(e) => setContaFiltro(e.target.value)} className="border rounded px-3 py-2 text-sm">
                <option value="">Todas as contas</option>
                {contasIniciais.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card titulo="Entradas" valor={fmt(movimentacao.entradas)} />
            <Card titulo="Saídas" valor={fmt(movimentacao.saidas)} />
            <Card titulo="Saldo do período" valor={fmt(movimentacao.saldo)} />
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
            {movimentacao.dentro.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Nenhuma movimentação no período.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="px-4 py-2">Data</th>
                    <th className="px-4 py-2">Conta</th>
                    <th className="px-4 py-2">Tipo</th>
                    <th className="px-4 py-2">Categoria</th>
                    <th className="px-4 py-2">Descrição</th>
                    <th className="px-4 py-2 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {movimentacao.dentro.map((m) => {
                    const conta = contasIniciais.find((c) => c.id === m.conta_id);
                    return (
                      <tr key={m.id}>
                        <td className="px-4 py-2">{m.data_movimentacao}</td>
                        <td className="px-4 py-2">{conta?.nome ?? "—"}</td>
                        <td className="px-4 py-2">
                          <span className={m.tipo === "entrada" ? "text-green-700" : "text-red-700"}>
                            {m.tipo === "entrada" ? "Entrada" : "Saída"}
                          </span>
                        </td>
                        <td className="px-4 py-2">{m.categorias?.nome ?? "—"}</td>
                        <td className="px-4 py-2">{m.descricao ?? "—"}</td>
                        <td className={`px-4 py-2 text-right font-mono ${m.tipo === "entrada" ? "text-green-700" : "text-red-700"}`}>
                          {m.tipo === "entrada" ? "+" : "−"} {fmt(Number(m.valor))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function BotaoAba({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`px-4 py-2 rounded text-sm border ${ativo ? "bg-slate-900 text-white border-slate-900" : "bg-white"}`}>
      {children}
    </button>
  );
}

function Card({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="bg-white rounded-lg p-4 shadow">
      <p className="text-sm text-slate-500">{titulo}</p>
      <p className="text-xl font-bold mt-1">{valor}</p>
    </div>
  );
}

function TabelaPagamentos({ pagamentos }: { pagamentos: Pagamento[] }) {
  if (pagamentos.length === 0) {
    return <p className="text-sm text-slate-500">Nenhum pagamento no período.</p>;
  }
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-slate-600">
          <tr>
            <th className="px-4 py-2">Data</th>
            <th className="px-4 py-2">Cliente</th>
            <th className="px-4 py-2">Tipo</th>
            <th className="px-4 py-2 text-right">Valor pago</th>
            <th className="px-4 py-2 text-right">Juros de atraso</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {pagamentos.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-2">{p.data_pagamento}</td>
              <td className="px-4 py-2">{p.emprestimos?.clientes?.nome ?? "—"}</td>
              <td className="px-4 py-2">{p.tipo}</td>
              <td className="px-4 py-2 text-right font-mono">{fmt(Number(p.valor_pago))}</td>
              <td className="px-4 py-2 text-right font-mono">{fmt(Number(p.juros_atraso_cobrado))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
