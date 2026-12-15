# Matriz de testes — luz-caiu (baseline A65)

Cada camada da matriz tem teste/evidência ou N/A por superfície
inexistente. Probabilidade baixa nunca exclui ameaça nem camada.

| Camada | Evidência neste repo |
|---|---|
| Unidade | Vitest (simulator) + Unity nativo (firmware): máquina de estados, relógio, alertas, histórico, dossiê, telemetria |
| Componente | Cenários completos do simulador (apagão Grande SP, piscadas, sem relógio, madrugada) |
| Integração | Web consome o mesmo `simulator/src` do firmware espelhado; build Vite + typecheck |
| Contrato/API | Payloads MQTT validados por `parseTelemetry`/`parseCommand` com testes de payload hostil |
| Sistema | Simulador ao vivo no painel (interruptor → alerta → dossiê) |
| E2E/UI | Console-check A39 com interação real (interruptor, cenário, gerar dossiê) no CI |
| Acessibilidade | HTML semântico, labels, foco visível, aria-pressed/labels; contraste da identidade conferido no design |
| Visual | Identidade própria (noite violeta/amarelo elétrico); linha do tempo SVG |
| Performance/carga | Lógica O(1) por sample; fuzz de 10 mil samples; site estático sem runtime de terceiros |
| Segurança SAST/DAST/SCA/secret | Semgrep + CodeQL (SARIF), ZAP baseline no Pages, Trivy, npm audit, Gitleaks (trava A51), TruffleHog, Socket, zizmor, Scorecard |
| Fuzz/property | Fuzz determinístico com invariantes (alternância queda/retorno, duração mínima, oscilação < confirmação) |
| Mutação | GAP nomeado (auditoria quíntupla 15/12/2026: "N/A formal" é inválido, a superfície existe) — dono Pôti, prazo 2026-12-21 |
| Snapshot | GAP nomeado (auditoria quíntupla 15/12/2026: sem snapshot automatizado) — dono Pôti, prazo 2026-12-21 |
| Compatibilidade/responsivo | Layout responsivo (grid colapsa), navegadores modernos (ES2022) |
| Offline/PWA | Site estático cacheável pelo navegador; sem service worker (sem dado autenticado a proteger) |
| Migração/dados | N/A — sem banco; NVS só com totais, formato simples e versionável |
| Backup/restore | Histórico no aparelho + dossiê exportável; sem dado único insubstituível no servidor (não há servidor) |
| Caos | Falha de relógio, retorno instável, sample inválido e payload hostil são casos de teste nomeados |
| Observabilidade | Telemetria MQTT de estado/clockStatus; uptime horário do Pages com issue de alerta |
| Aceitação | Critérios do dossiê (horários, totais, canais, aviso de protótipo) assertados em teste |
| Regressão | Suíte completa roda em todo push/PR (CI bloqueante) |
| Smoke | Build web + firmware ESP32 compilando no CI a cada push |
| Exploratório | Cenários manuais no simulador web (interruptor e presets) |
| i18n | pt-BR integral (público brasileiro); datas em America/Sao_Paulo |
| Usabilidade | Dossiê em linguagem simples, canais na ordem, checklist de documentos |
| LGPD | Sem coleta, sem nuvem, dado do dossiê só no navegador/rede local do usuário |
| Firmware/HIL | Build ESP32 + testes Unity nativos no CI; HIL físico N/A neste ambiente (sem hardware) — fiação e checklist documentados para validação em bancada pelo montador |

Correção A65 (15/12/2026): Mutação e Snapshot viraram GAP nomeado (dono Pôti, prazo 2026-12-21). Camadas agrupadas/omitidas nesta matriz (Estresse, Soak, Spike, IAST, Pentest, Dispositivo, Responsivo, i18n como linhas próprias) ficam como GAP nomeado de reescrita no formato de 40 linhas — dono Pôti, prazo 2026-12-21. GAP não é conformidade; HIL físico segue N/A por hardware inexistente neste ambiente.
