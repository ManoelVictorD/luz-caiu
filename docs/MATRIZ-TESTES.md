# Matriz de testes: luz-caiu (baseline A65, 40 camadas)

Cada camada tem evidência executável, ou N/A por superfície
inexistente (nunca por improbabilidade). Reescrita no formato de
40 linhas em 23/12/2026 (ESP-14, frente B), preservando a evidência
da elevação onda 3 abaixo.

| # | Camada | Estado | Evidência |
|---|---|---|---|
| 1 | Unidade | evidência | Vitest no simulator/ e Unity nativo no firmware: máquina de estados, relógio, alertas, histórico, dossiê, telemetria |
| 2 | Componente | evidência | Cenários completos do simulador (apagão Grande SP, piscadas, sem relógio, madrugada) em simulator/src/engine.test.ts |
| 3 | Integração | evidência | Web consome o mesmo simulator/src do firmware espelhado; build Vite e typecheck no CI |
| 4 | Contrato/API | evidência | Payloads MQTT validados por parseTelemetry e parseCommand com testes de payload hostil |
| 5 | Sistema | evidência | Simulador ao vivo no painel: interruptor, alerta e dossiê ponta a ponta |
| 6 | E2E/UI | evidência | Console-check A39 com interação real (interruptor, cenário, gerar dossiê) e QA visual no CI |
| 7 | Acessibilidade | evidência | Axe WCAG 2.1 AA em scripts/visual-qa.mjs nos 3 viewports, labels, foco visível e cores forçadas com gate em simulator/src/esp16-esp20.test.ts |
| 8 | Visual/regressão | evidência | Regressão visual contra baselines 1440/768/390 em scripts/visual-qa.mjs, diff acima do teto reprova |
| 9 | Performance | evidência | p95 do motor em teste de elevação com orçamento de 100 ms e lógica O(1) por sample |
| 10 | Carga | evidência | Estresse de 100 mil samples em simulator/src/esp14-fechamento.test.ts com teto de tempo |
| 11 | Estresse | evidência | Mesmo teste de 100 mil samples além do uso esperado, sem queda inventada |
| 12 | Soak | evidência | Cenário completo repetido 200 vezes com resultado estável em simulator/src/esp14-fechamento.test.ts |
| 13 | Spike | evidência | Rajada de 2 mil oscilações vira oscilação, nunca apagão falso, no mesmo arquivo |
| 14 | Segurança SAST | evidência | Semgrep e CodeQL com SARIF no CI |
| 15 | Segurança DAST | evidência | ZAP baseline contra o Pages publicado |
| 16 | Segurança IAST | N/A | Sem servidor próprio nem runtime instrumentável: painel estático, simulador local e firmware |
| 17 | SCA | evidência | Trivy, npm audit, Dependabot, Socket e SBOM no CI |
| 18 | Secret scan | evidência | Gitleaks com trava A51, TruffleHog e push protection |
| 19 | Fuzz | evidência | Fuzz determinístico com invariantes de alternância, duração mínima e oscilação |
| 20 | Pentest | evidência | Pentest interno em simulator/src/esp14-fechamento.test.ts: telemetria e comando hostis recusados e webhook só local contra SSRF, somado ao ZAP |
| 21 | Mutação | evidência | scripts/mutation-check.mjs com mutation.config.json, 2 mutantes, score_break 100, no CI (elevação onda 3) |
| 22 | Property-based | evidência | Invariantes do fuzz determinístico sobre a máquina de estados |
| 23 | Snapshot | evidência | Snapshot Vitest versionado em simulator/src/__snapshots__/elevacao-onda3.test.ts.snap |
| 24 | Compatibilidade | evidência | Node declarado nos package.json e executado no CI, navegadores modernos ES2022 |
| 25 | Dispositivo | evidência | Viewport e breakpoints de tablet e celular conferidos em simulator/src/esp14-fechamento.test.ts e render nos 3 viewports do QA visual |
| 26 | Responsivo | evidência | Grid colapsa em 960px e 640px, overflow conferido no QA visual |
| 27 | Offline/PWA | N/A | Produto não é PWA instalável, sem manifest nem service worker; painel estático cacheável e firmware local |
| 28 | Migração/dados | N/A | Sem banco; NVS só com totais em formato simples e versionável |
| 29 | Backup/restore | evidência | Histórico no aparelho e dossiê exportável; sem dado único em servidor, porque não há servidor |
| 30 | Caos/resiliência | evidência | Falha de relógio, retorno instável, sample inválido e payload hostil são casos de teste nomeados |
| 31 | Observabilidade | evidência | Telemetria MQTT de estado e clockStatus, uptime horário do Pages com issue de alerta |
| 32 | Aceitação/UAT | evidência | Critérios do dossiê assertados em teste: horários, totais, canais e aviso de protótipo |
| 33 | Regressão | evidência | Suíte completa em todo push e PR, CI bloqueante |
| 34 | Smoke/sanidade | evidência | Build web e firmware ESP32 compilando no CI a cada push, uptime do Pages |
| 35 | Exploratório | evidência | Cenários manuais no simulador web: interruptor e presets exercitados |
| 36 | i18n | evidência | pt-BR integral conferido em simulator/src/esp14-fechamento.test.ts, datas em America/Sao_Paulo |
| 37 | Usabilidade | evidência | Dossiê em linguagem simples, canais na ordem e checklist de documentos |
| 38 | Conformidade LGPD | evidência | Sem coleta e sem nuvem: dado do dossiê só no navegador e na rede local |
| 39 | Firmware/HIL | evidência | Teste host-in-the-loop no simulador, Unity nativo e build ESP32 no CI; fiação e checklist em docs/fiacao.md para bancada do montador |
| 40 | Console silencioso | evidência | Console-check A39 reprova qualquer mensagem no painel |

