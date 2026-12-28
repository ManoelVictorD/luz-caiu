# Privacidade — Luz Caiu — prova do tempo sem energia

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local.** O que a interface guarda no navegador
  (localStorage/IndexedDB, quando usa) serve só ao funcionamento no
  próprio dispositivo, com expiração e caminho de apagar/exportar na
  própria interface quando há dado do usuário.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.

## Encarregado pelo tratamento, artigo 41 da LGPD, registro de 2026-12-28

O fluxo real deste produto é registro de queda de energia da própria casa: o dispositivo guarda instantes de queda e retorno, acende LED, apita e, se quem usa configurar, publica telemetria no broker MQTT e no webhook da rede local que a própria pessoa escolheu. A página e o simulador tratam o histórico no navegador. Não há servidor do projeto recebendo esse histórico nem telemetria de terceiros.

Encarregado indicado para este repositório: o mantenedor do projeto, conta ManoelVictorD no GitHub, no papel de canal de comunicação com titulares e com a ANPD para este produto. Canal real já existente: issue pelos templates do repositório, conforme o SUPPORT.md, sem endereço, sem histórico de queda e sem credencial de broker. Vulnerabilidade segue o canal privado do SECURITY.md.

Apagar o histórico no dispositivo e no navegador encerra o tratamento; broker e webhook configurados por quem usa ficam sob as regras de quem os opera.
