"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { criarMovimentacao } from "@/lib/actions/movimentacoes";

type Emprestimo = { id: string; rotulo: string };
type Categoria = { id: string; nome: string };

export default function NovaMovimentacaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [contaId, setContaId] = useState<string>("");
  const [emprestimos, setEmprestimos] = useState<Emprestimo[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [tipo, setTipo] = useState<"entrada" | "saida">("saida");
  const [categoriaId, setCategoriaId] = useState("");
  const [repetirMeses, setRepetirMeses] = useState("1");
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    params.then((p) => setContaId(p.id));
  }, [params]);

  useEffect(() => {
    async function carregarEmprestimos() {
      const { data } = await supabase
        .from("emprestimos")
        .select("id, valor_total_a_pagar, clientes ( nome )")
        .in("status", ["em_dia", "atrasado", "renegociado"])
        .order("criado_em", { ascending: false });
      setEmprestimos(
        (data ?? []).map((e: any) => ({
          id: e.id,
          rotulo: `${e.clientes?.nome ?? "Cliente"} — ${Number(e.valor_total_a_pagar).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`,
        }))
      );
    }
    carregarEmprestimos();
  }, [supabase]);

  useEffect(() => {
    async function carregarCategorias() {
      const { data } = await supabase
        .from("categorias")
        .select("id, nome")
        .eq("tipo", tipo)
        .eq("ativo", true)
        .order("nome");
      setCategorias(data ?? []);
      setCategoriaId("");
    }
    carregarCategorias();
  }, [tipo, supabase]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);

    if (!categoriaId) {
      setErro("Selecione uma categoria.");
      return;
    }

    const form = new FormData(e.currentTarget);
    const payload = {
      conta_id: contaId,
      emprestimo_id: String(form.get("emprestimo_id") ?? "") || null,
      tipo,
      categoria: "outros",
      categoria_id: categoriaId,
      valor: Number(form.get("valor") ?? 0),
      descricao: String(form.get("descricao") ?? "").trim(),
      data_movimentacao: String(form.get("data_movimentacao") ?? new Date().toISOString().slice(0, 10)),
      repetir_meses: tipo === "saida" ? Number(repetirMeses) || 1 : 1,
    } as any;

    startTransition(async () => {
      const res = await criarMovimentacao(payload);
      if (!res.ok) {
        setErro(res.erro ?? "Erro ao salvar.");
        return;
      }
      router.push(`/contas/${contaId}`);
      router.refresh();
    });
  }

  const hoje = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Nova Movimentação</h2>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 max-w-2xl space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Tipo *</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setTipo("entrada")} className={`px-4 py-2 rounded text-sm border ${tipo === "entrada" ? "bg-green-600 text-white border-green-600" : ""}`}>Entrada</button>
            <button type="button" onClick={() => setTipo("saida")} className={`px-4 py-2 rounded text-sm border ${tipo === "saida" ? "bg-red-600 text-white border-red-600" : ""}`}>Saída</button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Categoria *</label>
          <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} required className="w-full border rounded px-3 py-2 text-sm">
            <option value="">Selecione...</option>
            {categorias.map((c) => (<option key={c.id} value={c.id}>{c.nome}</option>))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Valor (R$) *</label>
          <input name="valor" type="number" step="0.01" required className="w-full border rounded px-3 py-2 text-sm" />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Data *</label>
          <input name="data_movimentacao" type="date" required defaultValue={hoje} className="w-full border rounded px-3 py-2 text-sm" />
        </div>

        {tipo === "saida" && (
          <div className="border rounded p-3 bg-slate-50">
            <label className="block text-sm font-medium mb-1">Repetir esta despesa?</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={60}
                value={repetirMeses}
                onChange={(e) => setRepetirMeses(e.target.value)}
                className="w-20 border rounded px-2 py-1 text-sm"
              />
              <span className="text-sm text-slate-600">mês(es)</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {Number(repetirMeses) > 1
                ? `Serão criadas ${repetirMeses} movimentações, uma por mês, na mesma data.`
                : "Será criada apenas 1 movimentação."}
            </p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Empréstimo (opcional)</label>
          <select name="emprestimo_id" className="w-full border rounded px-3 py-2 text-sm" defaultValue="">
            <option value="">— Nenhum —</option>
            {emprestimos.map((e) => (<option key={e.id} value={e.id}>{e.rotulo}</option>))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Descrição</label>
          <textarea name="descricao" rows={2} className="w-full border rounded px-3 py-2 text-sm" />
        </div>

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <div className="flex gap-2">
          <button type="submit" disabled={pending} className="bg-slate-900 text-white px-4 py-2 rounded hover:bg-slate-700 disabled:opacity-50">
            {pending ? "Salvando..." : "Salvar"}
          </button>
          <button type="button" onClick={() => router.push(`/contas/${contaId}`)} className="px-4 py-2 rounded border">Cancelar</button>
        </div>
      </form>
    </div>
  );
}
