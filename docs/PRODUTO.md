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

## Teste de porta falsa e sensibilidade de preço, 28/12/2026

### Teste de porta falsa

Funcionalidade candidata, ainda sem demanda provada: aviso automático para a distribuidora pelo próprio aparelho, com protocolo gerado sem montar o dossiê à mão. Ponto de entrada real, no lugar onde a necessidade aparece: botão no simulador do navegador, logo depois de montar um dossiê de exemplo, sugerindo disponibilidade sem afirmar que já existe. Hipótese declarada antes de qualquer exposição: quem simulou a queda quer protocolar sem copiar texto para outro canal. Limiar de decisão definido antes da exposição: construir só se, numa janela de 21 dias, os pedidos de aviso forem pelo menos 30 e superarem metade dos cliques registrados, com expostos, cliques e pedidos de aviso contados na janela e anotados nesta seção antes de decidir. O clique leva a aviso honesto de que ainda não existe, com pedido de aviso opcional, sem cobrar por algo inexistente e sem coletar dado além do pedido. Registro do resultado: não executado até 28/12/2026, nenhum número de expostos, cliques ou pedidos é afirmado; quando a janela rodar, hipótese, limiar, contagens e decisão tomada entram nesta seção. Retirada: a porta sai do lugar de exposição ao fim da janela, construída ou não a funcionalidade, e não fica no ar como promessa.

### Sensibilidade de preço de Van Westendorp

Decisão de preço ainda sem faixa provada. Conceito precificado, declarado antes da coleta: kit montado e testado, com ESP32, sensor isolado e caixa, pronto para ligar na tomada sem soldar nada. Unidade de cobrança: reais por kit, compra única por residência. Perfil de quem responde: morador que já perdeu aparelho ou alimento em queda de energia. Tamanho da amostra planejado: estimativa de planejamento: 40 respostas válidas antes de ler qualquer faixa. As quatro perguntas abertas, nesta ordem de leitura: a que preço seria barato demais, a ponto de duvidar da qualidade; a que preço seria barato; a que preço seria caro; a que preço seria caro demais para considerar. Resposta fora da ordem crescente entre as quatro é contada como inválida, registrada com o motivo e fora das curvas, pelo critério declarado aqui antes da coleta. Com as respostas válidas, as curvas acumuladas das quatro respostas definem a faixa aceitável entre o ponto de barateza marginal e o ponto de encarecimento marginal; o ponto de indiferença e o ponto ótimo entram só como referência de percepção, nunca como demanda provada. A decisão final cruza a faixa com custo, margem e teste real de compra antes de qualquer preço publicado. Registro: coleta não executada até 28/12/2026; conceito, unidade, perfil e amostra planejada ficam registrados aqui, e respostas inválidas, curvas, os quatro pontos e a decisão tomada entram nesta seção quando a coleta rodar. Nenhum preço, demanda ou resultado é afirmado sem essa prova.

## Análise conjunta de escolha, 30/12/2026
Pergunta registrada antes de qualquer coleta: fechar o formato do kit que registra queda e retorno da energia sem supor se o morador prefere aparelho pronto, alerta ou dossiê mais completo? A resposta vem de escolhas entre perfis completos, nunca de nota isolada para cada atributo, porque é na troca entre perfis que o peso real aparece.
Quem escolhe: morador que já perdeu aparelho ou alimento em queda de energia e precisa provar o tempo sem luz. Só entra na amostra quem vive a situação descrita, e a triagem é registrada junto das respostas.
Atributos e níveis, todos tirados do produto real e das candidatas já registradas neste documento:
- forma de entrega do aparelho: kit montado e testado, pronto para ligar na tomada sem soldar; ou placa com ESP32 e sensor para montar; ou só o projeto aberto para quem já tem as peças.
- alerta no celular: na queda e no retorno, sem repetição; ou só no retorno; ou nenhum alerta, só o registro guardado.
- dossiê para pedir compensação: pronto para distribuidora, ANEEL e Procon com queda, retorno e duração; ou só a lista de horários para montar o pedido à mão; ou nenhum dossiê.
- registro durante a falta de energia: horário de queda e de retorno guardados no aparelho mesmo sem internet; ou dependente do celular por perto; ou só quando a energia volta.
- preço do kit por residência: menor, intermediário ou maior dentro da faixa que a coleta de sensibilidade de preço vier a indicar, sem valor fechado antes dela.
Proibição declarada antes de montar os perfis: nenhum perfil promete compensação paga pela distribuidora nem aviso automático protocolado em nome do morador, porque o produto prova o tempo sem energia e monta o dossiê, e a decisão de pagar é da distribuidora. Combinação proibida não entra em perfil nenhum, nem para testar limite.
Como a escolha é feita: cada tarefa mostra perfis completos combinados e a saída de não escolher nenhum, sem pergunta direta sobre preço nem sobre atributo solto. estimativa de planejamento: 10 tarefas por pessoa, ordem embaralhada entre participantes e uma tarefa repetida de conferência para marcar incoerência antes de qualquer leitura.
Hipótese declarada antes da coleta: o kit pronto sem soldar e o dossiê pronto pesam mais que o alerta, e quem já perdeu aparelho aceita preço maior pelo conjunto que pela placa solta. Hipótese é aposta registrada, não resultado.
Amostra alvo: estimativa de planejamento: 40 pessoas válidas do perfil acima, antes de ler qualquer utilidade. É estimativa de planejamento declarada como estimativa, não contagem de gente já ouvida.
Leitura, só depois da coleta: utilidades parciais por nível de cada atributo e importância relativa de cada atributo calculadas das escolhas, com a incerteza declarada ao lado. Simulação de perfil novo só dentro dos níveis testados, nunca extrapolando nível que ninguém escolheu. A decisão final cruza utilidade e importância com custo de construir e manter cada nível e com teste real de compra, porque escolha declarada em tarefa não é compra.
Registro: análise NÃO executada até 30/12/2026, sem coleta, sem respondente e sem utilidade calculada. Nenhum número de demanda, preferência ou preço é afirmado aqui. Quando a coleta rodar, amostra real, tarefas aplicadas, utilidades parciais, importância relativa, simulações dentro dos níveis testados e a decisão tomada entram nesta seção, e a hipótese acima é conferida contra o resultado.

