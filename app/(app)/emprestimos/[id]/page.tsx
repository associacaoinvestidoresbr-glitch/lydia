import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import AcoesEmprestimo from "./acoes";
import AnexosGenerico from "../../anexos-generico";
import ParcelasEmprestimo from "./parcelas";
import { getJurosAtrasoDia, calcularJurosAtraso } from "@/lib/juros";
import { Card, CardBody, Badge } from "@/components/ui";
import { ArrowLeft, Wallet, TrendingUp, Percent, Calendar, AlertTriangle, Clock } from "lucide-react";
import { getPerfilUsuario } from "@/lib/perfil";

export const instant = false;

const fmt = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const STATUS_LABEL: Record<string, string> = { em_dia: "Em dia", atrasado: "Atrasado", quitado: "Quitado", renegociado: "Renegociado", perdoado_cancelado: "Perdoado/Cancelado", calote: "Calote" };
const STATUS_COR: Record<string, string> = { em_dia: "green", atrasado: "red", quitado: "slate", renegociado: "yellow", perdoado_cancelado: "purple", calote: "red" };
const TIPO_LABEL: Record<string, string> = { criacao: "Criação", pagamento_total: "Pagamento total", pagamento_juros: "Pagamento de juros", pagamento_parcial: "Pagamento parcial", renegociacao: "Renegociação", perdao_juros: "Perdão de juros", mudanca_status: "Mudança de status" };

