# Firmware — molde ESP-09

Watchdog ligado, LWT/ultima vontade no broker, OTA assinado com
rollback A/B, TLS fail-closed (sem texto puro com credencial/comando),
heartbeat periodico e HIL/bancada documentados antes de campo.
Item que o hardware atual nao suporta fica registrado aqui com o
motivo fisico, nunca como excecao silenciosa.

## Interfaces desligadas, ETSI EN 303 645 5.6-1, registro de 2026-12-28

Inventário do aparelho: sensor isolado, LED, buzzer, botão, estação Wi-Fi para NTP, cliente MQTT com TLS na porta 8883 e webhook na rede local configurado por quem usa. Interfaces que o produto não usa e que ficam desligadas, nomeadas uma a uma: ponto de acesso Wi-Fi, desligado de forma explícita no código ao declarar o modo estação antes de conectar; Bluetooth, sem biblioteca no firmware e sem anúncio; Telnet e FTP, sem nenhuma escuta; servidor web local, sem nenhuma escuta; atualização pela rede sem assinatura, recusada, porque só entra pacote OTA assinado nas partições A e B; comando pela porta serial, que só imprime diagnóstico de bancada e não lê comando; depuração JTAG e console ROM, travados no provisionamento conforme o sdkconfig de secure boot.

A política vive em firmware/src/esp09_interfaces.h com trava de compilação e teste nativo próprio; ligar qualquer interface extra reprova a construção e o teste. Nível de depuração do núcleo continua em zero no platformio.ini.
