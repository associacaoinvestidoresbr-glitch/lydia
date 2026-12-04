"use client";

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
  Info,
} from "lucide-react";
import { LogoLydia } from "@/components/logo-lydia";

const ICONES: Record<string, any> = {
  dashboard: LayoutDashboard,
  clientes: Users,
  emprestimos: Wallet,
  contas: Landmark,
  categorias: Tags,
  relatorios: BarChart3,
  "quem-somos": Info,
};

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

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  return (
    <aside className="w-60 bg-slate-900 text-slate-100 flex flex-col">
      <div className="px-5 py-6 border-b border-slate-800 flex flex-col items-center text-center">
        <div className="text-amber-400 mb-2">
          <LogoLydia size={40} />
        </div>
        <p className="text-base font-bold tracking-widest text-amber-300">LYDIA</p>
        <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">
          Gestão de Empréstimos
        </p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {itens.map((item) => {
          const Icone = ICONES[item.icone] ?? LayoutDashboard;
          const ativo = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                ativo
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icone size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <p className="text-sm font-medium truncate">{usuarioNome}</p>
        <p className="text-xs text-slate-400">{usuarioPapel}</p>
        <button
          onClick={handleLogout}
          className="mt-3 flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <LogOut size={14} /> Sair
        </button>
      </div>
    </aside>
  );
}
