# Produto — Luz Caiu — prova do tempo sem energia



## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## ESP-01 Produto: práticas de 19 a 25/12/2026 (passada de 25/12/2026)

Registro de produto sem número inventado: hipótese aparece como hipótese, sem amostra, usuário ou métrica afirmada. Medição é local quando existir, sem telemetria de terceiros.

### Feature toggles com ciclo de vida

Fonte: Hodgson e Fowler, Feature Toggles. Todo toggle admitido tem tipo, dono, prazo ou condição de remoção e teste nos dois estados; experimento só liga com hipótese e métrica de guarda registradas antes.

| Toggle | Tipo | Dono | Remoção | Teste nos dois estados |
|---|---|---|---|---|
| alertas por marco de duração | ops kill switch | mantenedor | sem remoção, marcos revisados se houver spam relatado | marco ligado avisa uma vez e desligado silencia, teste nos dois estados |
| simulador sem hardware | release | mantenedor | remover só se o firmware cobrir o mesmo teste | simulador ligado reproduz queda e desligado não registra |

### Árvore de oportunidade e solução (OST)

North Star (definição registrada, sem telemetria afirmada): quedas registradas com horário confiável e dossiê montado, prontos para pedir compensação sem reconstruir a noite de memória. Definição registrada sem telemetria coletada hoje; medição local, sem inventar dado.

Oportunidades a partir da dor real:
- morador não prova quanto tempo ficou sem energia
- queda curta e oscilação viram registro falso ou spam de alerta
- relógio sem sincronia enfraquece a prova
- dossiê para distribuidora, ANEEL e Procon exige juntar pedaços soltos

Soluções comparadas:

| Solução | Decisão | Motivo |
|---|---|---|
| ESP32 com debounce, NTP, alertas espaçados e dossiê pronto, com simulador sem hardware | adotada | prova o tempo e deixa testar antes de montar |
| anotar de memória e fotografar o relógio | descartada | não prova duração nem horário com firmeza |
| depender só do registro da distribuidora | descartada | quem deve compensar não pode ser a única fonte |
| alerta a cada oscilação | descartada | spam faz o morador desligar o aviso |

Hipótese e teste de suposição com limiar antes de construir: dossiê pronto com tabela de quedas faz o morador protocolar sem reescrever a história. Teste: simulador com queda plantada e leitura do dossiê gerado; limiar hipotético de identificar início, retorno e duração sem ajuda. Sem amostra coletada.

### Kano (hipótese, sem amostra)

Classificação hipotética nas classes obrigatória, desempenho, atrativa, indiferente e reversa, sem questionário aplicado e sem coeficiente inventado. Regra de decisão: obrigatória incompleta reprova lançamento; indiferente e reversa só permanecem ou são recusadas com a justificativa registrada.

| Funcionalidade | Classe Kano | Justificativa |
|---|---|---|
| detecção com debounce honesto de 5 segundos | obrigatória | oscilação não pode virar queda falsa |
| horário sincronizado por NTP quando há rede | obrigatória | prova sem horário confiável perde força |
| alertas espaçados caiu, 30 min, 2 h, 6 h e voltou | desempenho | aviso certo na hora certa, sem spam |
| histórico das últimas 64 quedas no aparelho | desempenho | mais memória cobre mês de apagões |
| dossiê pronto para distribuidora, ANEEL 167 e Procon | atrativa | transforma registro em pedido protocolável |
| simulador completo no navegador sem hardware | atrativa | testa a ideia antes de comprar peça |
| exportação CSV ou JSON do histórico | indiferente | útil para planilha; mantida por custo baixo no roteiro |
| cor do gráfico do simulador | indiferente | não decide a prova; justificativa registrada |
| promessa de compensação garantida | reversa | quem decide é a distribuidora; recusada |
| alerta repetido a cada minuto | reversa | gera spam e desligamento; recusado |

### CD3: custo de atraso dividido pela duração

Custo de atraso por semana em ordem de grandeza declarada como estimativa de produto, unidade relativa de 1 a 10, sem dado financeiro medido. Duração até resultado utilizável em semanas. Fila ordenada da maior para a menor razão; dependência obrigatória e item de data fixa não são substituídos pela razão.

