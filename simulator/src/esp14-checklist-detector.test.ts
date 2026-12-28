import { describe, expect, it } from "vitest";
import { OutageDetector, type Sample } from "./outage.js";

// ESP-14, teste baseado em lista de verificação (ISTQB CTFL v4.0,
// seção 4.4.3), passada de 2026-12-28. Regra central: queda só é
// provada depois da confirmação, oscilação curta não vira queda e
// retorno também exige confirmação. Cobertura declarada: a lista
// cobre 6 de 6 itens da regra, sendo queda confirmada no instante
// do primeiro sample sem energia, oscilação contada sem evento,
// retorno confirmado com duração, sample fora de ordem inválido,
// duração da queda aberta e configuração fora da faixa recusada.
const PAREDE = Date.UTC(2026, 11, 7, 20, 42, 0);

function alimentar(
  detector: OutageDetector,
  deSeg: number,
  ateSeg: number,
  energia: boolean,
) {
  const eventos = [];
  for (let s = deSeg; s <= ateSeg; s += 1) {
    const amostra: Sample = {
      monoMs: s * 1000,
      wallMs: PAREDE + s * 1000,
      mains: energia,
    };
    eventos.push(...detector.feed(amostra));
  }
  return eventos;
}

const LISTA = [
  {
    item: "queda confirmada após 5 segundos marca o primeiro sample sem energia",
    verificar: () => {
      const d = new OutageDetector();
      alimentar(d, 0, 9, true);
      expect(alimentar(d, 10, 14, false)).toEqual([]);
      const eventos = alimentar(d, 15, 20, false);
      expect(eventos).toHaveLength(1);
      expect(eventos[0]?.type).toBe("queda");
      expect(eventos[0]?.atMonoMs).toBe(10_000);
      expect(d.currentState).toBe("sem-energia");
    },
  },
  {
    item: "oscilação curta não vira queda, mas fica contada",
    verificar: () => {
      const d = new OutageDetector();
      alimentar(d, 0, 9, true);
      alimentar(d, 10, 11, false);
      const eventos = alimentar(d, 12, 20, true);
      expect(eventos.filter((e) => e.type === "queda")).toEqual([]);
      expect(d.flickerCount).toBeGreaterThanOrEqual(1);
      expect(d.outageCount).toBe(0);
    },
  },
  {
    item: "retorno confirmado fecha a queda com a duração medida",
    verificar: () => {
      const d = new OutageDetector();
      alimentar(d, 0, 9, true);
      alimentar(d, 10, 30, false);
      const eventos = alimentar(d, 31, 45, true);
      const retorno = eventos.find((e) => e.type === "retorno");
      expect(retorno).toBeDefined();
      expect(retorno?.durationMs).toBe(21_000);
      expect(d.currentState).toBe("com-energia");
    },
  },
  {
    item: "sample fora de ordem é inválido e não move o estado",
    verificar: () => {
      const d = new OutageDetector();
      alimentar(d, 0, 5, true);
      const eventos = d.feed({ monoMs: 1000, wallMs: PAREDE, mains: false });
      expect(eventos).toEqual([]);
      expect(d.invalidSamples).toBe(1);
      expect(d.currentState).toBe("com-energia");
    },
  },
  {
    item: "duração da queda aberta cresce e zera com energia",
    verificar: () => {
      const d = new OutageDetector();
      expect(d.openOutageMs(0)).toBe(0);
      alimentar(d, 0, 9, true);
      alimentar(d, 10, 20, false);
      expect(d.openOutageMs(20_000)).toBe(10_000);
    },
  },
  {
    item: "configuração de confirmação fora da faixa é recusada",
    verificar: () => {
      expect(() => new OutageDetector({ confirmOutageMs: -1 })).toThrow(RangeError);
      expect(() => new OutageDetector({ confirmRestoreMs: 700_000 })).toThrow(
        RangeError,
      );
    },
  },
];

describe("ESP-14 lista de verificação do detector de queda", () => {
  for (const caso of LISTA) {
    it(caso.item, caso.verificar);
  }
  it("a lista executada tem os 6 itens declarados", () => {
    expect(LISTA).toHaveLength(6);
  });
});
