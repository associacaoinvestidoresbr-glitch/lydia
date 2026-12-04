import { Suspense } from "react";

export default function NovoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<p>Carregando...</p>}>{children}</Suspense>;
}