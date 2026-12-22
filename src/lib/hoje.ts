// O que a recepção precisa resolver hoje. Funções puras: a tela só busca os dados e desenha.

type Parcela = { status: string; vencimento: string };
type Aula = { data: string; horario: string };
type Pedido = { status: string; criadoEm: string };

/**
 * - vencem hoje: parcelas em aberto com vencimento no dia;
 * - atrasadas: em aberto e vencidas, a mais antiga primeiro;
 * - aulas do dia, na ordem do horário;
 * - pedidos do site ainda sem contato, o que espera há mais tempo primeiro.
 *
 * `hoje` é o dia de Brasília (AAAA-MM-DD).
 */
export function montarHoje<P extends Parcela, A extends Aula, I extends Pedido>(
  dados: { parcelas: readonly P[]; aulas: readonly A[]; pedidos: readonly I[] },
  hoje: string,
) {
  const abertas = dados.parcelas.filter((p) => p.status !== "Pago");
  return {
    vencemHoje: abertas.filter((p) => p.vencimento === hoje),
    atrasadas: abertas
      .filter((p) => p.vencimento < hoje)
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento)),
    aulas: dados.aulas
      .filter((a) => a.data === hoje)
      .sort((a, b) => a.horario.localeCompare(b.horario)),
    pedidos: dados.pedidos
      .filter((i) => i.status === "novo")
      .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm)),
  };
}