export default async function EmprestimoDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const perfil = await getPerfilUsuario();
  const podeEditar = perfil?.papel === "administrador";

  const { data: e } = await supabase.from("emprestimos").select(`*, clientes ( id, nome, telefone ), contas ( nome )`).eq("id", id).single();
  if (!e) notFound();

  const { data: pagamentos } = await supabase.from("pagamentos").select("*").eq("emprestimo_id", id).order("criado_em", { ascending: false });
  const { data: historico } = await supabase.from("historico_emprestimo").select("id, tipo, status_anterior, status_novo, descricao, criado_em, usuario_id").eq("emprestimo_id", id).order("criado_em", { ascending: false });

  const idsUsuarios = Array.from(new Set((historico ?? []).map((h) => h.usuario_id).filter(Boolean))) as string[];
  let mapaNomes: Record<string, string> = {};
  if (idsUsuarios.length > 0) {
    const { data: perfis } = await supabase.from("perfis").select("id, nome").in("id", idsUsuarios);
    mapaNomes = Object.fromEntries((perfis ?? []).map((p) => [p.id, p.nome ?? ""]));
  }

  const { data: parcelas } = await supabase.from("parcelas").select("id, numero, valor, valor_pago, data_vencimento, status").eq("emprestimo_id", id).order("numero");
  const { data: anexos } = await supabase.from("anexos").select("id, nome_arquivo, descricao, url, criado_em").eq("entidade", "emprestimo").eq("entidade_id", id).order("criado_em", { ascending: false });

  const valorJurosDia = await getJurosAtrasoDia();
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const venc = new Date(e.data_vencimento); venc.setHours(0, 0, 0, 0);
  const dias = Math.floor((hoje.getTime() - venc.getTime()) / (1000 * 60 * 60 * 24));
  const diasAtraso = dias > 0 && e.status !== "quitado" && e.status !== "perdoado_cancelado" ? dias : 0;
  const jurosAtraso = calcularJurosAtraso(diasAtraso, valorJurosDia);

  return (
    <div>
      <Link href="/emprestimos" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4">
        <ArrowLeft size={16} /> Voltar para Empréstimos
      </Link>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Empréstimo — {(e as any).clientes?.nome ?? "Cliente"}</h2>
          <div className="mt-1"><Badge cor={STATUS_COR[e.status] ?? "slate"}>{STATUS_LABEL[e.status] ?? e.status}</Badge></div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Card><CardBody className="flex items-center gap-3"><div className="p-2 rounded-lg bg-indigo-100 text-indigo-700"><Wallet size={16} /></div><div><p className="text-xs text-slate-500">Valor emprestado</p><p className="text-lg font-bold text-slate-900">{fmt(Number(e.valor_emprestado))}</p></div></CardBody></Card>
        <Card><CardBody className="flex items-center gap-3"><div className="p-2 rounded-lg bg-emerald-100 text-emerald-700"><TrendingUp size={16} /></div><div><p className="text-xs text-slate-500">Total a pagar</p><p className="text-lg font-bold text-slate-900">{fmt(Number(e.valor_total_a_pagar))}</p></div></CardBody></Card>
        <Card><CardBody className="flex items-center gap-3"><div className="p-2 rounded-lg bg-blue-100 text-blue-700"><Percent size={16} /></div><div><p className="text-xs text-slate-500">Juros embutidos</p><p className="text-lg font-bold text-slate-900">{fmt(Number(e.juros_embutidos))}</p></div></CardBody></Card>
        <Card><CardBody className="flex items-center gap-3"><div className="p-2 rounded-lg bg-amber-100 text-amber-700"><Calendar size={16} /></div><div><p className="text-xs text-slate-500">Vencimento</p><p className="text-lg font-bold text-slate-900">{e.data_vencimento}</p></div></CardBody></Card>
      </div>

      {diasAtraso > 0 && (
        <Card className="mb-4 border-red-200 bg-red-50">
          <CardBody className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-100 text-red-700"><AlertTriangle size={18} /></div>
            <div>
              <p className="text-sm text-red-700">Atraso de {diasAtraso} dia(s)</p>
              <p className="text-lg font-bold text-red-700">Juros de atraso acumulados: {fmt(jurosAtraso)}</p>
            </div>
          </CardBody>
        </Card>
      )}

      <Card className="mb-4">
        <CardBody className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
          <Linha label="Conta vinculada" valor={(e as any).contas?.nome ?? "—"} />
          <Linha label="Telefone do cliente" valor={(e as any).clientes?.telefone ?? "—"} />
          <Linha label="Observações" valor={e.observacoes} />
        </CardBody>
      </Card>

      {podeEditar && e.status !== "quitado" && e.status !== "perdoado_cancelado" && e.status !== "calote" && (
        <div className="mb-6">
          <AcoesEmprestimo emprestimoId={e.id} valorTotal={Number(e.valor_total_a_pagar)} jurosAtraso={jurosAtraso} valorEmprestado={Number(e.valor_emprestado)} dataVencimento={e.data_vencimento} />
        </div>
      )}

      {e.parcelado && parcelas && parcelas.length > 0 && (
        <ParcelasEmprestimo parcelas={parcelas} jurosDia={valorJurosDia} podeEditar={podeEditar} />
      )}

      <section className="mb-6">
        <h3 className="font-semibold text-slate-900 mb-2">Histórico de pagamentos</h3>
        <Card>
          {(!pagamentos || pagamentos.length === 0) ? (
            <p className="p-5 text-sm text-slate-500">Nenhum pagamento registrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-5 py-3 font-medium">Data</th>
                    <th className="px-5 py-3 font-medium">Tipo</th>
                    <th className="px-5 py-3 font-medium text-right">Valor pago</th>
                    <th className="px-5 py-3 font-medium text-right">Juros atraso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagamentos.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 text-slate-600">{p.data_pagamento}</td>
                      <td className="px-5 py-3 text-slate-800">{p.tipo}</td>
                      <td className="px-5 py-3 text-right font-mono text-emerald-700">{fmt(Number(p.valor_pago))}</td>
                      <td className="px-5 py-3 text-right font-mono text-slate-600">{fmt(Number(p.juros_atraso_cobrado))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <section className="mb-6">
        <h3 className="font-semibold text-slate-900 mb-2">Linha do tempo</h3>
        <Card>
          <CardBody>
            {(!historico || historico.length === 0) ? (
              <p className="text-sm text-slate-500">Nenhum evento registrado.</p>
            ) : (
              <ul className="space-y-3">
                {historico.map((h) => (
                  <li key={h.id} className="flex gap-3 text-sm border-b last:border-0 pb-3 last:pb-0">
                    <div className="w-40 text-slate-500 shrink-0 flex items-center gap-1"><Clock size={14} />{new Date(h.criado_em).toLocaleString("pt-BR")}</div>
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{TIPO_LABEL[h.tipo] ?? h.tipo}</p>
                      <p className="text-slate-600">{h.descricao}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {h.usuario_id ? (mapaNomes[h.usuario_id] || "Usuário") : "Sistema"}
                        {h.status_anterior && h.status_novo && h.status_anterior !== h.status_novo ? ` — ${h.status_anterior} → ${h.status_novo}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </section>

      <AnexosGenerico entidade="emprestimo" entidadeId={id} anexosIniciais={anexos ?? []} titulo="Anexos do empréstimo" podeEditar={podeEditar} />
    </div>
  );
}

function Linha({ label, valor }: { label: string; valor: string | null }) {
  return (
    <div className="flex border-b last:border-0 py-2">
      <span className="w-48 text-slate-500">{label}</span>
      <span className="flex-1 text-slate-800">{valor || "—"}</span>
    </div>
  );
}
