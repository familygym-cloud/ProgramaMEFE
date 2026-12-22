import { describe, expect, it } from "vitest";
import { montarHoje } from "./hoje";

const HOJE = "2026-12-22";
const p = (vencimento: string, status = "Pendente") => ({ vencimento, status });

describe("montarHoje", () => {
  it("separa o que vence hoje do que está atrasado e ignora pagas e futuras", () => {
    const r = montarHoje(
      {
        parcelas: [
          p(HOJE),
          p("2026-12-10", "Atrasado"),
          p("2026-11-05", "Atrasado"),
          p(HOJE, "Pago"),
          p("2026-12-01", "Pago"),
          p("2027-01-05"),
        ],
        aulas: [],
        pedidos: [],
      },
      HOJE,
    );
    expect(r.vencemHoje).toEqual([p(HOJE)]);
    expect(r.atrasadas.map((x) => x.vencimento)).toEqual(["2026-11-05", "2026-12-10"]);
  });

  it("mostra só as aulas do dia, por horário, e só os pedidos novos, o mais antigo primeiro", () => {
    const r = montarHoje(
      {
        parcelas: [],
        aulas: [
          { data: HOJE, horario: "19:30" },
          { data: "2026-12-23", horario: "07:00" },
          { data: HOJE, horario: "07:00" },
        ],
        pedidos: [
          { status: "novo", criadoEm: "2026-12-21T10:00:00Z" },
          { status: "contatado", criadoEm: "2026-12-01T10:00:00Z" },
          { status: "novo", criadoEm: "2026-12-20T10:00:00Z" },
        ],
      },
      HOJE,
    );
    expect(r.aulas.map((a) => a.horario)).toEqual(["07:00", "19:30"]);
    expect(r.pedidos.map((i) => i.criadoEm.slice(8, 10))).toEqual(["20", "21"]);
  });
});
