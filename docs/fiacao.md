# Fiação segura — luz-caiu

> ⚠️ **Leia inteiro antes de montar.** Rede elétrica mata. Este projeto
> foi desenhado para você **nunca** encostar o ESP32 na rede.

## A regra de ouro

**Nunca** ligue o ESP32, um fio, um resistor ou um divisor de tensão
direto nos 127/220 V da tomada. Não há esquema seguro de "ligação
direta caseira" para publicar aqui — quem promete isso está colocando
você em risco.

## As duas formas seguras de detectar energia

### Opção A (mais simples e recomendada): fonte USB monitorada

1. Pegue um carregador de celular comum e ligue-o numa tomada da casa.
2. A saída dele é 5 V **isolados da rede** pelo próprio carregador.
3. Leve esse 5 V (via divisor 5 V → 3,3 V com resistores, ou módulo
   conversor de nível) ao GPIO 34 do ESP32: há 5 V = há energia;
   caiu a rede = o 5 V some = queda detectada.
4. Alimente o ESP32 por **outra** fonte: power bank ou bateria. Se o
   ESP32 estiver no mesmo carregador monitorado, ele morre junto com a
   rede e não registra nada.

### Opção B: módulo sensor isolado próprio para rede

Módulos comerciais com optoacoplador (ex.: baseados em H11AA1) já vêm
com o isolamento e os resistores de potência dimensionados de fábrica.
A saída digital (3,3 V) vai ao GPIO 34. Só use módulo fechado, de
fabricante identificável — não monte o lado da rede em placa caseira.

## Ligações do lado seguro (3,3 V)

| Sinal | Pino ESP32 | Observação |
|---|---|---|
| Sensor isolado (HIGH = há energia) | GPIO 34 | entrada; garanta nível máximo de 3,3 V |
| LED + resistor 220 Ω | GPIO 2 | aceso = energia; piscando = sem energia |
| Buzzer | GPIO 25 | bipes de queda/retorno |
| Botão de teste (para GND) | GPIO 0 | pull-up interno |
| Alimentação | USB de power bank | autonomia maior que o apagão esperado |

## Checklist antes de ligar

- [ ] Nenhum fio do ESP32 toca a rede elétrica, em nenhum ponto.
- [ ] O sensor é isolado (carregador monitorado ou módulo optoacoplado fechado).
- [ ] O ESP32 está em power bank/bateria, não no carregador monitorado.
- [ ] Nível no GPIO 34 nunca passa de 3,3 V (divisor/conversor conferido com multímetro).
- [ ] Caixa plástica fechada, sem parte viva acessível, longe de água e calor.
- [ ] Teste com o botão e com o simulador web antes de confiar no registro.

Na dúvida em qualquer item: **não monte**. O simulador web entrega o
registro e o dossiê sem hardware, e um eletricista resolve a parte de
rede com segurança.
