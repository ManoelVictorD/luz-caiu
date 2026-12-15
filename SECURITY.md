# Segurança — luz-caiu

## Reportar vulnerabilidade

Use o **private vulnerability reporting** do GitHub (aba Security →
"Report a vulnerability") ou escreva para victorduarterabelo@gmail.com.
Resposta em até 7 dias; correção de falha crítica em até 24 h após a
confirmação, com registro no CHANGELOG sem detalhe explorável até a
correção estar publicada.

## O que o projeto faz com dados

- **Site/simulador:** estático, zero requisições a terceiros, zero
  coleta. Os dados do dossiê que você digita ficam no seu navegador.
- **Firmware:** publica telemetria e alertas só na sua rede local
  (MQTT do seu broker e/ou webhook local — endereço externo é recusado).
  Credenciais de Wi-Fi/MQTT vivem em `firmware/src/secrets.h`, que nunca
  é commitado (está no `.gitignore`).
- **Registro de quedas:** fica no aparelho (memória/NVS) e no seu broker
  local. Nada é enviado para a nuvem por este projeto.

## Aviso de segurança elétrica

Este é um protótipo caseiro, **não é medidor certificado**. Nunca ligue
o ESP32 ou qualquer fio dele direto na rede elétrica (127/220 V): risco
de morte e incêndio. A detecção de energia é por sensor isolado
(optoacoplador próprio ou fonte USB monitorada) — ver
[docs/fiacao.md](docs/fiacao.md). Na dúvida, não monte: use o simulador.

## Canário (A49)

A criação do token canário em canarytokens.org foi tentada em 15/12/2026
pelas duas rotas web e travou sem retornar token. Nenhuma URL foi
inventada ou acessada; o plantio está pendente para commit próprio e
registrado no README e no THREAT-MODEL.
