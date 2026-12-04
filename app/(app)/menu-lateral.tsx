"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  Users,
  Wallet,
  Landmark,
  BarChart3,
  Tags,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";

const ICONES: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  clientes: Users,
  emprestimos: Wallet,
  contas: Landmark,
  categorias: Tags,
  relatorios: BarChart3,
};

const CHAVE = "menu-recolhido";

export default function MenuLateral({
  itens,
  usuarioNome,
  usuarioPapel,
}: {
  itens: { href: string; label: string; icone: string }[];
  usuarioNome: string;
  usuarioPapel: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [recolhido, setRecolhido] = useState(true);

  useEffect(() => {
    try {
      localStorage.removeItem(CHAVE);
    } catch {}
  }, []);

  function alternar() {
    setRecolhido((atual) => {
      const novo = !atual;
      try {
        localStorage.setItem(CHAVE, novo ? "1" : "0");
      } catch {}
      return novo;
    });
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  return (
    <aside
      className={`${
        recolhido ? "w-16" : "w-60"
      } shrink-0 sticky top-0 h-screen bg-slate-900 text-slate-100 flex flex-col overflow-hidden transition-[width] duration-200 ease-in-out`}
    >
      <div
        className={`flex items-center h-[72px] border-b border-slate-800 ${
          recolhido ? "justify-center" : "justify-between px-5"
        }`}
      >
        {!recolhido && (
          <div className="min-w-0 whitespace-nowrap">
            <p className="text-base font-bold tracking-tight">{"Associa\u00e7\u00e3o BR"}</p>
            <p className="text-xs text-slate-400 mt-0.5">{"Gest\u00e3o de Empr\u00e9stimos"}</p>
          </div>
        )}
        <button
          onClick={alternar}
          title={recolhido ? "Expandir menu" : "Recolher menu"}
          aria-label={recolhido ? "Expandir menu" : "Recolher menu"}
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          {recolhido ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {itens.map((item) => {
          const Icone = ICONES[item.icone] ?? LayoutDashboard;
          const ativo = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              title={recolhido ? item.label : undefined}
              className={`flex items-center gap-3 py-2.5 rounded-lg text-sm whitespace-nowrap transition-colors ${
                recolhido ? "justify-center px-0" : "px-3"
              } ${
                ativo
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icone size={18} className="shrink-0" />
              {!recolhido && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className={`border-t border-slate-800 ${recolhido ? "p-3 flex justify-center" : "p-4"}`}>
        {recolhido ? (
          <button
            onClick={handleLogout}
            title={`Sair (${usuarioNome})`}
            aria-label="Sair"
            className="p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <LogOut size={18} />
          </button>
        ) : (
          <div className="whitespace-nowrap">
            <p className="text-sm font-medium truncate">{usuarioNome}</p>
            <p className="text-xs text-slate-400">{usuarioPapel}</p>
            <button
              onClick={handleLogout}
              className="mt-3 flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <LogOut size={14} /> Sair
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}