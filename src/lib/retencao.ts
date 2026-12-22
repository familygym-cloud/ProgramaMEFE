// Quem vale uma conversa antes de ir embora: aluno que parou de vir e contrato chegando ao fim.
// Funções puras; a leitura do banco fica em retencao.functions.ts.
import { differenceInCalendarDays, parseISO } from "date-fns";
import { DIAS_SEM_TREINO_RISCO, estaAtivo } from "@/lib/relatorios/agregar";

/** Até onde as presenças são lidas. Quem sumiu há mais tempo que isso não entra na lista. */
export const JANELA_DE_PRESENCA = 90;
/** Contratos que terminam (ou terminaram) a esta distância de hoje, em dias. */
export const JANELA_DO_CONTRATO = 30;

export type AlunoDaRetencao = {
  id: string;
  nome: string;
  status: string;
  telefone: string | null;
};
export type Presenca = { alunoId: string; dia: string };
export type ParcelaDaRetencao = {
  alunoId: string;
  vencimento: string;
  totalParcelas: number;
  status: string;
};

export type Sumido = {
  alunoId: string;
  nome: string;
  telefone: string | null;
  ultimoDia: string;
  dias: number;
};
export type ContratoTerminando = {
  alunoId: string;
  nome: string;
  telefone: string | null;
  ultimoVencimento: string;
  /** Negativo quando a última parcela já passou. */
  diasRestantes: number;
  parcelas: number;
};

const entre = (de: string, ate: string) => differenceInCalendarDays(parseISO(ate), parseISO(de));

/**
 * Aluno ATIVO cuja última presença foi há 14 dias ou mais. Quem não tem presença nenhuma no período
 * fica de fora: não dá para saber se sumiu ou se a presença nunca foi registrada. Quem sumiu há menos
 * tempo vem primeiro, porque é quem ainda dá para trazer de volta.
 */
export function alunosSumidos(
  alunos: readonly AlunoDaRetencao[],
  presencas: readonly Presenca[],
  hoje: string,
): Sumido[] {
  const ultima = new Map<string, string>();
  for (const p of presencas) {
    if (p.dia > hoje) continue;
    const atual = ultima.get(p.alunoId);
    if (!atual || p.dia > atual) ultima.set(p.alunoId, p.dia);
  }
  return alunos
    .flatMap((a) => {
      const ultimoDia = ultima.get(a.id);
      if (!ultimoDia || !estaAtivo(a.status)) return [];
      const dias = entre(ultimoDia, hoje);
      return dias >= DIAS_SEM_TREINO_RISCO
        ? [{ alunoId: a.id, nome: a.nome, telefone: a.telefone, ultimoDia, dias }]
        : [];
    })
    .sort((x, y) => x.dias - y.dias || x.nome.localeCompare(y.nome, "pt-BR"));
}

/**
 * Aluno ativo cuja parcela mais distante faz parte de um contrato parcelado e vence em até 30 dias
 * (ou venceu há até 30) sem nada lançado depois.
 */
export function contratosTerminando(
  alunos: readonly AlunoDaRetencao[],
  parcelas: readonly ParcelaDaRetencao[],
  hoje: string,
): ContratoTerminando[] {
  const ultima = new Map<string, ParcelaDaRetencao>();
  for (const p of parcelas) {
    if (/^cancelad/i.test(p.status.trim())) continue;
    const atual = ultima.get(p.alunoId);
    if (!atual || p.vencimento > atual.vencimento) ultima.set(p.alunoId, p);
  }
  return alunos
    .flatMap((a) => {
      const p = ultima.get(a.id);
      if (!p || !estaAtivo(a.status) || p.totalParcelas < 2) return [];
      const diasRestantes = entre(hoje, p.vencimento);
      return Math.abs(diasRestantes) <= JANELA_DO_CONTRATO
        ? [
            {
              alunoId: a.id,
              nome: a.nome,
              telefone: a.telefone,
              ultimoVencimento: p.vencimento,
              diasRestantes,
              parcelas: p.totalParcelas,
            },
          ]
        : [];
    })
    .sort((x, y) => x.diasRestantes - y.diasRestantes);
}

const primeiroNome = (nome: string) => nome.split(" ")[0] ?? nome;

export const mensagemParaSumido = (nome: string) =>
  `Olá, ${primeiroNome(nome)}! Aqui é da Academia Family Gym. Sentimos sua falta por aqui. Está tudo bem? Se precisar ajustar o horário ou o treino, é só falar com a gente.`;

export const mensagemDeRenovacao = (nome: string) =>
  `Olá, ${primeiroNome(nome)}! Aqui é da Academia Family Gym. O seu plano está chegando ao fim e queremos continuar com você. Podemos conversar sobre a renovação?`;