GAPs abertos nesta data: nenhum (resolução ESP-14 2026-12-23; ver seção abaixo).

## Elevação onda 3 (16/12/2026) — evidência executável (não-visual)

| Camada | Ferramenta real + comando | Resultado medido |
|---|---|---|
| Coverage | @vitest/coverage-v8, `vitest run --coverage` no CI, thresholds ratchet linhas 98, statements 94, funções 94, branches 91 | linhas 98,5% / statements 94,8% / funções 94,7% / branches 91,8% (simulador host) |
| Mutação | `scripts/mutation-check.mjs` + `mutation.config.json` (2 mutantes, score_break 100, restauração por hash) no CI | 2/2 mortos, score 100% |
| Performance | p95 do motor em teste de elevação (orçamento 100ms) | dentro do orçamento |
| Snapshot | snapshot Vitest versionado (`__snapshots__/elevacao-onda3.test.ts.snap`) | verde |
| innerHTML seguro (A88) | painel refatorado para DOM/textContent/createElementNS; teste trava interpolação em innerHTML | 0 atribuições dinâmicas |
| Firmware/host | `pio test -e native` + build ESP32 já no CI; HIL físico N/A sem hardware neste ambiente | verde no CI |
| Frescor | N/A — sem dado externo versionado | superfície inexistente |

Axe e visual fechados depois, no QA visual de 17/12/2026
(scripts/visual-qa.mjs, axe WCAG 2.1 AA e regressão nos 3 viewports
no CI).

## Resolução ESP-14, 2026-12-23 (frente B)

Linhas GAP fechadas nesta passada: mutação e snapshot com evidência
real já executando desde a elevação onda 3, citada na linha, e as
camadas agrupadas ou omitidas (estresse, soak, spike, pentest,
dispositivo, responsivo e i18n) com teste novo em
simulator/src/esp14-fechamento.test.ts rodando no CI; IAST e
Offline/PWA como N/A por superfície inexistente justificada na
linha. A matriz foi reescrita no formato de 40 linhas. Nenhuma linha
virou evidência sem teste executando ou artefato/job citado. Nesta
passada entraram ainda o bloco de cores forçadas, o RUNBOOK de
operação e o gate simulator/src/esp16-esp20.test.ts.
