# Changelog — luz-caiu

## Não lançado — segurança ESP-09 (2026-12-18)

- **MQTT com TLS no padrão seguro:** o firmware só tinha cliente em
  texto claro (1883) — usuário/senha MQTT legíveis na LAN. Agora o
  padrão é TLS na 8883 (`WiFiClientSecure` + CA fixada em
  `MQTT_CA_CERT`) com credencial por dispositivo, fail-closed sem CA
  ou sem credencial (decisão pura `MqttTransportDecision` em
  `firmware/src/mqtt_guard.h`, com testes Unity). Texto claro na 1883
  só com a flag explícita de bancada local
  `MQTT_BENCH_PLAINTEXT_LOCAL=1`, broker local, sem credencial real e
  sem subscribe de comando — modo de teste inseguro, nunca instalação.
  Configuração antiga em claro é recusada (registro local continua);
  migre o broker para TLS 8883 e preencha CA + usuário/senha em
  `secrets.h`.

## 1.0.0 — 2026-12-15

- Lançamento: firmware ESP32 (sensor isolado, debounce queda 5 s /
  retorno 10 s, NTP com declaração de incerteza, alertas 0/30 min/2 h/6 h,
  MQTT + webhook só locais, histórico em anel + NVS), simulador
  TypeScript espelhado e testado, painel web com cenários (inclui o
  apagão da Grande SP de 07/12/2026) e gerador de dossiê para
  distribuidora/ANEEL/Procon.
- Ressalva registrada: canário A49 tentado nas duas rotas web em
  15/12/2026 e travado sem token; plantio pendente (README/THREAT-MODEL).
