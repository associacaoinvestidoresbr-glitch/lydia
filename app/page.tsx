import { redirect } from "next/navigation";

export default function Home() {
  // Redireciona o usuário autenticado diretamente para o Dashboard
  redirect("/dashboard");
}
