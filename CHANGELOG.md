# Changelog — luz-caiu

## 1.0.0 — 2026-12-15

- Lançamento: firmware ESP32 (sensor isolado, debounce queda 5 s /
  retorno 10 s, NTP com declaração de incerteza, alertas 0/30 min/2 h/6 h,
  MQTT + webhook só locais, histórico em anel + NVS), simulador
  TypeScript espelhado e testado, painel web com cenários (inclui o
  apagão da Grande SP de 07/12/2026) e gerador de dossiê para
  distribuidora/ANEEL/Procon.
- Ressalva registrada: canário A49 tentado nas duas rotas web em
  15/12/2026 e travado sem token; plantio pendente (README/THREAT-MODEL).
