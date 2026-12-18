# Modelo de ameaças — luz-caiu

Superfícies: firmware ESP32 na rede local (Wi-Fi, MQTT, webhook),
simulador web estático no GitHub Pages, cadeia de suprimentos do CI.
Não há back-end, banco de dados, contas de usuário nem dado pessoal
armazenado pelo projeto.

## Ameaças e controles

| Ameaça | Controle |
|---|---|
| Choque/incêndio por ligação direta na rede | Detecção só por sensor isolado; aviso no README, SECURITY, firmware e docs/fiacao.md; nenhum esquema de ligação direta é publicado |
| Registro adulterado/inventado | Debounce com instantes do primeiro sample; duração monotônica; horário incerto declarado sem NTP; dossiê declara ser protótipo não certificado |
| Comando MQTT malicioso | Validação estrita (só `testar`/`gerar-dossie`, payload ≤ 512 B); nenhum comando apaga histórico ou muda configuração |
| Webhook para a internet (exfiltração) | Firmware recusa URL não-local (192.168/10/172.16-31/localhost); simulador valida igual, incluindo recusa de credencial embutida na URL |
| Segredo no repositório | `secrets.h` no `.gitignore`; Gitleaks com trava A51, TruffleHog verified/unknown, secret scanning + push protection |
| Dependência comprometida | Lockfiles, npm audit bloqueante, trava de versões comprometidas (A36), Socket Firewall, Dependabot com cooldown de 7 dias, Actions fixadas por SHA + actions.lock verificado |
| XSS/clique no simulador | CSP restritiva via meta, frame-buster, zero dependências de runtime, entrada do dossiê sanitizada (controle/pipe/teto), console silencioso verificado (A39) |
| Falha de relógio virar "prova" errada | Classificação sincronizado/incerto/sem-relógio; salto de parede detectado; duração nunca depende da parede |
| Aparelho morre no apagão (sem registro) | Alimentação por power bank/bateria documentada; totais persistidos em NVS a cada retorno |
| CI comprometido | Permissões mínimas por job, checkout sem credencial persistida, zizmor, Semgrep/Trivy/CodeQL com SARIF, Scorecard, ZAP no site publicado |

## Cobertura por catálogo (baseline A57–A64)

- **A57 catálogo de ameaças:** injeção (entrada do dossiê e comandos
  MQTT sanitizados/validados), XSS (CSP + sem HTML de terceiros),
  supply-chain (pins, lock, cooldown, Socket), segredos (Gitleaks +
  TruffleHog + push protection), DoS local (payload limitado, sem
  servidor exposto), adulteração de registro (monotônico + declaração
  de incerteza). N/A por superfície inexistente: SQL, autenticação de
  usuário, sessão, upload, pagamento — não há back-end.
- **A58 ASVS por risco:** nível de aplicação estática/local; controles
  de validação de entrada e configuração aplicados onde há superfície.
- **A59 LLM/agente:** N/A — o projeto não usa IA nem processa prompt.
- **A60 KEV diário:** dependências vigiadas por Dependabot alerts +
  security updates e auditoria bloqueante no CI.
- **A61 SLSA/proveniência:** SBOM CycloneDX gerado no CI; Actions por
  SHA com lockfile verificado; sem artefato binário publicado.
- **A62 superfícies:** firmware (rede local), web estática, CI — todas
  listadas acima com controle ou N/A justificado.
- **A63 humano:** o risco maior é elétrico e de interpretação do
  registro; mitigado por avisos repetidos e honestidade do dossiê.
- **A64 resposta exercitada:** plano em docs/INCIDENT-RESPONSE.md.

## Canário (A49)

- **Canary token (A49) PLANTADA 15/12/2026:** https://a7s0ltegwkdgliprpvn9b7i2w.canarytokens.com/ — alerta para o
  e-mail de monitoramento do mantenedor se acessada/resolvida. Token
  criado em canarytokens.org (memo `luz-caiu-readme`); tipo URL/DNS,
  nunca credencial; nunca acessada por nós. O token de gestão (auth)
  não está no repo. A trava `.github/workflows/canary-trava.yml`
  reprova se a URL sumir do README ou deste arquivo.

## Correção 15/12/2026 (auditoria quíntupla)

- MQTT no padrão seguro (ESP-09, 18/12/2026): TLS 8883 com CA fixada + credencial por dispositivo, fail-closed sem CA/credencial (não conecta e avisa no Serial; nunca `setInsecure`, nunca anônimo); texto claro 1883 só na bancada local explícita, sem credencial e sem subscribe de comando. Comando validado por tópico exato + payload JSON exato, espelhando `parseCommand` do simulador.
- A49: criada `.github/workflows/canary-trava.yml` (com entrada em `workflows:` do actions.lock; checkout já constava em `dependencies:`). Ela FALHA até o canário ser plantado com o cartão do Manoel — comportamento correto, nenhum token inventado.
