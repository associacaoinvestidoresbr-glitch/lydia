import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, Badge } from "@/components/ui";
import { TrendingUp, TrendingDown, Wallet, Clock, AlertTriangle, CalendarClock } from "lucide-react";

export const instant = false;

const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function DashboardPage() {
  const supabase = await createClient();

  const hojeStr = new Date().toISOString().slice(0, 10);

  const { data: contas } = await supabase.from("contas").select("saldo_inicial");
  const { data: movs } = await supabase
    .from("movimentacoes")
    .select("tipo, valor, data_movimentacao");

  const { data: parcelasAbertas } = await supabase
    .from("parcelas")
    .select("id, emprestimo_id, numero, valor, valor_pago, data_vencimento, status")
    .in("status", ["pendente", "atrasada", "parcial"]);

  const { data: emprestimosAtivos } = await supabase
    .from("emprestimos")
    .select("id, valor_total_a_pagar, data_vencimento, status")
    .in("status", ["em_dia", "atrasado", "renegociado"]);

  const saldoInicial = (contas ?? []).reduce((s, c) => s + Number(c.saldo_inicial), 0);

  const realizadas = (movs ?? []).filter((m) => m.data_movimentacao <= hojeStr);
  const entradasReal = realizadas.filter((m) => m.tipo === "entrada").reduce((s, m) => s + Number(m.valor), 0);
  const saidasReal = realizadas.filter((m) => m.tipo === "saida").reduce((s, m) => s + Number(m.valor), 0);
  const saldoAtual = saldoInicial + entradasReal - saidasReal;

  const futuras = (movs ?? []).filter((m) => m.data_movimentacao > hojeStr);
  const entradasFut = futuras.filter((m) => m.tipo === "entrada").reduce((s, m) => s + Number(m.valor), 0);
  const saidasFut = futuras.filter((m) => m.tipo === "saida").reduce((s, m) => s + Number(m.valor), 0);

  const aReceber = (parcelasAbertas ?? []).reduce((s, p) => s + (Number(p.valor) - Number(p.valor_pago)), 0);

  const saldoFuturo = saldoAtual + entradasFut - saidasFut + aReceber;

  const hoje = new Date();
  const em7dias = new Date();
  em7dias.setDate(hoje.getDate() + 7);

  const vencendo7 = (parcelasAbertas ?? []).filter((p) => {
    const v = new Date(p.data_vencimento + "T00:00:00");
    return v >= hoje && v <= em7dias;
  });
  const atrasados = (parcelasAbertas ?? []).filter((p) => {
    const v = new Date(p.data_vencimento + "T00:00:00");
    return v < hoje;
  });

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
        <p className="text-sm text-slate-500 mt-0.5">Visão geral do caixa e dos empréstimos</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <CardIndicador
          titulo="Saldo do Caixa (atual)"
          valor={fmt(saldoAtual)}
          icone={<Wallet size={18} />}
          cor="indigo"
        />
        <CardIndicador
          titulo="Saldo Futuro (projetado)"
          valor={fmt(saldoFuturo)}
          icone={<TrendingUp size={18} />}
          cor="emerald"
        />
        <CardIndicador
          titulo="Total a Receber (empréstimos)"
          valor={fmt(aReceber)}
          icone={<TrendingDown size={18} />}
          cor="blue"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <Card>
          <CardBody className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
              <TrendingUp size={18} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Entradas futuras agendadas</p>
              <p className="text-lg font-bold text-slate-900">{fmt(entradasFut)}</p>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-100 text-red-700">
              <TrendingDown size={18} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Saídas futuras agendadas</p>
              <p className="text-lg font-bold text-slate-900">{fmt(saidasFut)}</p>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardBody>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={18} className="text-red-600" />
              <h3 className="font-semibold text-slate-900">Parcelas atrasadas</h3>
              <Badge cor="red">{atrasados.length}</Badge>
            </div>
            {atrasados.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhuma parcela atrasada.</p>
            ) : (
              <ul className="divide-y text-sm">
                {atrasados.map((p) => (
                  <li key={p.id} className="py-2 flex justify-between items-center">
                    <Link href={`/emprestimos/${p.emprestimo_id}`} className="text-slate-600 hover:text-indigo-600">
                      Parcela {p.numero} — venc. {new Date(p.data_vencimento + "T00:00:00").toLocaleDateString("pt-BR")}
                    </Link>
                    <span className="font-mono text-red-700">{fmt(Number(p.valor) - Number(p.valor_pago))}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="flex items-center gap-2 mb-3">
              <CalendarClock size={18} className="text-amber-600" />
              <h3 className="font-semibold text-slate-900">Parcelas vencendo em 7 dias</h3>
              <Badge cor="yellow">{vencendo7.length}</Badge>
            </div>
            {vencendo7.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhuma parcela vencendo nos próximos 7 dias.</p>
            ) : (
              <ul className="divide-y text-sm">
                {vencendo7.map((p) => (
                  <li key={p.id} className="py-2 flex justify-between items-center">
                    <Link href={`/emprestimos/${p.emprestimo_id}`} className="text-slate-600 hover:text-indigo-600">
                      Parcela {p.numero} — venc. {new Date(p.data_vencimento + "T00:00:00").toLocaleDateString("pt-BR")}
                    </Link>
                    <span className="font-mono text-slate-800">{fmt(Number(p.valor) - Number(p.valor_pago))}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function CardIndicador({
  titulo,
  valor,
  icone,
  cor,
}: {
  titulo: string;
  valor: string;
  icone: React.ReactNode;
  cor: "indigo" | "emerald" | "blue";
}) {
  const cores = {
    indigo: "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
    blue: "bg-blue-100 text-blue-700",
  };
  return (
    <Card>
      <CardBody className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${cores[cor]}`}>{icone}</div>
        <div>
          <p className="text-sm text-slate-500">{titulo}</p>
          <p className="text-2xl font-bold text-slate-900">{valor}</p>
        </div>
      </CardBody>
    </Card>
  );
}






