import { Suspense } from "react";
import Formulario from "./formulario";

export const instant = false;

export default async function NovaMovimentacaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<p className="p-6 text-slate-500">Carregando formulário...</p>}>
      <Formulario contaId={id} />
    </Suspense>
  );
}
