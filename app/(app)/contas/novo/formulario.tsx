"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export default function NovaContaPage() {
  const router = useRouter();
  const supabase = createClient();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setSalvando(true);

    const form = new FormData(e.currentTarget);
    const payload = {
      nome: String(form.get("nome") ?? "").trim(),
      banco: String(form.get("banco") ?? "").trim() || null,
      agencia: String(form.get("agencia") ?? "").trim() || null,
      conta: String(form.get("conta") ?? "").trim() || null,
      saldo_inicial: Number(form.get("saldo_inicial") ?? 0) || 0,
    };

    if (!payload.nome) {
      setErro("O nome da conta é obrigatório.");
      setSalvando(false);
      return;
    }

    const { error } = await supabase.from("contas").insert(payload);

    if (error) {
      setErro(error.message);
      setSalvando(false);
      return;
    }

    router.push("/contas");
    router.refresh();
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Nova Conta Bancária</h2>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow p-6 max-w-2xl space-y-4"
      >
        <Campo label="Nome da conta *" name="nome" required />
        <Campo label="Banco" name="banco" />
        <Campo label="Agência" name="agencia" />
        <Campo label="Conta" name="conta" />
        <Campo label="Saldo inicial (R$)" name="saldo_inicial" type="number" step="0.01" />

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={salvando}
            className="bg-slate-900 text-white px-4 py-2 rounded hover:bg-slate-700 disabled:opacity-50"
          >
            {salvando ? "Salvando..." : "Salvar"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/contas")}
            className="px-4 py-2 rounded border"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}

function Campo({
  label,
  name,
  type = "text",
  step,
  required = false,
}: {
  label: string;
  name: string;
  type?: string;
  step?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <input
        name={name}
        type={type}
        step={step}
        required={required}
        className="w-full border rounded px-3 py-2 text-sm"
      />
    </div>
  );
}


