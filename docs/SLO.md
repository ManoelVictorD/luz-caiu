# SLO e recuperação — Luz Caiu — prova do tempo sem energia

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Encerramento gracioso, decisão de 2026-12-28, ESP-10

Não há processo servidor para drenar: o firmware é laço embarcado no ESP32, sem sistema operacional de processo, sem sinal de término e sem conexão de usuário atendida; ele é cliente MQTT e de webhook na rede local. A célula é N/A nomeado com esta decisão registrada, e a proteção equivalente é outra: watchdog de tarefa de 30 segundos reinicia laço travado, e o histórico de queda é gravado de forma persistente a cada evento confirmado.

Números próprios: amostra do sensor a cada 500 milissegundos, telemetria a cada 60 segundos e confirmação de queda após 5 segundos, então desligar o aparelho perde no máximo a janela ainda não confirmada, nunca o histórico já gravado. Gatilho de revisão: se o dispositivo ganhar servidor local de configuração, ele nasce com encerramento ordenado e prazo declarados aqui.

## Quando chamar uma pessoa (ESP-20, 2026-12-29)

Chama uma pessoa o registro que montar dossiê com horário de queda
ou de retorno diferente do que o sensor gravou, ou a página que
apresentar o protótipo como medidor certificado. Urgência: o dossiê
vai para distribuidora, ANEEL ou Procon com prazo de reclamação, e
horário errado derruba a prova do morador. Ação possível: corrigir a
montagem do registro, republicar a página e avisar no próprio dossiê
o que mudou. Impacto visível: a prova errada sai impressa com o nome
de quem reclama. Simulador lento ou captura de QA falhando, sem
efeito no registro, não acorda ninguém.
