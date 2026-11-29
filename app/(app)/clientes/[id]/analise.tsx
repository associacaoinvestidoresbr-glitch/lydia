"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody, Botao, Badge } from "@/components/ui";
import { CheckCircle, XCircle, Clock, AlertTriangle, RefreshCw } from "lucide-react";
import { aprovarCliente, reprovarCliente } from "@/lib/actions/clientes";

type Analise = {
  id: string;
  decisao: string;
  limite: number | null;
  parecer: string | null;
  criado_em: string;
  usuario_nome: string | null;
};

export default function AnaliseCliente({
  clienteId,
  statusAtual,
  limiteAtual,
  dataAnalise,
  aprovadoPorNome,
  observacao,
  dataLimite,
  analises,
}: {
  clienteId: string;
  statusAtual: string;
  limiteAtual: number | null;
  dataAnalise: string | null;
  aprovadoPorNome: string | null;
  observacao: string | null;
  dataLimite: string | null;
  analises: Analise[];
}) {
  const router = useRouter();
  const [acao, setAcao] = useState<"aprovar" | "reprovar" | null>(null);
  const [limite, setLimite] = useState(limiteAtual ? String(limiteAtual) : "");
  const [parecer, setParecer] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const fmt = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const corStatus =
    statusAtual === "aprovado" ? "green" : statusAtual === "reprovado" ? "red" : "yellow";
  const labelStatus =
    statusAtual === "aprovado" ? "Aprovado" : statusAtual === "reprovado" ? "Reprovado" : "Em análise";

  // Cálculo do prazo (só quando em análise)
  let prazoTexto: string | null = null;
  let prazoVencido = false;
  if (statusAtual === "em_analise" && dataLimite) {
    const agora = new Date();
    const limite = new Date(dataLimite);
    const diffMs = limite.getTime() - agora.getTime();
    if (diffMs < 0) {
      prazoVencido = true;
      prazoTexto = "Prazo vencido";
    } else {
      const horas = Math.floor(diffMs / (1000 * 60 * 60));
      const minutos = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      prazoTexto = `Vence em ${horas}h ${minutos}min`;
    }
  }

  function confirmar() {
    startTransition(async () => {
      let res;
      if (acao === "aprovar") res = await aprovarCliente(clienteId, Number(limite), parecer);
      else res = await reprovarCliente(clienteId, parecer);

      if (!res.ok) {
        setErro(res.erro ?? "Erro.");
        return;
      }
      setAcao(null);
      setParecer("");
      router.refresh();
    });
  }

  return (
    <Card className="mb-4">
      <CardBody className="text-sm space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Clock size={16} /> Análise de crédito
          </h3>
          <div className="flex items-center gap-2">
            {prazoTexto && (
              <Badge cor={prazoVencido ? "red" : "yellow"}>
                {prazoVencido && <AlertTriangle size={12} className="inline mr-1" />}
                {prazoTexto}
              </Badge>
            )}
            <Badge cor={corStatus}>{labelStatus}</Badge>
          </div>
        </div>

        {statusAtual === "aprovado" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
            <div><span className="text-slate-500">Limite: </span><strong>{limiteAtual ? fmt(Number(limiteAtual)) : "—"}</strong></div>
            <div><span className="text-slate-500">Aprovado em: </span>{dataAnalise ? new Date(dataAnalise).toLocaleString("pt-BR") : "—"}</div>
            <div><span className="text-slate-500">Aprovado por: </span>{aprovadoPorNome ?? "—"}</div>
            {observacao && <div className="md:col-span-2"><span className="text-slate-500">Parecer: </span>{observacao}</div>}
          </div>
        )}

        {statusAtual === "reprovado" && (
          <div className="text-sm space-y-1">
            <p><span className="text-slate-500">Reprovado em: </span>{dataAnalise ? new Date(dataAnalise).toLocaleString("pt-BR") : "—"}</p>
            {observacao && <p><span className="text-slate-500">Parecer: </span>{observacao}</p>}
          </div>
        )}

        {/* Botões: Aprovar/Reprovar (em análise) ou Reanalisar (já decidido) */}
        {!acao && (
          <div className="flex gap-2 pt-2 flex-wrap">
            {statusAtual === "em_analise" ? (
              <>
                <Botao variante="sucesso" onClick={() => { setAcao("aprovar"); setErro(null); }}>
                  <CheckCircle size={16} /> Aprovar
                </Botao>
                <Botao variante="perigo" onClick={() => { setAcao("reprovar"); setErro(null); }}>
                  <XCircle size={16} /> Reprovar
                </Botao>
              </>
            ) : (
              <Botao variante="secundario" onClick={() => { setAcao("aprovar"); setErro(null); }}>
                <RefreshCw size={16} /> Reanalisar
              </Botao>
            )}
          </div>
        )}

        {acao && (
          <div className="mt-2 p-3 border rounded-lg bg-slate-50 space-y-2">
            <p className="text-sm font-medium">
              {acao === "aprovar" ? "Aprovar / reanalisar" : "Reprovar cliente"}
            </p>
            {acao === "aprovar" && (
              <div>
                <label className="block text-xs text-slate-600 mb-1">Limite de crédito (R$) *</label>
                <input type="number" step="0.01" value={limite} onChange={(e) => setLimite(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            )}
            <div>
              <label className="block text-xs text-slate-600 mb-1">
                {acao === "aprovar" ? "Parecer (opcional)" : "Parecer da reprovação *"}
              </label>
              <textarea value={parecer} onChange={(e) => setParecer(e.target.value)} rows={2} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <div className="flex gap-2">
              <Botao variante={acao === "aprovar" ? "sucesso" : "perigo"} onClick={confirmar} disabled={pending}>
                {pending ? "..." : "Confirmar"}
              </Botao>
              <Botao variante="secundario" onClick={() => { setAcao(null); setErro(null); }}>Cancelar</Botao>
            </div>
          </div>
        )}

        {/* Histórico de análises */}
        {analises.length > 0 && (
          <div className="pt-3 border-t">
            <p className="font-medium text-slate-800 mb-2">Histórico de análises ({analises.length})</p>
            <ul className="space-y-2">
              {analises.map((a) => (
                <li key={a.id} className="flex gap-3 text-xs border-b last:border-0 pb-2 last:pb-0">
                  <span className="w-36 text-slate-500 shrink-0">{new Date(a.criado_em).toLocaleString("pt-BR")}</span>
                  <span className="flex-1">
                    <Badge cor={a.decisao === "aprovado" ? "green" : "red"}>
                      {a.decisao === "aprovado" ? "Aprovado" : "Reprovado"}
                    </Badge>
                    {a.limite && <span className="ml-2 font-mono">{fmt(Number(a.limite))}</span>}
                    {a.parecer && <span className="block text-slate-600 mt-1">{a.parecer}</span>}
                    <span className="block text-slate-400 mt-0.5">{a.usuario_nome ?? "—"}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
