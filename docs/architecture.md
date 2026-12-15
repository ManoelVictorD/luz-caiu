# Arquitetura — luz-caiu

## Visão geral

Três peças, uma única lógica:

- **`firmware/`** — ESP32 (Arduino/PlatformIO). Amostra o sensor isolado
  a cada 500 ms, decide localmente, alerta por LED/buzzer/MQTT/webhook
  local e persiste totais em NVS. Sem Wi-Fi, continua registrando
  (duração exata, horário declarado incerto).
- **`simulator/`** — a mesma lógica em TypeScript puro e testado:
  máquina de estados queda/retorno, saúde do relógio, alertas, histórico,
  dossiê e validação de telemetria/comandos. É o espelho executável do
  firmware e a fonte da verdade dos comportamentos.
- **`web/`** — painel Vite estático que roda o simulador no navegador:
  interruptor ao vivo, cenários, celular de alertas e gerador de dossiê.
  Zero dependências de runtime, zero requisições externas.

## Decisões centrais

1. **Debounce assimétrico** (queda 5 s, retorno 10 s): confirmar rápido
   o problema e devagar a recuperação evita registro picotado em
   retorno instável — o caso real do apagão da Grande SP.
2. **Instante registrado = início da transição**, não da confirmação:
   o dossiê diz quando a luz caiu, não quando o aparelho teve certeza.
3. **Duração monotônica, parede só para exibição**: NTP pode corrigir a
   hora no meio do apagão; a duração não pode andar para trás.
4. **Incerteza declarada**: sem NTP ou com sincronia velha/salto, o
   registro marca o horário como incerto em vez de fingir precisão.
5. **Local primeiro**: decisão e alerta funcionam sem rede; MQTT e
   webhook são só para endereços locais, com validação estrita.
6. **Sem alocação dinâmica no histórico do firmware**: anel fixo de 64
   registros; totais em NVS sobrevivem a reboot.

## Fluxo de um apagão

Sensor some → suspeita (5 s) → **queda confirmada** (alerta + LED
piscando + marco zero) → marcos 30 min/2 h/6 h → sensor volta →
suspeita de retorno (10 s estáveis) → **retorno** com duração total →
histórico/NVS atualizados → dossiê gerável com os horários.
