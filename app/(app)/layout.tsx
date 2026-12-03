import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import MenuLateral from "./menu-lateral";

export const instant = false;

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

  // Itens base (todos veem)
  const itens = [
    { href: "/dashboard", label: "Dashboard", icone: "dashboard" },
    { href: "/clientes", label: "Clientes", icone: "clientes" },
    { href: "/emprestimos", label: "Empréstimos", icone: "emprestimos" },
  ];

  // Contas e Categorias: admin e visualizador (não o compacto)
  if (papel !== "visualizador_compacto") {
    itens.push({ href: "/contas", label: "Contas", icone: "contas" });
    itens.push({ href: "/categorias", label: "Categorias", icone: "categorias" });
  }

  // Relatórios: todos veem
  itens.push({ href: "/relatorios", label: "Relatórios", icone: "relatorios" });

  const papelLabel =
    papel === "administrador"
      ? "Administrador"
      : papel === "visualizador_compacto"
      ? "Visualizador Compacto"
      : "Visualizador";

  return (
    <div className="flex min-h-screen bg-slate-50">
      <MenuLateral
        itens={itens}
        usuarioNome={perfil?.nome ?? user.email ?? ""}
        usuarioPapel={papelLabel}
      />
      <main className="flex-1 p-4 md:p-8 overflow-auto">{children}</main>
    </div>
  );
}

