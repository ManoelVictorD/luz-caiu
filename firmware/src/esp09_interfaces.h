// luz-caiu: interfaces do dispositivo (ESP-09, 2026-12-28).
// ETSI EN 303 645, disposição 5.6-1: interface de rede ou de
// depuração que o produto não usa fica desligada, não apenas sem
// uso. O aparelho é cliente da rede da casa: estação Wi-Fi para NTP,
// MQTT com TLS e webhook local. Ele nunca vira ponto de acesso,
// nunca anuncia Bluetooth, nunca abre Telnet, FTP ou servidor web e
// nunca aceita comando pela porta serial. Console ROM e JTAG são
// travados no provisionamento, conforme o sdkconfig de secure boot.
#pragma once

namespace luzcaiu {

struct PoliticaInterfaces {
  bool wifi_estacao;
  bool wifi_ponto_de_acesso;
  bool bluetooth;
  bool telnet;
  bool ftp;
  bool servidor_web_local;
  bool ota_por_rede_sem_assinatura;
  bool comando_por_serial;
  bool depuracao_jtag;
};

inline constexpr PoliticaInterfaces kInterfacesDoAparelho = {
    true,   // estação Wi-Fi: NTP, MQTT e webhook da rede local
    false,  // ponto de acesso: desligado, o aparelho não cria rede
    false,  // Bluetooth: sem biblioteca e sem anúncio
    false,  // Telnet: nenhuma escuta
    false,  // FTP: nenhuma escuta
    false,  // servidor web local: nenhuma escuta
    false,  // atualização só pelo pacote OTA assinado A e B
    false,  // serial só imprime diagnóstico de bancada, sem comando
    false,  // JTAG travado por eFuse no provisionamento
};

// A política só passa se a única interface de rede ligada for a
// estação Wi-Fi e todas as de depuração estiverem desligadas.
inline constexpr bool InterfacesConformeEtSi(const PoliticaInterfaces& p) {
  return p.wifi_estacao && !p.wifi_ponto_de_acesso && !p.bluetooth &&
         !p.telnet && !p.ftp && !p.servidor_web_local &&
         !p.ota_por_rede_sem_assinatura && !p.comando_por_serial &&
         !p.depuracao_jtag;
}

static_assert(InterfacesConformeEtSi(kInterfacesDoAparelho),
              "interface nao usada ligada reprova a construcao");

}  // namespace luzcaiu
