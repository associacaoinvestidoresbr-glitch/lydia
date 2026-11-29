"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  pagamentoTotal,
  pagamentoJuros,
  pagamentoParcial,
  renegociar,
  perdoarJuros,
  marcarCalote,
} from "@/lib/actions/emprestimos";
import { Botao } from "@/components/ui";

type Acao = "total" | "juros" | "parcial" | "renegociar" | "perdoar" | "calote";

export default function AcoesEmprestimo({
  emprestimoId,
  valorTotal,
  jurosAtraso,
  valorEmprestado,
  dataVencimento,
}: {
  emprestimoId: string;
  valorTotal: number;
  jurosAtraso: number;
  valorEmprestado: number;
  dataVencimento: string;
}) {
  const router = useRouter();
  const [acao, setAcao] = useState<Acao | null>(null);
  const [valor, setValor] = useState("");
  const [valor2, setValor2] = useState("");
  const [data, setData] = useState("");
  const [justificativa, setJustificativa] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function abrir(a: Acao) {
    setAcao(a);
    setErro(null);
    setValor("");
    setValor2("");
    setData(dataVencimento);
    setJustificativa("");
    if (a === "total") setValor(String(valorTotal + jurosAtraso));
    if (a === "juros") setValor(String(jurosAtraso));
    if (a === "renegociar") {
      setValor(String(valorEmprestado));
      setValor2(String(valorTotal));
    }
    if (a === "perdoar") setValor(String(jurosAtraso));
  }

  function fechar() {
    setAcao(null);
    setErro(null);
  }

  async function confirmar() {
    startTransition(async () => {
      let res: { ok: boolean; erro?: string };

      if (acao === "total") {
        res = await pagamentoTotal(emprestimoId, Number(valor), jurosAtraso);
      } else if (acao === "juros") {
        res = await pagamentoJuros(emprestimoId, Number(valor), jurosAtraso);
      } else if (acao === "parcial") {
        res = await pagamentoParcial(emprestimoId, Number(valor), jurosAtraso);
      } else if (acao === "renegociar") {
        res = await renegociar(emprestimoId, Number(valor), Number(valor2), data, justificativa);
      } else if (acao === "perdoar") {
        res = await perdoarJuros(emprestimoId, Number(valor), justificativa);
      } else {
        res = await marcarCalote(emprestimoId, justificativa);
      }

      if (!res.ok) {
        setErro(res.erro ?? "Erro ao registrar.");
        return;
      }
      fechar();
      router.refresh();
    });
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
      <h3 className="font-semibold text-slate-900 mb-3">Ações</h3>
      <div className="flex flex-wrap gap-2">
        <Botao variante="sucesso" onClick={() => abrir("total")}>Pagamento total (quitar)</Botao>
        <Botao variante="primario" onClick={() => abrir("juros")}>Pagar só juros (rolar +30d)</Botao>
        <Botao variante="secundario" onClick={() => abrir("parcial")}>Pagamento parcial</Botao>
        <Botao variante="aviso" onClick={() => abrir("renegociar")}>Renegociar</Botao>
        <Botao variante="perigo" onClick={() => abrir("perdoar")}>Perdoar juros</Botao>
        <Botao variante="perigo" onClick={() => abrir("calote")}>Marcar como calote</Botao>
      </div>

      {acao && (
        <div className="mt-4 p-3 border border-slate-200 rounded-lg bg-slate-50 space-y-3">
          <p className="text-sm font-medium text-slate-800">
            {acao === "total" && "Quitação total"}
            {acao === "juros" && "Pagamento de juros (rolagem)"}
            {acao === "parcial" && "Pagamento parcial"}
            {acao === "renegociar" && "Renegociação"}
            {acao === "perdoar" && "Perdão de juros"}
            {acao === "calote" && "Marcar empréstimo como calote"}
          </p>

          {acao === "calote" && (
            <p className="text-xs text-red-700">
              Esta ação marca o empréstimo como perda definitiva. O status mudará para "Calote" e não será possível desfazer. Use com cuidado.
            </p>
          )}

          {(acao === "total" || acao === "juros" || acao === "parcial" || acao === "perdoar") && (
            <div>
              <label className="block text-xs text-slate-600 mb-1">
                {acao === "perdoar" ? "Valor a perdoar (R$)" : "Valor (R$)"}
              </label>
              <input
                type="number"
                step="0.01"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {acao === "renegociar" && (
            <>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Novo valor emprestado (R$)</label>
                <input type="number" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Novo valor total a pagar (R$)</label>
                <input type="number" step="0.01" value={valor2} onChange={(e) => setValor2(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Novo vencimento</label>
                <input type="date" value={data} onChange={(e) => setData(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </>
          )}

          {(acao === "renegociar" || acao === "perdoar" || acao === "calote") && (
            <div>
              <label className="block text-xs text-slate-600 mb-1">
                {acao === "renegociar" ? "Observações" : "Justificativa *"}
              </label>
              <textarea
                value={justificativa}
                onChange={(e) => setJustificativa(e.target.value)}
                rows={2}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                placeholder={acao === "calote" ? "Ex.: Cliente não atende mais, mudou de endereço..." : ""}
              />
            </div>
          )}

          {erro && <p className="text-sm text-red-600">{erro}</p>}

          <div className="flex gap-2">
            <Botao variante={acao === "calote" ? "perigo" : "primario"} onClick={confirmar} disabled={pending}>
              {pending ? "..." : "Confirmar"}
            </Botao>
            <Botao variante="secundario" onClick={fechar}>Cancelar</Botao>
          </div>
        </div>
      )}
    </div>
  );
}
