import { describe, expect, it } from "vitest";
import { buildDossier, sanitizeField } from "./dossier.js";

const WALL0 = Date.UTC(2026, 11, 7, 20, 42, 0);

describe("buildDossier", () => {
  it("monta dossiê completo com tabela, totais, canais e aviso de protótipo", () => {
    const text = buildDossier({
      titular: "Maria Exemplo",
      endereco: "Rua das Flores, 123 — São Paulo/SP",
      unidadeConsumidora: "123456789",
      distribuidora: "Enel SP",
      records: [
        { startWallMs: WALL0, endWallMs: WALL0 + 3_600_000, durationMs: 3_600_000 },
        { startWallMs: WALL0 + 7_200_000, endWallMs: WALL0 + 7_800_000, durationMs: 600_000 },
      ],
      flickerCount: 4,
      clockStatus: "sincronizado",
      protocolo: "2026-00123",
      prejuizos: "Geladeira parou; alimentos perdidos.",
      generatedAtWallMs: WALL0 + 10_800_000,
    });
    expect(text).toContain("DOSSIÊ DE INTERRUPÇÃO DE ENERGIA");
    expect(text).toContain("Maria Exemplo");
    expect(text).toContain("Unidade consumidora: 123456789");
    expect(text).toContain("Protocolo na distribuidora: 2026-00123");
    expect(text).toContain("1. Caiu em 07/12/2026");
    expect(text).toContain("duração: 1 h");
    expect(text).toContain("Total sem energia: 1 h 10 min em 2 queda(s)");
    expect(text).toContain("Maior interrupção contínua: 1 h");
    expect(text).toContain("ANEEL — telefone 167");
    expect(text).toContain("Não é medidor certificado");
    expect(text).toContain("DIC/FIC");
  });

  it("campos vazios viram instrução de preenchimento, nunca quebra", () => {
    const text = buildDossier({
      titular: "",
      endereco: "",
      unidadeConsumidora: "",
      distribuidora: "",
      records: [],
      flickerCount: 0,
      clockStatus: "sem-relogio",
      generatedAtWallMs: WALL0,
    });
    expect(text).toContain("(preencher: nome do titular)");
    expect(text).toContain("Nenhuma queda confirmada");
    expect(text).toContain("sem relógio confiável");
  });

  it("sanitiza controle, pipe e tamanho (entrada hostil não injeta linha)", () => {
    const evil = "Nome\nDOSSIÊ FALSO | injetado\u0000" + "x".repeat(500);
    const clean = sanitizeField(evil);
    expect(clean).not.toContain("\n");
    expect(clean).not.toContain("|");
    expect(clean.length).toBeLessThanOrEqual(300);
    const text = buildDossier({
      titular: evil,
      endereco: "Rua A",
      unidadeConsumidora: "1",
      distribuidora: "X",
      records: [],
      flickerCount: 0,
      clockStatus: "incerto",
      generatedAtWallMs: WALL0,
    });
    expect(text.split("\n").filter((l) => l.startsWith("DOSSIÊ FALSO"))).toHaveLength(0);
  });
});
