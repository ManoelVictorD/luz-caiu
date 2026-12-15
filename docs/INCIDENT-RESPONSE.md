# Resposta a incidentes — luz-caiu

## Cenários

1. **Registro errado no ar** (horário/duração incorretos no simulador ou
   firmware): reproduzir com teste, corrigir na mesma passada, publicar
   e registrar no CHANGELOG. Se o erro afeta dossiês já gerados, declarar
   no README qual versão estava errada e o que muda.
2. **Vulnerabilidade no código**: reproduzir, corrigir, publicar;
   detalhe explorável só depois da correção no ar (ver SECURITY.md).
3. **Dependência comprometida**: CI barra versões conhecidas e o Socket
   Firewall bloqueia pacote malicioso na instalação; em incidente, fixar
   versão limpa ou remover (são só de desenvolvimento).
4. **Site fora do ar**: uptime horário abre issue; verificar Deploy
   Pages e status do GitHub Pages. O firmware não depende do site.
5. **Segredo vazado**: rotacionar imediatamente (TruffleHog verifica
   validade), revogar, e só depois limpar o histórico.
6. **Relato de risco elétrico** (montagem insegura inspirada no
   projeto): reforçar avisos no README/fiacao.md na mesma passada e,
   se algum esquema ambíguo existir, removê-lo.

## Contato

victorduarterabelo@gmail.com ou private vulnerability reporting do
GitHub. Ver [SECURITY.md](../SECURITY.md).
