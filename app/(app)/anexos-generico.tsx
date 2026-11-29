"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Anexo = {
  id: string;
  nome_arquivo: string;
  descricao: string | null;
  url: string;
  criado_em: string;
};

type Entidade = "cliente" | "emprestimo" | "movimentacao";

const OPCOES: Record<Entidade, string[]> = {
  cliente: [
    "Holerite atualizado",
    "Comprovante de residência",
    "Documento (frente)",
    "Documento (verso)",
    "Foto segurando documento",
    "Carteira de trabalho digital",
    "Outro",
  ],
  emprestimo: [
    "Contrato assinado",
    "Promissória",
    "Comprovante de entrega do dinheiro",
    "Garantia/Penhora",
    "Outro",
  ],
  movimentacao: [
    "Comprovante de pagamento",
    "Comprovante de transferência",
    "Recibo",
    "Nota fiscal",
    "Outro",
  ],
};

export default function AnexosGenerico({
  entidade,
  entidadeId,
  anexosIniciais,
  titulo = "Anexos",
  podeEditar = true,
}: {
  entidade: Entidade;
  entidadeId: string;
  anexosIniciais: Anexo[];
  titulo?: string;
  podeEditar?: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [opcao, setOpcao] = useState("");
  const [descricaoOutro, setDescricaoOutro] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [pending, startTransition] = useTransition();

  const opcoes = OPCOES[entidade];
  const precisaTexto = opcao === "Outro";

  function onArquivoChange(e: React.ChangeEvent<HTMLInputElement>) {
    setArquivo(e.target.files?.[0] ?? null);
  }

  async function onUpload() {
    if (!arquivo) { setErro("Selecione um arquivo."); return; }
    if (!opcao) { setErro("Escolha o tipo de anexo."); return; }
    if (precisaTexto && !descricaoOutro.trim()) { setErro("Descreva o anexo (campo 'Outro')."); return; }

    setErro(null);
    setEnviando(true);
    const descricaoFinal = precisaTexto ? descricaoOutro.trim() : opcao;
    const ext = arquivo.name.split(".").pop() ?? "bin";
    const path = `${entidade}s/${entidadeId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: errUp } = await supabase.storage.from("anexos").upload(path, arquivo);
    if (errUp) { setErro("Erro ao enviar: " + errUp.message); setEnviando(false); return; }

    const { data: pub } = supabase.storage.from("anexos").getPublicUrl(path);

    const { error: errDb } = await supabase.from("anexos").insert({
      entidade,
      entidade_id: entidadeId,
      nome_arquivo: arquivo.name,
      descricao: descricaoFinal,
      url: pub.publicUrl,
    });

    setEnviando(false);
    if (errDb) { setErro("Erro ao registrar: " + errDb.message); return; }

    setArquivo(null);
    setOpcao("");
    setDescricaoOutro("");
    const input = document.getElementById(`file-${entidade}-${entidadeId}`) as HTMLInputElement | null;
    if (input) input.value = "";
    startTransition(() => router.refresh());
  }

  async function remover(id: string) {
    if (!confirm("Remover este anexo?")) return;
    startTransition(async () => {
      await supabase.from("anexos").delete().eq("id", id);
      router.refresh();
    });
  }

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="font-semibold mb-3">{titulo} ({anexosIniciais.length})</h3>

      {podeEditar && (
        <div className="mb-4 p-3 border rounded bg-slate-50 space-y-2">
          <div>
            <label className="block text-xs text-slate-600 mb-1">Tipo de anexo *</label>
            <select value={opcao} onChange={(e) => setOpcao(e.target.value)} className="w-full border rounded px-3 py-2 text-sm">
              <option value="">Selecione...</option>
              {opcoes.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          {precisaTexto && (
            <div>
              <label className="block text-xs text-slate-600 mb-1">Descreva o anexo *</label>
              <input value={descricaoOutro} onChange={(e) => setDescricaoOutro(e.target.value)} className="w-full border rounded px-3 py-2 text-sm" />
            </div>
          )}
          <div className="flex flex-wrap gap-2 items-center">
            <input id={`file-${entidade}-${entidadeId}`} type="file" onChange={onArquivoChange} disabled={enviando} className="text-sm" />
            <button onClick={onUpload} disabled={enviando || !arquivo || !opcao} className="bg-slate-900 text-white px-4 py-2 rounded text-sm disabled:opacity-50">
              {enviando ? "Enviando..." : "Enviar"}
            </button>
          </div>
          {erro && <p className="text-sm text-red-600">{erro}</p>}
        </div>
      )}

      {anexosIniciais.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhum anexo.</p>
      ) : (
        <ul className="divide-y text-sm">
          {anexosIniciais.map((a) => (
            <li key={a.id} className="py-2 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-slate-800">{a.descricao || a.nome_arquivo}</p>
                <a href={a.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline truncate block">{a.nome_arquivo}</a>
                <p className="text-xs text-slate-400">{new Date(a.criado_em).toLocaleString("pt-BR")}</p>
              </div>
              {podeEditar && (
                <button onClick={() => remover(a.id)} className="text-xs text-red-600 hover:underline disabled:opacity-50 shrink-0" disabled={pending}>Remover</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
