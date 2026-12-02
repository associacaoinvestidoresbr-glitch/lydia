import { Suspense } from "react";
import Formulario from "./formulario";

export const instant = false;

export default function NovoClientePage() {
  return (
    <Suspense fallback={<p className="p-6 text-slate-500">Carregando formulário...</p>}>
      <Formulario />
    </Suspense>
  );
}
