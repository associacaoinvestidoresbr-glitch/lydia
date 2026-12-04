import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import MenuLateral from "./menu-lateral";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: perfil } = await supabase
    .from("perfis")
    .select("nome, papel")
    .eq("id", user.id)
    .single();

  const papel = perfil?.papel ?? "visualizador";

  const itens = [
    { href: "/dashboard", label: "Dashboard", icone: "dashboard" },
    { href: "/clientes", label: "Clientes", icone: "clientes" },
    { href: "/emprestimos", label: "Empréstimos", icone: "emprestimos" },
  ];

  if (papel !== "visualizador_compacto") {
    itens.push({ href: "/contas", label: "Contas", icone: "contas" });
    itens.push({ href: "/categorias", label: "Categorias", icone: "categorias" });
  }

  itens.push({ href: "/relatorios", label: "Relatórios", icone: "relatorios" });
  itens.push({ href: "/quem-somos", label: "Quem Somos", icone: "quem-somos" });

  const papelLabel =
    papel === "administrador"
      ? "Administrador"
      : papel === "visualizador_compacto"
      ? "Visualizador Compacto"
      : "Visualizador";

  return (
    <div className="flex min-h-screen">
      <MenuLateral
        itens={itens}
        usuarioNome={perfil?.nome ?? user.email ?? ""}
        usuarioPapel={papelLabel}
      />
      <main className="flex-1 p-4 md:p-8 overflow-auto">{children}</main>
    </div>
  );
}import { Suspense } from "react";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<p className="p-6 text-slate-500">Carregando...</p>}>{children}</Suspense>;
}
import { Suspense } from "react";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<p className="p-6 text-slate-500">Carregando...</p>}>{children}</Suspense>;
}
