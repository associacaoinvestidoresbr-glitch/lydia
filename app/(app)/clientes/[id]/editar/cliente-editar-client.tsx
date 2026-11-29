"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, Botao, Input } from "@/components/ui";
import { ArrowLeft, Plus, Trash2, ExternalLink, MapPin } from "lucide-react";
import {
  mascaraCPF, validaCPF,
  mascaraCNPJ, validaCNPJ,
  mascaraTelefone, validaTelefone,
  mascaraCEP, buscarCEP,
} from "@/lib/validacao";

type Referencia = { parentesco: string; nome: string; telefone: string };

const TIPOS = [
  { valor: "consumidor", label: "Consumidor" },
  { valor: "fornecedor", label: "Fornecedor" },
  { valor: "colaborador", label: "Colaborador" },
  { valor: "parceiro", label: "Parceiro" },
];

const PARENTESCOS = ["Mãe", "Pai", "Irmão/Irmã", "Primo/Prima", "Tio/Tia", "Amigo/Amiga", "Outro"];
const RAMOS = ["Rede de supermercados","Construção civil","Varejo","Saúde","Alimentação","Educação","Transporte","Serviços","Indústria","Tecnologia","Outro"];
const RISCOS = [
  { valor: "novo_analisando", label: "Cliente Novo (Analisando)" },
  { valor: "baixo", label: "Baixo Risco (Renda Alta)" },
  { valor: "medio", label: "Médio Risco (Estável)" },
  { valor: "alto", label: "Alto Risco (Renda baixa ou comprometida)" },
];

