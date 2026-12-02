"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, Botao, Badge } from "@/components/ui";
import { ArrowLeft, Wallet, Percent, AlertTriangle, Clock, Layers } from "lucide-react";
import Link from "next/link";
type Cliente = { id: string; nome: string; status_analise: string; limite_credito: number | null };
type Conta = { id: string; nome: string };
type Categoria = { id: string; nome: string };

export default function NovoEmprestimoPage() {
  const router = useRouter();
  const supabase = createClient();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [contas, setContas] = useState<Conta[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [clienteId, setClienteId] = useState("");
  const [contaId, setContaId] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [valorEmprestado, setValorEmprestado] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().slice(0, 10));
  const [prazoDias, setPrazoDias] = useState("30");
  const [dataVencimento, setDataVencimento] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [jurosDia, setJurosDia] = useState(10);

  // Parcelamento
  const [parcelado, setParcelado] = useState(false);
  const [numeroParcelas, setNumeroParcelas] = useState("2");
  const [periodicidade, setPeriodicidade] = useState<"mensal" | "semanal">("mensal");

  useEffect(() => {
    async function carregar() {
      const { data: cs } = await supabase.from("clientes").select("id, nome, status_analise, limite_credito").order("nome");
      setClientes((cs ?? []) as Cliente[]);
      const { data: ct } = await supabase.from("contas").select("id, nome").order("nome");
      setContas((ct ?? []) as Conta[]);
      const { data: cat } = await supabase.from("categorias").select("id, nome").eq("tipo", "saida").eq("ativo", true).order("nome");
      setCategorias((cat ?? []) as Categoria[]);
      const { data: cfg } = await supabase.from("configuracoes").select("valor").eq("chave", "juros_atraso_dia").single();
      setJurosDia(Number(cfg?.valor ?? 10));
    }
    carregar();
  }, [supabase]);

  useEffect(() => {
    if (prazoDias === "personalizado") return;
    const dias = Number(prazoDias);
    if (!dias) return;
    const d = new Date(dataInicio + "T00:00:00");
    d.setDate(d.getDate() + dias);
    setDataVencimento(d.toISOString().slice(0, 10));
  }, [prazoDias, dataInicio]);

  const clienteSel = clientes.find((c) => c.id === clienteId);
  const jurosCalculados = Number(valorTotal || 0) - Number(valorEmprestado || 0);
  const percentual = valorEmprestado && jurosCalculados > 0 ? ((jurosCalculados / Number(valorEmprestado)) * 100).toFixed(2) : "0.00";

  // Preview das parcelas
  const previewParcelas = (() => {
    const n = Number(numeroParcelas) || 0;
    const total = Number(valorTotal) || 0;
    if (!parcelado || n <= 0 || total <= 0) return [];
    const base = Math.floor((total / n) * 100) / 100;
    const resto = Number((total - base * n).toFixed(2));
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(dataInicio + "T00:00:00");
      if (periodicidade === "semanal") d.setDate(d.getDate() + (i + 1) * 7);
      else d.setDate(d.getDate() + (i + 1) * 30);
      return {
        numero: i + 1,
        valor: i === n - 1 ? base + resto : base,
        vencimento: d.toISOString().slice(0, 10),
      };
    });
  })();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);

    if (!clienteId) { setErro("Selecione um cliente."); return; }
    if (!contaId) { setErro("Selecione a conta de saída."); return; }
    if (!categoriaId) { setErro("Selecione a categoria da saída."); return; }
    if (!valorEmprestado || Number(valorEmprestado) <= 0) { setErro("Valor emprestado inválido."); return; }
    if (!valorTotal || Number(valorTotal) <= 0) { setErro("Valor total inválido."); return; }
    if (Number(valorTotal) < Number(valorEmprestado)) { setErro("Total a pagar não pode ser menor que o emprestado."); return; }
    if (dataVencimento < dataInicio) { setErro("Vencimento não pode ser anterior à data de início."); return; }

    if (parcelado) {
      const n = Number(numeroParcelas);
      if (!n || n < 2) { setErro("Número de parcelas deve ser pelo menos 2."); return; }
    }

    if (!clienteSel) { setErro("Cliente não encontrado."); return; }
    if (clienteSel.status_analise !== "aprovado") { setErro("Cliente não aprovado na análise de crédito."); return; }
    if (clienteSel.limite_credito && Number(valorEmprestado) > Number(clienteSel.limite_credito)) {
      setErro(`Valor acima do limite aprovado (${Number(clienteSel.limite_credito).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}).`);
      return;
    }

    setSalvando(true);
    try {
      const form = new FormData(e.currentTarget);
      const payload: any = {
        cliente_id: clienteId,
        conta_id: contaId,
        valor_emprestado: Number(valorEmprestado),
        valor_total_a_pagar: Number(valorTotal),
        data_inicio: dataInicio,
        data_vencimento: dataVencimento,
        observacoes: String(form.get("observacoes") ?? "").trim() || null,
        status: "em_dia",
        parcelado,
        periodicidade: parcelado ? periodicidade : null,
        numero_parcelas: parcelado ? Number(numeroParcelas) : null,
      };

      const { data: criado, error } = await supabase.from("emprestimos").insert(payload).select("id").single();
      if (error) throw new Error(error.message);

      // Movimentação de saída
      const { error: errMov } = await supabase.from("movimentacoes").insert({
        conta_id: contaId,
        emprestimo_id: criado.id,
        tipo: "saida",
        categoria: "emprestimo",
        categoria_id: categoriaId,
        valor: Number(valorEmprestado),
        descricao: "Empréstimo concedido",
        data_movimentacao: dataInicio,
      });
      if (errMov) throw new Error("Empréstimo criado, mas erro na movimentação: " + errMov.message);

      // Gerar parcelas (via RPC)
      if (parcelado) {
        const { error: errParc } = await supabase.rpc("gerar_parcelas", {
          p_emprestimo_id: criado.id,
          p_valor_total: Number(valorTotal),
          p_numero: Number(numeroParcelas),
          p_periodicidade: periodicidade,
          p_data_inicio: dataInicio,
        });
        if (errParc) throw new Error("Empréstimo criado, mas erro ao gerar parcelas: " + errParc.message);
      }

      router.push(`/emprestimos/${criado.id}`);
      router.refresh();
    } catch (err: any) {
      setErro(err.message ?? "Erro ao salvar.");
    } finally {
      setSalvando(false);
    }
  }

  const fmt = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div>
      <Link href="/emprestimos" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4">
        <ArrowLeft size={16} /> Voltar para Empréstimos
      </Link>

      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Novo Empréstimo</h2>
        <p className="text-sm text-slate-500 mt-0.5">Preencha os dados do empréstimo</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardBody className="space-y-4">
              <h3 className="font-semibold text-slate-900">Dados do empréstimo</h3>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Cliente *</label>
                <select value={clienteId} onChange={(e) => setClienteId(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Selecione...</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id} disabled={c.status_analise !== "aprovado"}>
                      {c.nome} — {c.status_analise === "aprovado" ? `Limite ${c.limite_credito ? fmt(Number(c.limite_credito)) : "—"}` : c.status_analise === "em_analise" ? "(em análise)" : "(reprovado)"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Conta de saída *</label>
                  <select value={contaId} onChange={(e) => setContaId(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Selecione...</option>
                    {contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Categoria da saída *</label>
                  <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Selecione...</option>
                    {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Valor emprestado (R$) *</label>
                  <input type="number" step="0.01" required value={valorEmprestado} onChange={(e) => setValorEmprestado(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Valor total a pagar (R$) *</label>
                  <input type="number" step="0.01" required value={valorTotal} onChange={(e) => setValorTotal(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Data de início *</label>
                  <input type="date" required value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Prazo (1ª parcela / total)</label>
                  <select value={prazoDias} onChange={(e) => setPrazoDias(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" disabled={parcelado}>
                    <option value="7">7 dias</option>
                    <option value="15">15 dias</option>
                    <option value="30">30 dias</option>
                    <option value="45">45 dias</option>
                    <option value="60">60 dias</option>
                    <option value="90">90 dias</option>
                    <option value="personalizado">Personalizado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Vencimento *</label>
                  <input type="date" required value={dataVencimento} onChange={(e) => { setDataVencimento(e.target.value); setPrazoDias("personalizado"); }} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" disabled={parcelado} />
                </div>
              </div>

              {/* Parcelamento */}
              <div className="border rounded-lg p-3 bg-slate-50 space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                  <input type="checkbox" checked={parcelado} onChange={(e) => setParcelado(e.target.checked)} className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                  <Layers size={16} /> Empréstimo parcelado
                </label>

                {parcelado && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Número de parcelas *</label>
                      <input type="number" min={2} max={48} value={numeroParcelas} onChange={(e) => setNumeroParcelas(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Periodicidade *</label>
                      <select value={periodicidade} onChange={(e) => setPeriodicidade(e.target.value as any)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                        <option value="mensal">Mensal</option>
                        <option value="semanal">Semanal</option>
                      </select>
                    </div>
                    {previewParcelas.length > 0 && (
                      <div className="md:col-span-2">
                        <p className="text-xs font-medium text-slate-700 mb-2">
                          Preview das parcelas ({previewParcelas.length}x)
                        </p>
                        <div className="max-h-48 overflow-y-auto border rounded-lg bg-white">
                          <table className="w-full text-xs">
                            <thead className="bg-slate-50 text-left text-slate-500 uppercase tracking-wide sticky top-0">
                              <tr>
                                <th className="px-3 py-2 font-medium">#</th>
                                <th className="px-3 py-2 font-medium">Vencimento</th>
                                <th className="px-3 py-2 font-medium text-right">Valor</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {previewParcelas.map((p) => (
                                <tr key={p.numero}>
                                  <td className="px-3 py-1.5 text-slate-600">{p.numero}</td>
                                  <td className="px-3 py-1.5 text-slate-800">{new Date(p.vencimento + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                                  <td className="px-3 py-1.5 text-right font-mono text-slate-800">{fmt(p.valor)}</td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot className="bg-slate-50">
                              <tr>
                                <td colSpan={2} className="px-3 py-2 text-right text-slate-600 font-medium">Total</td>
                                <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">{fmt(previewParcelas.reduce((s, p) => s + p.valor, 0))}</td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          * A última parcela absorve a diferença de centavos para fechar o total.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
                <textarea name="observacoes" rows={3} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>

              {erro && <p className="text-sm text-red-600">{erro}</p>}

              <div className="flex gap-2">
                <Botao type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Botao>
                <Botao variante="secundario" onClick={() => router.push("/emprestimos")}>Cancelar</Botao>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          {clienteSel && (
            <Card>
              <CardBody className="text-sm space-y-1">
                <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><Wallet size={16} /> Cliente</h3>
                <p className="font-medium text-slate-800">{clienteSel.nome}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge cor={clienteSel.status_analise === "aprovado" ? "green" : clienteSel.status_analise === "em_analise" ? "yellow" : "red"}>
                    {clienteSel.status_analise === "aprovado" ? "Aprovado" : clienteSel.status_analise === "em_analise" ? "Em análise" : "Reprovado"}
                  </Badge>
                </div>
                <p className="text-slate-500 mt-2">Limite de crédito</p>
                <p className="text-lg font-bold text-slate-900">{clienteSel.limite_credito ? fmt(Number(clienteSel.limite_credito)) : "—"}</p>
                {clienteSel.status_analise !== "aprovado" && (
                  <div className="flex items-center gap-1 text-xs text-red-700 bg-red-50 p-2 rounded mt-2">
                    <AlertTriangle size={14} /> Cliente não aprovado
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          <Card>
            <CardBody className="text-sm space-y-2">
              <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><Percent size={16} /> Resumo</h3>
              <div className="flex justify-between"><span className="text-slate-500">Juros embutidos</span><span className="font-mono font-medium">{fmt(jurosCalculados)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Percentual</span><span className="font-mono">{percentual}%</span></div>
              <div className="flex justify-between border-t pt-2"><span className="text-slate-500 flex items-center gap-1"><Clock size={14} /> Juros de atraso</span><span className="font-mono">{fmt(jurosDia)}/dia</span></div>
            </CardBody>
          </Card>
        </div>
      </form>
    </div>
  );
}



