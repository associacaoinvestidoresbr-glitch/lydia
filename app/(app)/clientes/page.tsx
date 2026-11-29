import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BotaoLink } from "@/components/ui";
import { UserPlus } from "lucide-react";
import ClientesTabs from "./clientes-tabs";
import { getPerfilUsuario } from "@/lib/perfil";

export const instant = false;

export default async function ClientesPage() {
  const supabase = await createClient();
  const perfil = await getPerfilUsuario();
  const podeEditar = perfil?.papel === "administrador";

  const { data: clientes } = await supabase
    .from("clientes")
    .select("id, nome, cpf, telefone, foto_url, criado_em, status_analise, data_limite_analise, limite_credito")
    .order("nome");

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Clientes</h2>
          <p className="text-sm text-slate-500 mt-0.5">{clientes?.length ?? 0} cliente(s) cadastrado(s)</p>
        </div>
        {podeEditar && (
          <BotaoLink href="/clientes/novo">
            <UserPlus size={16} /> Novo Cliente
          </BotaoLink>
        )}
      </div>

      <ClientesTabs clientes={clientes ?? []} podeEditar={podeEditar} />
    </div>
  );
}