export default function ClienteEditarClient({
  cliente,
  referenciasIniciais,
}: {
  cliente: any;
  referenciasIniciais: Referencia[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [tipos, setTipos] = useState<string[]>(cliente.tipos_cliente ?? ["consumidor"]);
  const [cpf, setCpf] = useState(cliente.cpf ?? "");
  const [cnpj, setCnpj] = useState(cliente.cnpj ?? "");
  const [telefone, setTelefone] = useState(cliente.telefone ?? "");
  const [cep, setCep] = useState(cliente.cep ?? "");
  const [rua, setRua] = useState(cliente.rua ?? "");
  const [bairro, setBairro] = useState(cliente.bairro ?? "");
  const [cidade, setCidade] = useState(cliente.cidade ?? "");
  const [estado, setEstado] = useState(cliente.estado ?? "");
  const [residenciaMaps, setResidenciaMaps] = useState(cliente.residencia_maps_url ?? "");
  const [trabalhoMaps, setTrabalhoMaps] = useState(cliente.trabalho_maps_url ?? "");
  const [referencias, setReferencias] = useState<Referencia[]>(
    referenciasIniciais.length > 0 ? referenciasIniciais : [{ parentesco: "", nome: "", telefone: "" }]
  );

  const isConsumidor = tipos.includes("consumidor");
  const isFornecedor = tipos.includes("fornecedor");

  function toggleTipo(v: string) {
    setTipos((p) => (p.includes(v) ? p.filter((t) => t !== v) : [...p, v]));
  }

  async function onCepChange(v: string) {
    const m = mascaraCEP(v);
    setCep(m);
    if (m.replace(/\D/g, "").length === 8) {
      const r = await buscarCEP(m);
      if (!r.erro) {
        setRua(r.rua ?? "");
        setBairro(r.bairro ?? "");
        setCidade(r.cidade ?? "");
        setEstado(r.estado ?? "");
      }
    }
  }

  function abrirMapsEndereco() {
    const numero = String(document.querySelector<HTMLInputElement>('input[name="numero"]')?.value ?? "");
    const partes = [rua, numero, bairro, cidade, estado].filter(Boolean);
    const q = encodeURIComponent(partes.join(", "));
    window.open(`https://www.google.com/maps/search/?api=1&query=${q}`, "_blank");
  }

  function addRef() { setReferencias((p) => [...p, { parentesco: "", nome: "", telefone: "" }]); }
  function removeRef(i: number) { setReferencias((p) => p.filter((_, idx) => idx !== i)); }
  function setRef(i: number, campo: keyof Referencia, valor: string) {
    setReferencias((p) => p.map((r, idx) => idx === i ? { ...r, [campo]: campo === "telefone" ? mascaraTelefone(valor) : valor } : r));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);

    if (tipos.length === 0) { setErro("Selecione pelo menos um tipo."); return; }

    if (isFornecedor) {
      if (!cnpj && !cpf) { setErro("Informe CNPJ (ou CPF)."); return; }
      if (cnpj && !validaCNPJ(cnpj)) { setErro("CNPJ inválido."); return; }
      if (cpf && !validaCPF(cpf)) { setErro("CPF inválido."); return; }
    } else {
      if (!cpf || !validaCPF(cpf)) { setErro("CPF inválido."); return; }
    }
    if (!validaTelefone(telefone)) { setErro("Telefone inválido."); return; }

    if (isConsumidor) {
      if (cep.replace(/\D/g, "").length !== 8) { setErro("CEP obrigatório."); return; }
      if (!rua || !bairro || !cidade || !estado) { setErro("Endereço completo obrigatório."); return; }
      const validas = referencias.filter((r) => r.parentesco && r.nome.trim() && r.telefone.replace(/\D/g, "").length === 11);
      if (validas.length < 2) { setErro("Adicione pelo menos 2 referências completas."); return; }
    }

    const form = new FormData(e.currentTarget);
    const pixChave = String(form.get("pix_chave") ?? "").trim();
    if (!pixChave) { setErro("Chave PIX obrigatória."); return; }

    setSalvando(true);
    try {
      const payload: any = {
        tipos_cliente: tipos,
        nome: String(form.get("nome") ?? "").trim(),
        cpf: cpf || null,
        cnpj: cnpj || null,
        telefone,
        cep: cep || null,
        rua: rua || null,
        numero: String(form.get("numero") ?? "").trim() || null,
        complemento: String(form.get("complemento") ?? "").trim() || null,
        bairro: bairro || null,
        cidade: cidade || null,
        estado: estado || null,
        residencia_maps_url: residenciaMaps || null,
        trabalho_local: String(form.get("trabalho_local") ?? "").trim() || null,
        trabalho_maps_url: trabalhoMaps || null,
        tipo_renda: isConsumidor ? (String(form.get("tipo_renda") ?? "") || null) : null,
        renda_mensal: isConsumidor ? (Number(form.get("renda_mensal") ?? 0) || null) : null,
        ramo_atividade: String(form.get("ramo_atividade") ?? "") || null,
        classificacao_risco: String(form.get("classificacao_risco") ?? "novo_analisando"),
        data_nascimento: String(form.get("data_nascimento") ?? "").trim() || null,
        observacoes: String(form.get("observacoes") ?? "").trim() || null,
        pix_chave: pixChave,
        pix_tipo: String(form.get("pix_tipo") ?? "") || null,
        banco: String(form.get("banco") ?? "").trim() || null,
        agencia: String(form.get("agencia") ?? "").trim() || null,
        conta: String(form.get("conta") ?? "").trim() || null,
        tipo_conta: String(form.get("tipo_conta") ?? "") || null,
        titular: String(form.get("titular") ?? "").trim() || null,
      };

      const { error } = await supabase.from("clientes").update(payload).eq("id", cliente.id);
      if (error) throw new Error(error.message);

      // Referências: apaga e recria
      await supabase.from("clientes_referencias").delete().eq("cliente_id", cliente.id);
      if (isConsumidor) {
        const refs = referencias.filter((r) => r.parentesco && r.nome.trim() && r.telefone);
        if (refs.length > 0) {
          const { error: errRef } = await supabase.from("clientes_referencias").insert(
            refs.map((r) => ({ cliente_id: cliente.id, parentesco: r.parentesco, nome: r.nome.trim(), telefone: r.telefone }))
          );
          if (errRef) throw new Error("Erro ao salvar referências: " + errRef.message);
        }
      }

      router.push(`/clientes/${cliente.id}`);
      router.refresh();
    } catch (err: any) {
      setErro(err.message ?? "Erro ao salvar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <Link href={`/clientes/${cliente.id}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4">
        <ArrowLeft size={16} /> Voltar para o cliente
      </Link>

      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Editar Cliente</h2>
        <p className="text-sm text-slate-500 mt-0.5">{cliente.nome}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-3xl">
        {/* Classificação */}
        <Card>
          <CardBody>
            <h3 className="font-semibold text-slate-900 mb-3">Classificação</h3>
            <div className="flex flex-wrap gap-4">
              {TIPOS.map((t) => (
                <label key={t.valor} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={tipos.includes(t.valor)} onChange={() => toggleTipo(t.valor)} className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                  {t.label}
                </label>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* Dados básicos */}
        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900">Dados básicos</h3>
            <Input label="Nome completo *" name="nome" required defaultValue={cliente.nome} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CPF {isFornecedor ? "" : "*"}</label>
                <input value={cpf} onChange={(e) => setCpf(mascaraCPF(e.target.value))} placeholder="000.000.000-00" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              {isFornecedor && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">CNPJ *</label>
                  <input value={cnpj} onChange={(e) => setCnpj(mascaraCNPJ(e.target.value))} placeholder="00.000.000/0000-00" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Telefone (celular) *</label>
                <input value={telefone} onChange={(e) => setTelefone(mascaraTelefone(e.target.value))} placeholder="(00) 00000-0000" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <Input label="Data de nascimento" name="data_nascimento" type="date" defaultValue={cliente.data_nascimento ?? ""} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Ramo de atividade</label>
                <select name="ramo_atividade" defaultValue={cliente.ramo_atividade ?? ""} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Selecione...</option>
                  {RAMOS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Classificação de risco</label>
                <select name="classificacao_risco" defaultValue={cliente.classificacao_risco ?? "novo_analisando"} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  {RISCOS.map((r) => <option key={r.valor} value={r.valor}>{r.label}</option>)}
                </select>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Endereço */}
        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900">Endereço</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CEP</label>
                <input value={cep} onChange={(e) => onCepChange(e.target.value)} placeholder="00000-000" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Rua</label>
                <input value={rua} onChange={(e) => setRua(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Número" name="numero" defaultValue={cliente.numero ?? ""} />
              <Input label="Complemento" name="complemento" defaultValue={cliente.complemento ?? ""} />
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Bairro</label>
                <input value={bairro} onChange={(e) => setBairro(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Cidade</label>
                <input value={cidade} onChange={(e) => setCidade(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Estado (UF)</label>
                <input value={estado} onChange={(e) => setEstado(e.target.value.toUpperCase().slice(0, 2))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Localização da residência (Maps)</label>
              <div className="flex gap-2 flex-wrap">
                <input value={residenciaMaps} onChange={(e) => setResidenciaMaps(e.target.value)} placeholder="Cole o link do Maps" className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                <Botao variante="secundario" onClick={abrirMapsEndereco}><ExternalLink size={16} /> Abrir Maps</Botao>
              </div>
              {residenciaMaps && (
                <a href={residenciaMaps} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 hover:underline mt-1 inline-block">
                  <MapPin size={12} className="inline" /> Abrir localização salva
                </a>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Trabalho */}
        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900">Trabalho / Serviço</h3>
            <Input label="Endereço do trabalho (texto livre)" name="trabalho_local" defaultValue={cliente.trabalho_local ?? ""} />
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Localização do trabalho (Maps)</label>
              <input value={trabalhoMaps} onChange={(e) => setTrabalhoMaps(e.target.value)} placeholder="Cole o link do Maps" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
          </CardBody>
        </Card>

        {/* Renda */}
        {isConsumidor && (
          <Card>
            <CardBody className="space-y-4">
              <h3 className="font-semibold text-slate-900">Renda</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de renda</label>
                  <select name="tipo_renda" defaultValue={cliente.tipo_renda ?? ""} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Selecione...</option>
                    <option value="clt">CLT (fixa)</option>
                    <option value="autonomo">Autônomo</option>
                    <option value="mei">MEI</option>
                    <option value="servidor_publico">Servidor público</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
                <Input label="Renda mensal (R$)" name="renda_mensal" type="number" step="0.01" defaultValue={cliente.renda_mensal ? String(cliente.renda_mensal) : ""} />
              </div>
            </CardBody>
          </Card>
        )}

        {/* Referências */}
        {isConsumidor && (
          <Card>
            <CardBody className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">Referências (mínimo 2)</h3>
                <button type="button" onClick={addRef} className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800">
                  <Plus size={16} /> Adicionar
                </button>
              </div>
              {referencias.map((r, i) => (
                <div key={i} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end border-b pb-3">
                  <div className="md:col-span-3">
                    <label className="block text-xs text-slate-600 mb-1">Parentesco</label>
                    <select value={r.parentesco} onChange={(e) => setRef(i, "parentesco", e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                      <option value="">Selecione...</option>
                      {PARENTESCOS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-5">
                    <label className="block text-xs text-slate-600 mb-1">Nome</label>
                    <input value={r.nome} onChange={(e) => setRef(i, "nome", e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs text-slate-600 mb-1">Telefone</label>
                    <input value={r.telefone} onChange={(e) => setRef(i, "telefone", e.target.value)} placeholder="(00) 00000-0000" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div className="md:col-span-1">
                    <button type="button" onClick={() => removeRef(i)} className="p-2 text-red-600 hover:text-red-800" disabled={referencias.length <= 2}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        )}

        {/* Dados bancários */}
        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900">Dados bancários</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Chave PIX *" name="pix_chave" required defaultValue={cliente.pix_chave ?? ""} />
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo da chave PIX</label>
                <select name="pix_tipo" defaultValue={cliente.pix_tipo ?? ""} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Selecione...</option>
                  <option value="cpf">CPF</option>
                  <option value="cnpj">CNPJ</option>
                  <option value="email">E-mail</option>
                  <option value="telefone">Telefone</option>
                  <option value="aleatoria">Aleatória</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Banco" name="banco" defaultValue={cliente.banco ?? ""} />
              <Input label="Agência" name="agencia" defaultValue={cliente.agencia ?? ""} />
              <Input label="Conta" name="conta" defaultValue={cliente.conta ?? ""} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de conta</label>
                <select name="tipo_conta" defaultValue={cliente.tipo_conta ?? ""} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Selecione...</option>
                  <option value="corrente">Corrente</option>
                  <option value="poupanca">Poupança</option>
                </select>
              </div>
              <Input label="Titular" name="titular" defaultValue={cliente.titular ?? ""} />
            </div>
          </CardBody>
        </Card>

        {/* Observações */}
        <Card>
          <CardBody>
            <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
            <textarea name="observacoes" rows={3} defaultValue={cliente.observacoes ?? ""} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </CardBody>
        </Card>

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <div className="flex gap-2">
          <Botao type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar Alterações"}</Botao>
          <Botao variante="secundario" onClick={() => router.push(`/clientes/${cliente.id}`)}>Cancelar</Botao>
        </div>
      </form>
    </div>
  );
}


