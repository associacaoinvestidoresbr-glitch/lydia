import Link from "next/link";
import { ReactNode } from "react";

// ===== Card =====
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ children }: { children: ReactNode }) {
  return <div className="px-5 py-4 border-b border-slate-100">{children}</div>;
}

export function CardBody({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}

// ===== Botão =====
type BotaoProps = {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variante?: "primario" | "secundario" | "perigo" | "sucesso" | "aviso";
  disabled?: boolean;
  className?: string;
};

export function Botao({
  children,
  onClick,
  type = "button",
  variante = "primario",
  disabled = false,
  className = "",
}: BotaoProps) {
  const estilos: Record<string, string> = {
    primario: "bg-indigo-600 text-white hover:bg-indigo-700",
    secundario: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50",
    perigo: "bg-red-600 text-white hover:bg-red-700",
    sucesso: "bg-emerald-600 text-white hover:bg-emerald-700",
    aviso: "bg-amber-500 text-white hover:bg-amber-600",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${estilos[variante]} ${className}`}
    >
      {children}
    </button>
  );
}

export function BotaoLink({
  href,
  children,
  variante = "primario",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variante?: "primario" | "secundario";
  className?: string;
}) {
  const estilos: Record<string, string> = {
    primario: "bg-indigo-600 text-white hover:bg-indigo-700",
    secundario: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50",
  };
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${estilos[variante]} ${className}`}
    >
      {children}
    </Link>
  );
}

// ===== Input =====
export function Input({
  label,
  name,
  type = "text",
  required = false,
  defaultValue,
  placeholder,
  step,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
  step?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        placeholder={placeholder}
        step={step}
        value={value}
        onChange={onChange}
        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
      />
    </div>
  );
}

// ===== Badge de status =====
export function Badge({ children, cor = "slate" }: { children: ReactNode; cor?: string }) {
  const cores: Record<string, string> = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-700",
    red: "bg-red-100 text-red-700",
    yellow: "bg-amber-100 text-amber-700",
    purple: "bg-purple-100 text-purple-700",
    blue: "bg-blue-100 text-blue-700",
  };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${cores[cor] ?? cores.slate}`}>
      {children}
    </span>
  );
}

// ===== Empty state =====
export function EmptyState({ titulo, descricao }: { titulo: string; descricao?: string }) {
  return (
    <div className="text-center py-12 px-4">
      <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-slate-100 flex items-center justify-center">
        <span className="text-slate-400 text-xl">—</span>
      </div>
      <p className="text-slate-600 font-medium">{titulo}</p>
      {descricao && <p className="text-sm text-slate-400 mt-1">{descricao}</p>}
    </div>
  );
}
