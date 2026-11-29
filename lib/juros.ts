import { createClient } from "@/lib/supabase/server";

export async function getJurosAtrasoDia(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("configuracoes")
    .select("valor")
    .eq("chave", "juros_atraso_dia")
    .single();
  const v = Number(data?.valor ?? 10);
  return isNaN(v) ? 10 : v;
}

export function calcularJurosAtraso(diasAtraso: number, valorDia: number): number {
  return diasAtraso > 0 ? diasAtraso * valorDia : 0;
}
