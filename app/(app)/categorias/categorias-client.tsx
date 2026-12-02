"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Categoria = {
  id: string;
  nome: string;
  tipo: "entrada" | "saida";
  ativo: boolean;
  criado_em: string;
};

export default function CategoriasClient({
  categoriasIniciais,
  podeEditar = true,
}: {
  categoriasIniciais: Categoria[];
  podeEditar?: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<"entrada" | "saida">("saida");
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!nome.trim()) {
      setErro("Informe o nome.");
      return;
    }

    startTransition(async () => {
      const { error } = await supabase.from("categorias").insert({
        nome: nome.trim(),
        tipo,
      });
      if (error) {
        setErro(error.message);
        return;
      }
      setNome("");
      router.refresh();
    });
  }

  async function alternarAtivo(id: string, ativoAtual: boolean) {
    startTransition(async () => {
      await supabase.from("categorias").update({ ativo: !ativoAtual }).eq("id", id);
      router.refresh();
    });
  }

  const entradas = categoriasIniciais.filter((c) => c.tipo === "entrada");
  const saidas = categoriasIniciais.filter((c) => c.tipo === "saida");

  return (
    <div className="space-y-6">
      {podeEditar && (
      <form onSubmit={adicionar} className="bg-white rounded-lg shadow p-4 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium mb-1">Nome da categoria</label>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm"
            placeholder="Ex.: Salário funcionário"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Tipo</label>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as "entrada" | "saida")}
            className="border rounded px-3 py-2 text-sm"
          >
            <option value="saida">Saída</option>
            <option value="entrada">Entrada</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="bg-slate-900 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
        >
          {pending ? "..." : "Adicionar"}
        </button>
      </form>
      )}

      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Secao titulo="Entradas" lista={entradas} onToggle={alternarAtivo} podeEditar={podeEditar} />
        <Secao titulo="Saídas" lista={saidas} onToggle={alternarAtivo} podeEditar={podeEditar} />
      </div>
    </div>
  );
}

function Secao({ titulo, lista, onToggle, podeEditar }: {
  titulo: string;
  lista: Categoria[];
  onToggle: (id: string, ativoAtual: boolean) => void;
  podeEditar: boolean;
}) {

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <h3 className="font-semibold px-4 py-3 bg-slate-50 border-b">{titulo} ({lista.length})</h3>
      {lista.length === 0 ? (
        <p className="p-4 text-sm text-slate-500">Nenhuma categoria.</p>
      ) : (
        <ul className="divide-y">
          {lista.map((c) => (
            <li key={c.id} className="px-4 py-2 flex items-center justify-between text-sm">
              <span className={c.ativo ? "" : "text-slate-400 line-through"}>{c.nome}</span>
              {podeEditar && (
                <button
                  onClick={() => onToggle(c.id, c.ativo)}
                  className="text-xs text-blue-600 hover:underline"
                >
                  {c.ativo ? "Desativar" : "Reativar"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


