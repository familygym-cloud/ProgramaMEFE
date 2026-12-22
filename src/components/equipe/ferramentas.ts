import {
  CalendarCheck,
  ClipboardList,
  Dumbbell,
  FileLock2,
  Inbox,
  LayoutDashboard,
  Link2,
  Plug,
  Ruler,
  ShieldCheck,
  Sun,
  Tags,
  UserPlus,
  Wallet,
} from "lucide-react";
import type { ComponentType } from "react";
import type { Area } from "@/lib/papeis";

export const CLASSE_CHIP =
  "min-h-11 shrink-0 gap-2 rounded-full border-brand-yellow/40 bg-transparent px-3 text-xs uppercase tracking-wider text-brand-onblack hover:bg-brand-yellow hover:text-brand-black sm:px-4 sm:tracking-widest";

/** Todas as telas da equipe, na ordem do menu. Cada perfil vê só as áreas que pode usar. */
export const FERRAMENTAS = [
  { to: "/dashboard", rotulo: "Painel", Icone: LayoutDashboard, area: "relatorios" },
  { to: "/hoje", rotulo: "Hoje", Icone: Sun, area: "financeiro" },
  { to: "/alunos", rotulo: "Alunos", Icone: UserPlus, area: "alunos" },
  { to: "/aulas", rotulo: "Aulas", Icone: CalendarCheck, area: "aulas" },
  { to: "/financeiro", rotulo: "Financeiro", Icone: Wallet, area: "financeiro" },
  { to: "/planos", rotulo: "Planos", Icone: Tags, area: "planos" },
  { to: "/termos", rotulo: "Termos", Icone: ShieldCheck, area: "termos" },
  { to: "/vinculos", rotulo: "Vínculos", Icone: Link2, area: "vinculos" },
  { to: "/interessados", rotulo: "Interessados", Icone: Inbox, area: "interessados" },
  { to: "/integracoes", rotulo: "Integrações", Icone: Plug, area: "vinculos" },
  { to: "/dados-pessoais", rotulo: "Dados (LGPD)", Icone: FileLock2, area: "relatorios" },
  { to: "/prescricao-treinos", rotulo: "Treinos", Icone: Dumbbell, area: "treinos" },
  { to: "/registrar-avaliacao", rotulo: "Avaliação", Icone: Ruler, area: "avaliacoes" },
  {
    to: "/formularios-mefe",
    rotulo: "Formulários MEFE",
    Icone: ClipboardList,
    area: "formularios",
  },
] as const satisfies readonly {
  to: string;
  rotulo: string;
  Icone: ComponentType<{ className?: string }>;
  area: Area;
}[];
