import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import AnexosGenerico from "../../anexos-generico";
import AnaliseCliente from "./analise";
import { Card, CardBody, Badge, BotaoLink } from "@/components/ui";
import { ArrowLeft, MapPin, User, Phone, Wallet, Building2, ShieldAlert, Clock } from "lucide-react";
import { getPerfilUsuario } from "@/lib/perfil";

export const instant = false;

const fmt = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const RENDA_LABEL: Record<string, string> = { clt: "CLT (fixa)", autonomo: "Autônomo", mei: "MEI", servidor_publico: "Servidor público", outro: "Outro" };
const RISCO_LABEL: Record<string, string> = { novo_analisando: "Cliente Novo (Analisando)", baixo: "Baixo Risco (Renda Alta)", medio: "Médio Risco (Estável)", alto: "Alto Risco (Renda baixa ou comprometida)" };
const RISCO_COR: Record<string, string> = { novo_analisando: "blue", baixo: "green", medio: "yellow", alto: "red" };

export default async function ClienteDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const perfil = await getPerfilUsuario();
  const podeEditar = perfil?.papel === "administrador";

  const { data: cliente } = await supabase.from("clientes").select("*").eq("id", id).single();
  if (!cliente) notFound();

  const { data: referencias } = await supabase.from("clientes_referencias").select("id, parentesco, nome, telefone").eq("cliente_id", id).order("criado_em");
  const { data: anexos } = await supabase.from("anexos").select("id, nome_arquivo, descricao, url, criado_em").eq("entidade", "cliente").eq("entidade_id", id).order("criado_em", { ascending: false });
  const { data: historico } = await supabase.from("historico_cliente").select("id, tipo, descricao, criado_em").eq("cliente_id", id).order("criado_em", { ascending: false });

  let aprovadoPorNome: string | null = null;
  if (cliente.aprovado_por) {
    const { data: perfilAprov } = await supabase.from("perfis").select("nome").eq("id", cliente.aprovado_por).single();
    aprovadoPorNome = perfilAprov?.nome ?? null;
  }

  const { data: analisesRaw } = await supabase.from("analises_credito").select("id, decisao, limite, parecer, criado_em, usuario_id").eq("cliente_id", id).order("criado_em", { ascending: false });
  const idsAnalistas = Array.from(new Set((analisesRaw ?? []).map((a) => a.usuario_id).filter(Boolean))) as string[];
  let mapaAnalistas: Record<string, string> = {};
  if (idsAnalistas.length > 0) {
    const { data: perfisA } = await supabase.from("perfis").select("id, nome").in("id", idsAnalistas);
    mapaAnalistas = Object.fromEntries((perfisA ?? []).map((p) => [p.id, p.nome ?? ""]));
  }
  const analises = (analisesRaw ?? []).map((a) => ({
    id: a.id, decisao: a.decisao, limite: a.limite, parecer: a.parecer, criado_em: a.criado_em,
    usuario_nome: a.usuario_id ? (mapaAnalistas[a.usuario_id] ?? null) : null,
  }));

  const tipos: string[] = cliente.tipos_cliente ?? [];

  return (
    <div>
      <Link href="/clientes" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4">
        <ArrowLeft size={16} /> Voltar para Clientes
      </Link>

      <div className="flex items-center gap-4 mb-6">
        <div className="w-20 h-20 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center text-slate-500 text-xl shrink-0">
          {cliente.foto_url ? <img src={cliente.foto_url} alt={cliente.nome} className="w-full h-full object-cover" /> : cliente.nome.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-900">{cliente.nome}</h2>
            {podeEditar && <BotaoLink href={`/clientes/${id}/editar`} variante="secundario">Editar</BotaoLink>}
          </div>
          <div className="flex flex-wrap gap-1 mt-1">
            {tipos.map((t) => <Badge key={t} cor="slate">{t.charAt(0).toUpperCase() + t.slice(1)}</Badge>)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Card>
          <CardBody className="space-y-2 text-sm">
            <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><User size={16} /> Dados básicos</h3>
            <Linha label="CPF" valor={cliente.cpf} />
            <Linha label="CNPJ" valor={cliente.cnpj} />
            <Linha label="Telefone" valor={cliente.telefone} />
            <Linha label="Nascimento" valor={cliente.data_nascimento} />
            <Linha label="Ramo de atividade" valor={cliente.ramo_atividade} />
            <div className="flex border-b last:border-0 py-2 items-center">
              <span className="w-40 text-slate-500">Classificação de risco</span>
              <span className="flex-1">
                <Badge cor={RISCO_COR[cliente.classificacao_risco ?? "novo_analisando"] ?? "slate"}>
                  {RISCO_LABEL[cliente.classificacao_risco ?? "novo_analisando"] ?? "—"}
                </Badge>
              </span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-2 text-sm">
            <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><Wallet size={16} /> Renda</h3>
            <Linha label="Tipo de renda" valor={cliente.tipo_renda ? RENDA_LABEL[cliente.tipo_renda] ?? cliente.tipo_renda : null} />
            <Linha label="Renda mensal" valor={cliente.renda_mensal ? fmt(Number(cliente.renda_mensal)) : null} />
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-2 text-sm">
            <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><MapPin size={16} /> Endereço</h3>
            <Linha label="CEP" valor={cliente.cep} />
            <Linha label="Rua" valor={cliente.rua} />
            <Linha label="Número" valor={cliente.numero} />
            <Linha label="Complemento" valor={cliente.complemento} />
            <Linha label="Bairro" valor={cliente.bairro} />
            <Linha label="Cidade" valor={cliente.cidade} />
            <Linha label="Estado" valor={cliente.estado} />
            {cliente.residencia_maps_url && (
              <a href={cliente.residencia_maps_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 hover:underline text-xs mt-1">
                <MapPin size={12} /> Ver localização no Maps
              </a>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-2 text-sm">
            <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><Building2 size={16} /> Trabalho / Serviço</h3>
            <Linha label="Local" valor={cliente.trabalho_local} />
            {cliente.trabalho_maps_url && (
              <a href={cliente.trabalho_maps_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 hover:underline text-xs mt-1">
                <MapPin size={12} /> Ver localização no Maps
              </a>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="mb-4">
        <CardBody className="text-sm">
          <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><Phone size={16} /> Referências</h3>
          {(!referencias || referencias.length === 0) ? (
            <p className="text-slate-500">Nenhuma referência cadastrada.</p>
          ) : (
            <ul className="divide-y">
              {referencias.map((r) => (
                <li key={r.id} className="py-2 flex justify-between">
                  <span className="text-slate-700"><strong>{r.parentesco}</strong> — {r.nome}</span>
                  <span className="text-slate-500 font-mono">{r.telefone}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card className="mb-4">
        <CardBody className="text-sm">
          <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><ShieldAlert size={16} /> Dados bancários</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <Linha label="Chave PIX" valor={cliente.pix_chave} />
            <Linha label="Tipo da chave" valor={cliente.pix_tipo} />
            <Linha label="Banco" valor={cliente.banco} />
            <Linha label="Agência" valor={cliente.agencia} />
            <Linha label="Conta" valor={cliente.conta} />
            <Linha label="Tipo de conta" valor={cliente.tipo_conta} />
            <Linha label="Titular" valor={cliente.titular} />
          </div>
        </CardBody>
      </Card>

      {cliente.observacoes && (
        <Card className="mb-4">
          <CardBody className="text-sm">
            <h3 className="font-semibold text-slate-900 mb-2">Observações</h3>
            <p className="text-slate-700 whitespace-pre-wrap">{cliente.observacoes}</p>
          </CardBody>
        </Card>
      )}

      {podeEditar && (
        <AnaliseCliente
          clienteId={id}
          statusAtual={cliente.status_analise ?? "em_analise"}
          limiteAtual={cliente.limite_credito ? Number(cliente.limite_credito) : null}
          dataAnalise={cliente.data_analise ?? null}
          aprovadoPorNome={aprovadoPorNome}
          observacao={cliente.observacao_analise ?? null}
          dataLimite={cliente.data_limite_analise ?? null}
          analises={analises}
        />
      )}

      <Card className="mb-4">
        <CardBody className="text-sm">
          <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><Clock size={16} /> Histórico do cadastro</h3>
          {(!historico || historico.length === 0) ? (
            <p className="text-slate-500">Nenhuma alteração registrada.</p>
          ) : (
            <ul className="space-y-2">
              {historico.map((h) => (
                <li key={h.id} className="flex gap-3 border-b last:border-0 pb-2 last:pb-0">
                  <span className="w-40 text-slate-500 shrink-0">{new Date(h.criado_em).toLocaleString("pt-BR")}</span>
                  <span className="text-slate-700">{h.descricao}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <AnexosGenerico entidade="cliente" entidadeId={id} anexosIniciais={anexos ?? []} titulo="Anexos do cliente" podeEditar={podeEditar} />
    </div>
  );
}

function Linha({ label, valor }: { label: string; valor: string | null }) {
  return (
    <div className="flex border-b last:border-0 py-2">
      <span className="w-40 text-slate-500">{label}</span>
      <span className="flex-1 text-slate-800">{valor || "—"}</span>
    </div>
  );
}
