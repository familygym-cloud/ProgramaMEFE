// Conteúdo real da academia que o site mostra. Cada bloco só aparece quando está preenchido:
// lista vazia (ou `null`) não desenha nada. Só entra aqui o que a academia informou e autorizou.
// Como preencher: docs/conteudo-do-site.md.

export const DIAS_DA_SEMANA = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"] as const;
export type Dia = (typeof DIAS_DA_SEMANA)[number];

export type Horario = {
  /** Dias com o mesmo horário, em ordem (ex.: ["seg", "ter", "qua", "qui", "sex"]). */
  dias: readonly Dia[];
  /** "HH:MM" */
  abre: string;
  fecha: string;
};

export type Foto = {
  /** Nome do arquivo dentro de public/fotos. */
  arquivo: string;
  /** O que aparece na foto, para quem usa leitor de tela. */
  descricao: string;
};

export type Profissional = {
  nome: string;
  especialidade: string;
  /** Arquivo em public/fotos. */
  foto?: string;
};

export type Depoimento = {
  texto: string;
  nome: string;
  /** Só `true`: sem autorização de quem falou, não se publica. */
  autorizado: true;
};

export type ConteudoDaAcademia = {
  horarios: readonly Horario[];
  /** Só o usuário, sem @ e sem endereço completo. */
  instagram: string | null;
  fotos: readonly Foto[];
  equipe: readonly Profissional[];
  depoimentos: readonly Depoimento[];
};

export const conteudoDaAcademia: ConteudoDaAcademia = {
  horarios: [],
  instagram: null,
  fotos: [],
  equipe: [],
  depoimentos: [],
};

const NOME_DO_DIA: Record<Dia, string> = {
  seg: "Segunda",
  ter: "Terça",
  qua: "Quarta",
  qui: "Quinta",
  sex: "Sexta",
  sab: "Sábado",
  dom: "Domingo",
};

/** "Segunda a sexta", "Sábado", "Sábado e domingo". Dias fora de sequência saem separados por vírgula. */
export function rotuloDosDias(dias: readonly Dia[]): string {
  const nomes = dias.map((d, i) => (i === 0 ? NOME_DO_DIA[d] : NOME_DO_DIA[d].toLowerCase()));
  if (nomes.length < 2) return nomes[0] ?? "";
  const seguidos = dias.every(
    (d, i) => i === 0 || DIAS_DA_SEMANA.indexOf(d) === DIAS_DA_SEMANA.indexOf(dias[i - 1]!) + 1,
  );
  if (seguidos && nomes.length > 2) return `${nomes[0]} a ${nomes.at(-1)}`;
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

export const linkDoInstagram = (usuario: string) => `https://www.instagram.com/${usuario}/`;
