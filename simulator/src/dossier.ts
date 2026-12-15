// luz-caiu — dossiê pronto para distribuidora, ANEEL e Procon.
//
// O morador não perde a compensação por falta de direito: perde por
// falta de prova organizada. Este gerador monta o texto completo —
// identificação, tabela de quedas com horário e duração, totais,
// checklist de documentos e os canais de reclamação — para colar no
// formulário da distribuidora ou anexar no Procon/consumidor.gov.br.
//
// Honestidade do instrumento: o dossiê declara que o registro veio de
// um protótipo caseiro (não é medidor certificado) e marca horários
// incertos quando o relógio não estava sincronizado. Prova organizada
// e honesta vale mais que número inventado.

import { clockStatusLabel, type ClockStatus } from "./clock.js";
import type { OutageRecord } from "./history.js";
import { formatDuration, formatWall } from "./outage.js";

export interface DossierInput {
  titular: string;
  endereco: string;
  /** Número da unidade consumidora / instalação da conta de luz. */
  unidadeConsumidora: string;
  distribuidora: string;
  records: readonly OutageRecord[];
  flickerCount: number;
  clockStatus: ClockStatus;
  /** Protocolo já aberto na distribuidora, se houver. */
  protocolo?: string;
  /** Aparelhos danificados / prejuízos relatados pela pessoa. */
  prejuizos?: string;
  generatedAtWallMs: number;
}

const MAX_FIELD = 300;
const MAX_PREJUIZOS = 2_000;

/** Campo de texto livre: sem controle, sem quebra de tabela, com teto. */
export function sanitizeField(value: string, max = MAX_FIELD): string {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\|/g, "/")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function buildDossier(input: DossierInput): string {
  const titular = sanitizeField(input.titular) || "(preencher: nome do titular)";
  const endereco = sanitizeField(input.endereco) || "(preencher: endereço)";
  const uc = sanitizeField(input.unidadeConsumidora) || "(preencher: unidade consumidora)";
  const distribuidora = sanitizeField(input.distribuidora) || "(preencher: distribuidora)";
  const protocolo = input.protocolo ? sanitizeField(input.protocolo) : "";
  const prejuizos = input.prejuizos ? sanitizeField(input.prejuizos, MAX_PREJUIZOS) : "";

  const totalMs = input.records.reduce((acc, r) => acc + Math.max(0, r.durationMs), 0);
  const longestMs = input.records.reduce((acc, r) => Math.max(acc, r.durationMs), 0);

  const lines: string[] = [
    "DOSSIÊ DE INTERRUPÇÃO DE ENERGIA — luz-caiu",
    `Gerado em ${formatWall(input.generatedAtWallMs)} (America/Sao_Paulo)`,
    "",
    `Titular: ${titular}`,
    `Endereço: ${endereco}`,
    `Unidade consumidora: ${uc}`,
    `Distribuidora: ${distribuidora}`,
  ];
  if (protocolo) lines.push(`Protocolo na distribuidora: ${protocolo}`);
  lines.push(
    "",
    "REGISTRO DE QUEDAS (horário de início, retorno e duração medida):",
  );
  if (input.records.length === 0) {
    lines.push("- Nenhuma queda confirmada no período registrado.");
  } else {
    input.records.forEach((record, index) => {
      lines.push(
        `${index + 1}. Caiu em ${formatWall(record.startWallMs)}; ` +
          `voltou em ${formatWall(record.endWallMs)}; ` +
          `duração: ${formatDuration(record.durationMs)}.`,
      );
    });
  }
  lines.push(
    "",
    `Total sem energia: ${formatDuration(totalMs)} em ${input.records.length} queda(s).`,
    `Maior interrupção contínua: ${formatDuration(longestMs)}.`,
    `Oscilações curtas registradas (qualidade da rede): ${input.flickerCount}.`,
    `Confiabilidade do relógio: ${clockStatusLabel(input.clockStatus)}.`,
  );
  if (prejuizos) {
    lines.push("", `Prejuízos relatados: ${prejuizos}`);
  }
  lines.push(
    "",
    "O QUE ESTOU PEDINDO:",
    "1. Compensação pela interrupção, conforme os indicadores de continuidade (DIC/FIC) da ANEEL;",
    "2. Ressarcimento de aparelho(s) danificado(s), se houver, com as notas e fotos anexadas;",
    "3. Resposta com o número de protocolo e o prazo de análise.",
    "",
    "DOCUMENTOS PARA ANEXAR:",
    "- Conta de luz recente (mostra a unidade consumidora);",
    "- Fotos de alimentos perdidos e aparelhos danificados, com data;",
    "- Notas fiscais / orçamentos de conserto, se houver;",
    "- Protocolos de ligações anteriores para a distribuidora.",
    "",
    "CANAIS (nesta ordem):",
    "1. Distribuidora — registre a ocorrência e guarde o protocolo;",
    "2. ANEEL — telefone 167 ou formulário no site da agência, com o protocolo em mãos;",
    "3. Procon do seu estado e consumidor.gov.br — anexe este dossiê.",
    "",
    "OBSERVAÇÃO SOBRE O REGISTRO:",
    "Os horários e durações foram registrados por um protótipo caseiro de",
    "monitoramento (projeto aberto luz-caiu, ESP32). Não é medidor certificado",
    "nem substitui a medição oficial da distribuidora; é um registro organizado",
    "do consumidor para fundamentar a reclamação. A duração é medida por",
    "relógio monotônico (não anda para trás com ajuste de hora).",
  );
  return lines.join("\n");
}
