// luz-caiu — cenários do simulador (sem hardware).
//
// Cada cenário é uma linha do tempo de samples (1 por segundo simulado,
// acelerado na tela) que exercita a MESMA máquina de estados do
// firmware. O cenário principal reencena o apagão da Grande SP de
// 07/12/2026 (760.845 imóveis sem luz) em escala doméstica: queda no
// fim da tarde, retorno instável, volta definitiva horas depois.

import { OutageDetector, type OutageEvent, type Sample } from "./outage.js";

export interface Scenario {
  id: string;
  title: string;
  description: string;
  /** Segmentos [segundos, comEnergia] em sequência. */
  segments: readonly (readonly [number, boolean])[];
  /** Relógio sincronizado por NTP durante o cenário? */
  clockSynced: boolean;
}

export const SCENARIOS: readonly Scenario[] = [
  {
    id: "apagao-grande-sp",
    title: "Apagão da Grande SP (07/12/2026)",
    description:
      "760.845 imóveis sem luz. Em casa: caiu às 17h42, tentou voltar duas vezes e só firmou 3 h 18 min depois.",
    segments: [
      [30, true],
      [3_600, false],
      [4, true],
      [2_700, false],
      [6, true],
      [5_580, false],
      [120, true],
    ],
    clockSynced: true,
  },
  {
    id: "piscadas",
    title: "Rede piscando",
    description:
      "Cinco oscilações curtas numa noite de temporal. Nenhuma vira apagão — mas ficam registradas como qualidade da rede.",
    segments: [
      [60, true],
      [2, false],
      [90, true],
      [1, false],
      [45, true],
      [3, false],
      [120, true],
      [2, false],
      [60, true],
      [4, false],
      [180, true],
    ],
    clockSynced: true,
  },
  {
    id: "sem-relogio",
    title: "Apagão sem relógio (sem Wi-Fi)",
    description:
      "Sem NTP, o horário absoluto é incerto — mas a duração medida continua exata e o dossiê declara isso.",
    segments: [
      [20, true],
      [2_400, false],
      [60, true],
    ],
    clockSynced: false,
  },
  {
    id: "madrugada",
    title: "Caiu de madrugada",
    description:
      "Queda às 2h da manhã, retorno antes do despertador. Sem registro, ninguém saberia — com registro, entra no histórico do mês.",
    segments: [
      [60, true],
      [9_000, false],
      [60, true],
    ],
    clockSynced: true,
  },
];

export interface ScenarioResult {
  events: OutageEvent[];
  observedMs: number;
}

/** Roda o cenário inteiro na máquina de estados (1 sample/segundo). */
export function runScenario(scenario: Scenario, startWallMs: number): ScenarioResult {
  const detector = new OutageDetector();
  const events: OutageEvent[] = [];
  let monoMs = 0;
  for (const [seconds, mains] of scenario.segments) {
    for (let s = 0; s < seconds; s += 1) {
      const sample: Sample = {
        monoMs,
        wallMs: scenario.clockSynced ? startWallMs + monoMs : null,
        mains,
      };
      events.push(...detector.feed(sample));
      monoMs += 1000;
    }
  }
  return { events, observedMs: monoMs };
}
