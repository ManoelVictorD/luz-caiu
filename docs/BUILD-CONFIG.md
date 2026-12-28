# Configuração aprovada de construção: Luz Caiu

Registro de 2026-12-28, prática PW.6 do NIST SSDF, para o firmware ESP32 que prova o tempo sem energia e para o simulador que espelha a lógica.

## Configuração aprovada

- Firmware com PlatformIO 6.2.0 no CI, plataforma espressif32 6.10.0 pinada no platformio.ini, framework Arduino, partições OTA A e B e nível de depuração do núcleo em zero.
- Única biblioteca de firmware é PubSubClient 2.8 para MQTT; segredo de Wi-Fi e de broker vive em secrets.h fora do repositório, com exemplo sem valor real.
- Testes nativos Unity rodam a lógica pura sem hardware, e o CI compila o alvo esp32dev, assina e verifica o pacote OTA e confere o secure boot no binário.
- Simulador em TypeScript com Vitest e tsc sem emissão, dependências travadas no simulator/package-lock.json; página web construída separada do firmware.
- CI com Gitleaks, Trivy, Semgrep, CodeQL, npm audit, Socket, Zizmor, SBOM, Scorecard e ZAP sobre a página; Actions fixadas por SHA completo.
- Chave de assinatura OTA e material de provisionamento nunca entram na construção pública; o CI usa segredo do GitHub só para assinar e verificar.

## Achados triados nesta passada

- Achado: o modo Wi-Fi não era declarado, então o ponto de acesso podia existir por padrão da pilha. Correção nesta passada: estação explícita e interfaces não usadas nomeadas e desligadas.
- Achado: a porta serial imprime diagnóstico em bancada. Decisão: console ROM e JTAG seguem travados no provisionamento, e a serial não aceita comando.
- Achado: nenhuma biblioteca foi trocada; subir a plataforma espressif32 exige recompilar, rodar o teste nativo e rever o pacote OTA assinado.
