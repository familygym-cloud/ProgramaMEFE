import { createServerFn } from "@tanstack/react-start";
import { subDays, format, parseISO } from "date-fns";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hojeBrasilia } from "@/lib/datas";
import { buscarTudo, idDaLinha, MAX_LOTES } from "@/lib/relatorios/carga";
import {
  alunosSumidos,
  contratosTerminando,
  JANELA_DE_PRESENCA,
  type ContratoTerminando,
  type Presenca,
  type Sumido,
} from "@/lib/retencao";
import { exigirArea } from "@/lib/staff";

/** Tabela que ainda não existe no banco (atualização não rodada): a lista segue só com as aulas. */
const tabelaAusente = (e: unknown) => {
  const codigo = (e as { code?: string } | null)?.code;
  return codigo === "42P01" || codigo === "PGRST205";
};

export const listarRetencao = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ sumidos: Sumido[]; contratos: ContratoTerminando[] }> => {
    await exigirArea(context.supabase, context.userId, "financeiro", "Apenas gestão e recepção.");
    const { supabase } = context;
    const hoje = hojeBrasilia();
    const inicio = format(subDays(parseISO(hoje), JANELA_DE_PRESENCA), "yyyy-MM-dd");

    const [alunos, parcelas, acessos, aulas, presencas] = await Promise.all([
      buscarTudo(
        (de, ate) =>
          supabase.from("alunos").select("id, nome, status, telefone").order("id").range(de, ate),
        MAX_LOTES,
        idDaLinha,
      ),
      buscarTudo(
        (de, ate) =>
          supabase
            .from("pagamentos")
            .select("id, aluno_id, vencimento, total_parcelas, status")
            .order("id")
            .range(de, ate),
        MAX_LOTES,
        idDaLinha,
      ),
      buscarTudo(
        (de, ate) =>
          supabase
            .from("acessos")
            .select("id, aluno_id, dia")
            .gte("dia", inicio)
            .order("id")
            .range(de, ate),
        MAX_LOTES,
        idDaLinha,
      ).catch((e: unknown) => {
        if (tabelaAusente(e)) return [];
        throw e;
      }),
      buscarTudo(
        (de, ate) =>
          supabase.from("aulas").select("id, data").gte("data", inicio).order("id").range(de, ate),
        MAX_LOTES,
        idDaLinha,
      ),
      buscarTudo(
        (de, ate) =>
          supabase
            .from("aula_presencas")
            .select("id, aula_id, aluno_id")
            .order("id")
            .range(de, ate),
        MAX_LOTES,
        idDaLinha,
      ),
    ]);

    const diaDaAula = new Map(aulas.map((a) => [a.id, a.data] as const));
    const todas: Presenca[] = [
      ...acessos.map((a) => ({ alunoId: a.aluno_id, dia: a.dia })),
      ...presencas.flatMap((p) => {
        const dia = diaDaAula.get(p.aula_id);
        return dia ? [{ alunoId: p.aluno_id, dia }] : [];
      }),
    ];

    return {
      sumidos: alunosSumidos(alunos, todas, hoje),
      contratos: contratosTerminando(
        alunos,
        parcelas.map((p) => ({
          alunoId: p.aluno_id,
          vencimento: p.vencimento,
          totalParcelas: p.total_parcelas,
          status: p.status,
        })),
        hoje,
      ),
    };
  });