## Priorização MoSCoW por prazo fixo, 31/12/2026

Prazo fechado nomeado: o kit de prova do tempo sem energia pronto para o morador montar e testar em casa, com simulador no navegador conferido, fechado em seis semanas contadas da abertura do ciclo de entrega. A data desse marco não se move quando o trabalho aperta; quem cede é o escopo, rebaixando ou cortando requisito pelas categorias abaixo. Nenhuma data de cliente, demanda, usuário, métrica ou preço é afirmada aqui como fato: o marco é a entrega do próprio produto, e a classificação vale para esse prazo.

Repartição do esforço do prazo: Must Have com 58 por cento, abaixo do teto de sessenta por cento; Should Have com 22 por cento; Could Have com 20 por cento, em torno de vinte por cento como contingência que absorve atraso sem tocar no núcleo. Must Have só entra quando, sem o item, a entrega perde o sentido ou fica ilegal, insegura ou inviável.

### Must Have, sem o qual a entrega não sai neste prazo

- detecção de queda e retorno com espera honesta, piscada curta registrada como oscilação e nunca como apagão inventado: sem essa distinção o registro mente sobre o tempo sem luz e o dossiê perde credibilidade diante da distribuidora.
- duração medida no relógio monotônico e horário declarado incerto quando não há sincronia de rede: ajuste de hora no meio do apagão não pode fazer a duração andar para trás, senão a prova nasce inválida.
- aviso de segurança elétrica no material de montagem, proibindo ligar o ESP32 direto na rede e exigindo sensor isolado: sem esse aviso a montagem caseira fica perigosa para quem segue o guia, e entrega insegura não sai.

### Should Have, importante e cortável se o prazo apertar

- alertas no celular na queda, em marcos de espera e no retorno, uma vez cada e sem repetição: o morador acompanha de longe, mas o registro guardado já sustenta o pedido de compensação.
- dossiê completo com tabela de quedas, totais e checklist do que pedir: encurta o caminho até distribuidora, ANEEL e Procon, embora a lista de horários sozinha já prove o fato.

### Could Have, contingência em torno de vinte por cento do esforço

- registro de oscilações curtas agrupado por dia como retrato da qualidade da rede: enriquece a conversa com a distribuidora e só entra com a folga de contingência do prazo.
- exportação do histórico em arquivo aberto para guardar fora do aparelho: facilita arquivo pessoal de longo prazo, sem ser condição para provar a queda atual.

### Won't Have this time, exclusão registrada para este prazo

- promessa de compensação paga ou protocolo automático em nome do morador: exclusão registrada para este prazo: quem decide pagar é a distribuidora, e o produto prova o tempo sem energia, não decide o ressarcimento.
- medição apresentada como medidor certificado da distribuidora: exclusão registrada para este prazo: o protótipo caseiro é registro organizado do consumidor, e se apresentar como medição oficial seria ilegal e falso.

Atraso de peça ou de teste de bancada corta primeiro os itens de contingência e depois os desejáveis, nesta ordem, e a data do marco não se move. Reclassificação de qualquer requisito exige registro datado aqui, com motivo, e item excluído só retorna em ciclo novo com decisão escrita.

## Pontuação RICE e OKR, 01/01/2027

### Pontuação RICE das iniciativas candidatas (A198)

A prova do tempo sem luz só vale se o morador conseguir montar, registrar e apresentar o histórico sem risco elétrico e sem depender de boa vontade da distribuidora. As candidatas foram ordenadas pensando nessa cadeia inteira, do sensor isolado ao dossiê entregue.

