import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import AnexosGenerico from "../../../../anexos-generico";
import { getPerfilUsuario } from "@/lib/perfil";

export const instant = false;

const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function MovimentacaoDetalhePage({
  params,
}: {
  params: Promise<{ id: string; movId: string }>;
}) {
  const { id, movId } = await params;
  const supabase = await createClient();

  const perfil = await getPerfilUsuario();
  const podeEditar = perfil?.papel === "administrador";

  const { data: mov } = await supabase
    .from("movimentacoes")
    .select(`
      id, tipo, valor, descricao, data_movimentacao, criado_em,
      categorias ( nome ),
      emprestimos ( id )
    `)
    .eq("id", movId)
    .single();

  if (!mov) notFound();

  const { data: anexos } = await supabase
    .from("anexos")
    .select("id, nome_arquivo, descricao, url, criado_em")
    .eq("entidade", "movimentacao")
    .eq("entidade_id", movId)
    .order("criado_em", { ascending: false });

  return (
    <div>
      <Link href={`/contas/${id}`} className="text-sm text-blue-600 hover:underline">
        ← Voltar para o extrato
      </Link>

      <h2 className="text-2xl font-bold mt-2 mb-6">Movimentação</h2>

      <div className="bg-white rounded-lg shadow p-4 text-sm space-y-2 mb-6">
        <Linha label="Data" valor={mov.data_movimentacao} />
        <Linha label="Tipo" valor={mov.tipo === "entrada" ? "Entrada" : "Saída"} />
        <Linha label="Valor" valor={fmt(Number(mov.valor))} />
        <Linha label="Categoria" valor={(mov as any).categorias?.nome ?? "—"} />
        <Linha label="Descrição" valor={mov.descricao} />
        <Linha
          label="Empréstimo"
          valor={(mov as any).emprestimos?.id ? "Vinculado" : "—"}
        />
      </div>

      <AnexosGenerico
        entidade="movimentacao"
        entidadeId={movId}
        anexosIniciais={anexos ?? []}
        titulo="Comprovantes"
        podeEditar={podeEditar}
      />
    </div>
  );
}

function Linha({ label, valor }: { label: string; valor: string | null }) {
  return (
    <div className="flex border-b last:border-0 py-2">
      <span className="w-40 text-slate-500">{label}</span>
      <span className="flex-1">{valor || "—"}</span>
    </div>
  );
}




