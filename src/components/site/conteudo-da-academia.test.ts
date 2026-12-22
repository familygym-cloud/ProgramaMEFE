import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { conteudoDaAcademia, DIAS_DA_SEMANA, rotuloDosDias } from "@/lib/conteudo-da-academia";
import { dadosDaAcademia } from "@/lib/seo";
import { SecaoDepoimentos, SecaoEquipe, SecaoFotos } from "./ConteudoDaAcademia";

describe("seções de conteúdo", () => {
  it("vazias não desenham nada", () => {
    const html = [
      createElement(SecaoFotos, { fotos: [] }),
      createElement(SecaoEquipe, { equipe: [] }),
      createElement(SecaoDepoimentos, { depoimentos: [] }),
    ].map((e) => renderToStaticMarkup(e));
    expect(html).toEqual(["", "", ""]);
  });

  it("preenchidas mostram foto com descrição, equipe e depoimento", () => {
    const html = [
      createElement(SecaoFotos, { fotos: [{ arquivo: "a.webp", descricao: "Piscina" }] }),
      createElement(SecaoEquipe, {
        equipe: [{ nome: "Pessoa Teste", especialidade: "Natação" }],
      }),
      createElement(SecaoDepoimentos, {
        depoimentos: [{ nome: "Outra", texto: "Gostei", autorizado: true }],
      }),
    ]
      .map((e) => renderToStaticMarkup(e))
      .join("");
    for (const t of ['src="/fotos/a.webp"', 'alt="Piscina"', "Pessoa Teste", "Gostei"]) {
      expect(html).toContain(t);
    }
  });
});

describe("o conteúdo cadastrado", () => {
  it("só cita fotos que existem, leves (até 600 KB) e descritas", () => {
    const arquivos = [
      ...conteudoDaAcademia.fotos.map((f) => f.arquivo),
      ...conteudoDaAcademia.equipe.flatMap((p) => (p.foto ? [p.foto] : [])),
    ];
    for (const a of arquivos) {
      const caminho = resolve(__dirname, "../../../public/fotos", a);
      expect(existsSync(caminho), a).toBe(true);
      expect(statSync(caminho).size, a).toBeLessThanOrEqual(600 * 1024);
    }
    for (const f of conteudoDaAcademia.fotos) expect(f.descricao.trim()).not.toBe("");
  });

  it("tem horários em HH:MM e o usuário do Instagram sem @ nem endereço", () => {
    for (const h of conteudoDaAcademia.horarios) {
      expect(h.dias.length).toBeGreaterThan(0);
      for (const d of h.dias) expect(DIAS_DA_SEMANA).toContain(d);
      expect(h.abre).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(h.fecha).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
    }
    const ig = conteudoDaAcademia.instagram;
    if (ig !== null) expect(ig).toMatch(/^[A-Za-z0-9._]{1,30}$/);
  });
});

describe("horários e Instagram", () => {
  it("escreve os dias como se fala", () => {
    expect(rotuloDosDias(["seg", "ter", "qua", "qui", "sex"])).toBe("Segunda a sexta");
    expect(rotuloDosDias(["sab"])).toBe("Sábado");
    expect(rotuloDosDias(["sab", "dom"])).toBe("Sábado e domingo");
    expect(rotuloDosDias(["seg", "qua", "sex"])).toBe("Segunda, quarta e sexta");
  });

  it("entram nos dados para a busca só quando informados", () => {
    const contato = { whatsapp: null, telefone: null, endereco: null };
    const vazio = dadosDaAcademia(null, contato, { horarios: [], instagram: null });
    expect(vazio).not.toHaveProperty("openingHoursSpecification");
    expect(vazio).not.toHaveProperty("sameAs");
    const cheio = dadosDaAcademia(null, contato, {
      horarios: [{ dias: ["sab"], abre: "08:00", fecha: "12:00" }],
      instagram: "exemplo",
    });
    expect(cheio).toMatchObject({
      openingHoursSpecification: [{ dayOfWeek: ["Saturday"], opens: "08:00", closes: "12:00" }],
      sameAs: ["https://www.instagram.com/exemplo/"],
    });
  });
});
