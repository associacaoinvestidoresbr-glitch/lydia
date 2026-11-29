"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Anexo = {
  id: string;
  nome_arquivo: string;
  url: string;
  criado_em: string;
};

export default function AnexosCliente({
  clienteId,
  anexosIniciais,
}: {
  clienteId: string;
  anexosIniciais: Anexo[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErro(null);
    setEnviando(true);

    const ext = file.name.split(".").pop() ?? "bin";
    const path = `clientes/${clienteId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: errUp } = await supabase.storage.from("anexos").upload(path, file);
    if (errUp) {
      setErro("Erro ao enviar: " + errUp.message);
      setEnviando(false);
      return;
    }

    const { data: pub } = supabase.storage.from("anexos").getPublicUrl(path);

    const { error: errDb } = await supabase.from("anexos").insert({
      entidade: "cliente",
      entidade_id: clienteId,
      nome_arquivo: file.name,
      url: pub.publicUrl,
    });

    setEnviando(false);
    if (errDb) {
      setErro("Erro ao registrar: " + errDb.message);
      return;
    }

    e.target.value = "";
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
      <h3 className="font-semibold mb-3">Anexos ({anexosIniciais.length})</h3>

      <div className="mb-3">
        <input type="file" onChange={onUpload} disabled={enviando} className="text-sm" />
        {enviando && <span className="text-xs text-slate-500 ml-2">Enviando...</span>}
        {erro && <p className="text-sm text-red-600 mt-1">{erro}</p>}
      </div>

      {anexosIniciais.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhum anexo.</p>
      ) : (
        <ul className="divide-y text-sm">
          {anexosIniciais.map((a) => (
            <li key={a.id} className="py-2 flex items-center justify-between gap-2">
              <a href={a.url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate">
                {a.nome_arquivo}
              </a>
              <button
                onClick={() => remover(a.id)}
                disabled={pending}
                className="text-xs text-red-600 hover:underline disabled:opacity-50"
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