| Item candidato | Custo de atraso por semana (estimativa) | Duração até utilizável (semanas) | CD3 |
|---|---:|---:|---:|
| exportação do histórico em CSV e JSON pelo MQTT | 7 | 1 | 7,00 |
| dossiê em PDF com hash do registro para integridade | 9 | 2 | 4,50 |
| guia de montagem com foto de cada ligação conferida | 6 | 2 | 3,00 |
| RTC externo DS3231 opcional para meses sem Wi-Fi | 8 | 3 | 2,67 |
| resumo mensal de quedas para comparar meses | 4 | 2 | 2,00 |

### Pré-mortem

Premissa: daqui a um ano o produto fracassou de forma espetacular e pública. Causas plausíveis específicas, cada uma convertida em mitigação, sinal de alerta precoce ou decisão registrada, com dono:

- Causa: relógio dessincronizado invalida o horário da queda. Resposta: mitigação: NTP pool.ntp.br e marca de consciência do horário; dono: mantenedor.
- Causa: debounce curto registra oscilação como apagão. Resposta: sinal precoce: registro de quedas de segundos repetidas; decisão: manter 5 segundos declarados; dono: mantenedor.
- Causa: alerta vira spam e o morador silencia o canal. Resposta: mitigação: uma vez por marco, sem repetição; dono: mantenedor.
- Causa: histórico em anel apaga a queda que importava. Resposta: sinal precoce: contador perto de 64; decisão: exportação no roteiro antes de prometer arquivo eterno; dono: mantenedor.
- Causa: dossiê é lido como garantia de compensação. Resposta: mitigação: texto diz prova do tempo, decisão é da distribuidora; dono: mantenedor.

### Mapeamento de suposições

Cada crença classificada em desejabilidade, viabilidade ou factibilidade e posicionada por importância e evidência observável. O quadrante importante e sem evidência é testado primeiro; opinião sem observação conta como ausência de evidência.

| Suposição | Tipo | Importância | Evidência | Teste do quadrante importante sem evidência | Decisão registrada |
|---|---|---|---|---|---|
| morador quer prova do tempo para pedir compensação | desejabilidade | alta | baixa | simulador com queda plantada e dossiê lido por pessoa nova | perseverar se o dossiê for entendido; pivotar o texto se não |
| ESP32 com debounce separa queda de oscilação | viabilidade | alta | média | simulação de oscilação curta sem registro falso | perseverar com debounce provado |
| montagem caseira é viável com o guia de fiação | factibilidade | média | baixa | seguir docs/fiacao.md e registrar ponto de dúvida | pivotar o guia no ponto de dúvida |
| alerta espaçado mantém o canal ligado | desejabilidade | média | baixa | sequência simulada de marcos sem repetição | perseverar se nenhum marco repetir |
| NTP basta para horário confiável na maioria das casas | viabilidade | média | média | queda simulada com e sem rede comparadas | RTC opcional se sem rede falhar |
| dossiê atende distribuidora, ANEEL e Procon sem reescrita | factibilidade | alta | baixa | conferir campos pedidos em cada canal citado | ajustar campos com fonte, sem inventar exigência |

### Mapa de impacto

Objetivo mensurável no centro, atores que podem ajudar ou bloquear, impacto como mudança de comportamento observável, entregável ligado a impacto nomeado e suposição testável, sem entrega órfã. Fonte: Gojko Adzic, Impact Mapping. Replanejamento registrado quando o impacto for atingido ou a entrega não mover o comportamento.

Objetivo: quedas registradas com horário confiável e dossiê montado, prontos para pedir compensação sem reconstruir a noite de memória.

| Ator | Impacto (comportamento observável) | Entregável | Suposição testável |
|---|---|---|---|
| morador | protocola com dossiê em vez de relato de memória | dossiê com tabela de quedas e identificação | o dossiê é entendido sem ajuda no simulador |
| distribuidora | recebe início, retorno e duração registrados | registro com horário NTP | horário sincronizado reduz disputa |
| mantenedor | corrige debounce e alerta com caso simulado | simulador sem hardware | simulação reproduz o defeito |
| quem monta | testa no simulador antes de comprar o ESP32 | simulador completo no navegador | simular antes reduz montagem abandonada |
