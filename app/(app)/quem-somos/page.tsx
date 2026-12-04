import { Card, CardBody } from "@/components/ui";
import { Building2, Target, Heart, Mail, Phone, MapPin } from "lucide-react";


export default function QuemSomosPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Quem Somos</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Conheça a associação e nossa missão
        </p>
      </div>

      <Card className="mb-4">
        <CardBody className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <div className="flex items-center gap-2 mb-2">
            <Building2 size={18} className="text-indigo-600" />
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Nossa história</h3>
          </div>
          <p>
            A Associação de Investidores BR nasceu com o propósito de oferecer crédito acessível
            e justo para pessoas e pequenos negócios. Desde o início, prezamos pela transparência,
            pelo atendimento humano e pelo respeito aos nossos associados.
          </p>
        </CardBody>
      </Card>

      <Card className="mb-4">
        <CardBody className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <div className="flex items-center gap-2 mb-2">
            <Target size={18} className="text-indigo-600" />
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Nossa missão</h3>
          </div>
          <p>
            Facilitar o acesso ao crédito com responsabilidade, oferecendo soluções financeiras
            que ajudam nossos associados a realizar seus projetos e superar desafios.
          </p>
        </CardBody>
      </Card>

      <Card className="mb-4">
        <CardBody className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <div className="flex items-center gap-2 mb-2">
            <Heart size={18} className="text-indigo-600" />
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Nossos valores</h3>
          </div>
          <ul className="list-disc list-inside space-y-1">
            <li>Transparência em todas as relações</li>
            <li>Respeito e empatia com cada associado</li>
            <li>Compromisso com a saúde financeira dos nossos clientes</li>
            <li>Ética e responsabilidade social</li>
          </ul>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">Contato</h3>
          <div className="flex items-center gap-2">
            <Mail size={16} className="text-indigo-600" />
            <span>associacaoinvestidoresbr@gmail.com</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone size={16} className="text-indigo-600" />
            <span>(65) 99274-6284</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin size={16} className="text-indigo-600" />
            <span>Cuiabá - MT</span>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