Período nomeado: trimestre. Alcance em domicílios acompanhados estimados no cenário de planejamento: número declarado como estimativa de planejamento para comparar candidatas, nunca métrica de usuário, demanda ou receita afirmada como fato, porque não há medição de uso registrada neste documento. Impacto por pessoa na escala fixa de 3 maciço, 2 alto, 1 médio, 0,5 baixo e 0,25 mínimo. Confiança em 100, 80 ou 50 por cento conforme a evidência da estimativa. Esforço total de produto, design e engenharia em pessoas-mês, com mínimo de meio mês. Fórmula refeita em cada linha: pontuação igual a alcance vezes impacto vezes confiança, dividido pelo esforço.

| Iniciativa candidata | Alcance estimado | Impacto | Confiança | Esforço em pessoas-mês | Pontuação RICE |
|---|---|---|---|---|---|
| alerta de retorno com a duração total do apagão já calculada no celular | 340 | 1 | 80 por cento | 0,5 | 544 |
| exportação do histórico em CSV e JSON pelo MQTT para guardar fora do aparelho | 260 | 1 | 80 por cento | 0,5 | 416 |
| relógio externo DS3231 opcional para horário certo mesmo sem Wi-Fi por meses | 140 | 2 | 80 por cento | 1 | 224 |
| dossiê em PDF assinado com hash do registro para conferir integridade da prova | 300 | 2 | 50 por cento | 1,5 | 200 |
| oscilações curtas agrupadas por dia como retrato da qualidade da rede | 220 | 0,5 | 80 por cento | 0,5 | 176 |

Motivo de cada estimativa, na mesma ordem da tabela:

- alerta de retorno com a duração total do apagão já calculada no celular: fecha o episódio para o morador sem ele abrir o aparelho nem somar horário.
- exportação do histórico em CSV e JSON pelo MQTT para guardar fora do aparelho: histórico preso no ESP32 morre com o aparelho e enfraquece a prova longa.
- relógio externo DS3231 opcional para horário certo mesmo sem Wi-Fi por meses: sem sincronia o horário declarado incerto perde força diante da distribuidora.
- dossiê em PDF assinado com hash do registro para conferir integridade da prova: assinatura ajuda a contestar adulteração, mas o dossiê atual já organiza o pedido.
- oscilações curtas agrupadas por dia como retrato da qualidade da rede: enriquece a conversa sobre rede ruim, sem mudar a prova do apagão principal.

Ordenação resultante: 1º alerta de retorno com a duração total do apagão já calculada no celular (544); 2º exportação do histórico em CSV e JSON pelo MQTT para guardar fora do aparelho (416); 3º relógio externo DS3231 opcional para horário certo mesmo sem Wi-Fi por meses (224); 4º dossiê em PDF assinado com hash do registro para conferir integridade da prova (200); 5º oscilações curtas agrupadas por dia como retrato da qualidade da rede (176). Limiar de corte deste ciclo: pontuação de 210 ou mais entra no próximo ciclo, o que seleciona 3 de 5 candidatas; abaixo do limiar, a iniciativa fica na fila e só sobe com estimativa nova registrada. A ordem não é regra rígida diante de dependência obrigatória ou item indispensável: item fora da ordem exige motivo escrito e datado nesta seção, e a tabela é reavaliada quando qualquer estimativa mudar.

### OKR do ciclo (A202)

Este ciclo não persegue quantidade de quedas registradas: persegue um registro que o morador possa defender sem medo, com horário honesto e montagem segura. Número bonito com horário inventado reprova o objetivo inteiro.

Ciclo declarado: primeiro trimestre de 2027. Objetivo qualitativo: morador prova quanto tempo ficou sem energia com registro confiável, montagem segura e dossiê defensável.

Resultados-chave mensuráveis, cada um com valor de partida verificável no estado atual do produto, meta do ciclo e evidência fácil de conferir. Nenhum cliente, demanda ou métrica de uso é inventado como fato: partida é o que o repositório mostra hoje, e meta é compromisso de produto, não promessa a terceiro.

- Resultado-chave 1: registros do histórico exportados íntegros, sem perda nem troca de ordem. Partida: histórico guarda as últimas 64 quedas no aparelho. Meta: 64 de 64 registros exportados e conferidos em teste. Evidência: arquivo exportado comparado ao histórico em teste automatizado.
- Resultado-chave 2: marcos de alerta disparados uma única vez cada em apagão longo simulado. Partida: 5 marcos existentes: caiu, 30 minutos, 2 horas, 6 horas e voltou. Meta: 5 de 5 marcos uma vez cada, sem repetição, na simulação. Evidência: registro da simulação com os marcos e os horários.
- Resultado-chave 3: cenários de oscilação curta e apagão classificados sem falso apagão. Partida: espera honesta de 5 segundos na queda e 10 segundos no retorno, sem contagem publicada de cenários. Meta: 20 cenários classificados corretamente no simulador e na bancada. Evidência: lista de cenários versionada com veredito esperado e obtido.

Conferência ao longo do ciclo registrada e datada nesta seção, sem transformar a lista em lista de tarefas: resultado-chave descreve resultado, não atividade. Ao fim do ciclo, nota de 0 a 1 por resultado a partir da evidência, com média em torno de 0,6 a 0,7 tratada como sinal de ambição saudável e nota cheia repetida tratada como meta pouco ambiciosa para o ciclo seguinte. A nota nunca avalia pessoa.
