# Luz Caiu — prova do tempo sem energia

Em **07/12/2026, 760.845 imóveis ficaram sem luz na Grande SP**. Quando a
energia volta, o morador fica com a geladeira quente, talvez um aparelho
queimado — e nenhuma prova do tempo que ficou sem luz para pedir
compensação à distribuidora ou ressarcimento.

O **luz-caiu** é um ESP32 que registra **queda e retorno da energia com
horário**, alerta no celular sem spam e monta um **dossiê pronto** para
distribuidora, ANEEL (167) e Procon. Tem simulador completo no navegador,
sem hardware: **https://manoelvictord.github.io/luz-caiu/**

> ⚠️ **Protótipo caseiro — não é medidor certificado** e não substitui a
> medição oficial da distribuidora. É um registro organizado do
> consumidor. **Segurança elétrica: nunca ligue o ESP32 direto na rede
> (127/220 V).** A detecção é por sensor isolado — leia
> [docs/fiacao.md](docs/fiacao.md) antes de montar qualquer coisa.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual-regression/baseline-desktop.png)

## O que ele faz

- **Detecção com debounce honesto** — queda confirmada após 5 s sem
  energia, retorno após 10 s estáveis. Piscada curta vira *oscilação*
  registrada (qualidade da rede), não apagão inventado. Retorno que cai
  de novo continua a mesma queda.
- **Horário com consciência** — sincroniza por NTP (pool.ntp.br) quando há
  Wi-Fi. Sem sincronia, o registro declara o horário incerto. A
  **duração é medida no relógio monotônico**: ajuste de hora no meio do
  apagão nunca faz a duração andar para trás.
- **Alertas sem spam** — caiu, 30 min, 2 h, 6 h e voltou: uma vez cada,
  por MQTT e/ou webhook **só na rede local**, além de LED e buzzer.
- **Dossiê pronto** — texto completo com identificação, tabela de quedas,
  totais, o que pedir (compensação DIC/FIC, ressarcimento), checklist de
  documentos e canais na ordem certa. Gera no simulador web, com os dados
  ficando no seu navegador.
- **Histórico** — últimas 64 quedas no aparelho (anel em memória +
  totais persistidos em NVS), disponibilidade e maior interrupção.

## Simulador (sem hardware)

Abra a [demo](https://manoelvictord.github.io/luz-caiu/), derrube a
energia no interruptor, veja os alertas no celular simulado e gere o
dossiê. Cenários prontos reencenam o apagão da Grande SP, uma noite de
piscadas, apagão sem relógio e queda de madrugada. O simulador roda a
**mesma máquina de estados do firmware** (`simulator/src`), testada.

## Hardware (resumo — detalhe em docs/fiacao.md)

| Item | Papel | Estimativa* |
|---|---|---|
| ESP32 DevKit | cérebro | ~R$ 35 |
| Módulo sensor de rede isolado (optoacoplador) **ou** fonte USB monitorada | detectar energia sem tocar na rede | ~R$ 15–25 |
| Power bank / bateria | manter o ESP32 vivo durante o apagão | já tem em casa |
| LED + resistor 220 Ω, buzzer, botão | alerta local | ~R$ 8 |

\* Estimativa de 15/12/2026, varejo on-line brasileiro; confira antes de comprar.

Pinos: sensor isolado → GPIO 34 · LED → GPIO 2 · buzzer → GPIO 25 ·
botão de teste → GPIO 0.

## Firmware

```bash
cd firmware
cp src/secrets.h.example src/secrets.h   # preencha Wi-Fi/MQTT (nunca commite)
pio run -e esp32dev -t upload
pio test -e native                       # testes da lógica pura (Unity)
```

Sem `secrets.h`, roda 100% local (LED + buzzer). Com Wi-Fi, sincroniza o
relógio por NTP e publica em `luz-caiu/telemetria` / `luz-caiu/alerta`
(MQTT local), aceitando `{"action":"testar"}` e
`{"action":"gerar-dossie"}` em `luz-caiu/comando`.

## Desenvolvimento

```bash
cd simulator && npm ci && npm test        # lógica + cenários + fuzz
cd web && npm ci && npm run build         # painel/simulador web
```

Estrutura: `firmware/` (ESP32 + testes Unity), `simulator/` (lógica pura
em TypeScript, espelho do firmware), `web/` (painel Vite, zero
dependências de runtime, zero requisições externas), `docs/`
([arquitetura](docs/architecture.md), [fiação segura](docs/fiacao.md),
[matriz de testes](docs/MATRIZ-TESTES.md),
[resposta a incidentes](docs/INCIDENT-RESPONSE.md)).

## Segurança e privacidade

Nenhum dado sai da rede local: webhook só para endereço local (externo
é recusado pelo firmware) e MQTT no padrão seguro — TLS 8883 com CA +
credencial por dispositivo, fail-closed sem CA/credencial (texto
claro 1883 só na bancada local explícita, sem credencial/comando).
Comandos são validados de forma estrita e credenciais vivem em
`secrets.h` fora do repositório. O site é
estático, sem coleta. Modelo de ameaças em [THREAT-MODEL.md](THREAT-MODEL.md);
reporte de vulnerabilidade em [SECURITY.md](SECURITY.md).

> **Canary token (A49):** tripwire de detecção — https://a7s0ltegwkdgliprpvn9b7i2w.canarytokens.com/ — se alguém
> acessar essa URL, um alerta vai para o e-mail de monitoramento do
> mantenedor. Tipo URL/DNS, nunca credencial; a URL nunca é acessada
> por nós. Plantada em 15/12/2026 (memo `luz-caiu-readme`).

## Roadmap / próximos passos

- Exportar o histórico do aparelho em CSV/JSON pelo MQTT.
- RTC externo (DS3231) opcional para horário mesmo sem Wi-Fi por meses.
- Dossiê em PDF assinado com hash do registro (integridade da prova).

## Licença

MIT — ver [LICENSE](LICENSE). Feito por Manoel Victor Duarte.

## Como usar

Abra o `index.html` da demonstração (link no topo) ou sirva a pasta com qualquer servidor estático local.

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
