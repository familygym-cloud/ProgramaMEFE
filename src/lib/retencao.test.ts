import { describe, expect, it } from "vitest";
import { alunosSumidos, contratosTerminando } from "./retencao";

const HOJE = "2026-12-22";
const aluno = (id: string, status = "Ativo") => ({ id, nome: id, status, telefone: null });

describe("alunosSumidos", () => {
  it("usa a presença mais recente, a partir de 14 dias, só de ativos com histórico", () => {
    const r = alunosSumidos(
      ["a", "b", "c", "sem", "d"].map((id) => aluno(id, id === "c" ? "Inativo" : "Ativo")),
      [
        { alunoId: "a", dia: "2026-11-01" },
        { alunoId: "a", dia: "2026-12-08" }, // 14 dias
        { alunoId: "b", dia: "2026-12-09" }, // 13 dias
        { alunoId: "c", dia: "2026-11-01" },
        { alunoId: "d", dia: "2026-11-22" },
      ],
      HOJE,
    );
    expect(r.map((s) => [s.alunoId, s.dias])).toEqual([
      ["a", 14],
      ["d", 30],
    ]);
  });
});

describe("contratosTerminando", () => {
  const p = (alunoId: string, vencimento: string, totalParcelas = 6, status = "Pendente") => ({
    alunoId,
    vencimento,
    totalParcelas,
    status,
  });
  it("pega o contrato cuja última parcela está a até 30 dias, antes ou depois", () => {
    const r = contratosTerminando(
      ["perto", "passou", "longe", "avulsa", "renovou", "cancelado"].map((id) => aluno(id)),
      [
        p("perto", "2027-01-10"),
        p("passou", "2026-12-01"),
        p("longe", "2027-03-10"),
        p("avulsa", "2027-01-05", 1),
        p("renovou", "2026-12-28"),
        p("renovou", "2027-06-28"),
        p("cancelado", "2027-01-05", 6, "Cancelado"),
      ],
      HOJE,
    );
    expect(r.map((c) => [c.alunoId, c.diasRestantes])).toEqual([
      ["passou", -21],
      ["perto", 19],
    ]);
  });
});
