"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody, Botao, Badge } from "@/components/ui";
import { CheckCircle, DollarSign } from "lucide-react";
import { pagarParcela } from "@/lib/actions/parcelas";

type Parcela = {
  id: string;
  numero: number;
  valor: number;
  valor_pago: number;
  data_vencimento: string;
  status: string;
};

const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendente",
  paga: "Paga",
  atrasada: "Atrasada",
  parcial: "Parcial",
};

const STATUS_COR: Record<string, string> = {
  pendente: "slate",
  paga: "green",
  atrasada: "red",
  parcial: "yellow",
};

function diasAtraso(vencimento: string, dataRef: string): number {
  const ref = new Date(dataRef + "T00:00:00");
  ref.setHours(0, 0, 0, 0);
  const v = new Date(vencimento + "T00:00:00");
  v.setHours(0, 0, 0, 0);
  const diff = Math.floor((ref.getTime() - v.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export default function ParcelasEmprestimo({
  parcelas,
  jurosDia,
  podeEditar = true,
}: {
  parcelas: Parcela[];
  jurosDia: number;
  podeEditar?: boolean;
}) {
  const router = useRouter();
  const [pagando, setPagando] = useState<string | null>(null);
  const [valor, setValor] = useState("");
  const [dataPagamento, setDataPagamento] = useState(new Date().toISOString().slice(0, 10));
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const fmt = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  function abrirPagamento(p: Parcela) {
    const saldo = Number(p.valor) - Number(p.valor_pago);
    setPagando(p.id);
    setValor(saldo.toFixed(2));
    setDataPagamento(new Date().toISOString().slice(0, 10));
    setErro(null);
  }

  function confirmar(parcelaId: string) {
    startTransition(async () => {
      const res = await pagarParcela(parcelaId, Number(valor), dataPagamento);
      if (!res.ok) {
        setErro(res.erro ?? "Erro.");
        return;
      }
      setPagando(null);
      setValor("");
      router.refresh();
    });
  }

  const totalPago = parcelas.reduce((s, p) => s + Number(p.valor_pago), 0);
  const totalAberto = parcelas.reduce((s, p) => s + (Number(p.valor) - Number(p.valor_pago)), 0);
  const pagas = parcelas.filter((p) => p.status === "paga").length;

  return (
    <Card className="mb-6">
      <CardBody>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h3 className="font-semibold text-slate-900">Parcelas</h3>
          <div className="flex gap-2 text-xs flex-wrap">
            <Badge cor="green">Pagas: {pagas}/{parcelas.length}</Badge>
            <Badge cor="blue">Pago: {fmt(totalPago)}</Badge>
            <Badge cor="yellow">Em aberto: {fmt(totalAberto)}</Badge>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">Vencimento</th>
                <th className="px-3 py-2 font-medium text-right">Valor</th>
                <th className="px-3 py-2 font-medium text-right">Pago</th>
                <th className="px-3 py-2 font-medium text-right">Saldo</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium text-right">Atraso</th>
                <th className="px-3 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parcelas.map((p) => {
                const saldo = Number(p.valor) - Number(p.valor_pago);
                const hoje = new Date().toISOString().slice(0, 10);
                const dias = diasAtraso(p.data_vencimento, hoje);
                const emAberto = p.status !== "paga";
                const atrasada = emAberto && dias > 0;
                return (
                  <tr key={p.id} className={p.status === "paga" ? "text-slate-400" : ""}>
                    <td className="px-3 py-2">{p.numero}</td>
                    <td className="px-3 py-2">{new Date(p.data_vencimento + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                    <td className="px-3 py-2 text-right font-mono">{fmt(Number(p.valor))}</td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-700">{fmt(Number(p.valor_pago))}</td>
                    <td className="px-3 py-2 text-right font-mono">{fmt(saldo)}</td>
                    <td className="px-3 py-2">
                      <Badge cor={STATUS_COR[p.status] ?? "slate"}>{STATUS_LABEL[p.status] ?? p.status}</Badge>
                    </td>
                    <td className="px-3 py-2 text-right">
                      {atrasada ? (
                        <span className="text-red-700 text-xs">
                          {dias}d ({fmt(dias * jurosDia)})
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {emAberto && podeEditar && (
                        <button onClick={() => abrirPagamento(p)} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
                          <DollarSign size={14} className="inline" /> Pagar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {pagando && (
          <div className="mt-3 p-3 border rounded-lg bg-slate-50 space-y-2">
            <p className="text-sm font-medium">Pagamento da parcela</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Valor a pagar (R$)</label>
                <input type="number" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Data do pagamento</label>
                <input type="date" value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <div className="flex gap-2">
              <Botao variante="sucesso" onClick={() => confirmar(pagando)} disabled={pending}>
                <CheckCircle size={16} /> {pending ? "..." : "Confirmar"}
              </Botao>
              <Botao variante="secundario" onClick={() => { setPagando(null); setErro(null); }}>Cancelar</Botao>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

