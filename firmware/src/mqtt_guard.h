// luz-caiu — transporte MQTT seguro do firmware (lógica pura, sem Arduino.h).
//
// Padrão seguro (ESP-09, 18/12/2026): MQTT só com TLS na porta 8883, CA
// fixada e credencial por dispositivo — fail-closed sem CA ou sem
// credencial (nunca setInsecure, nunca anônimo). Texto claro na 1883 só
// na bancada local explícita (MQTT_BENCH_PLAINTEXT_LOCAL=1), broker na
// LAN, sem credencial real e sem comando: modo de teste inseguro, nunca
// instalação. Decisão pura testada no alvo native (Unity).
#pragma once

#include <cstddef>
#include <cstring>

namespace luzcaiu {

enum class MqttTransport { kRefused, kTls, kBenchPlaintext };

inline MqttTransport MqttTransportDecision(bool use_tls,
                                           bool bench_plaintext_local,
                                           bool ca_configured, bool has_user,
                                           bool has_password,
                                           bool broker_is_local, int port) {
  if (use_tls && bench_plaintext_local) return MqttTransport::kRefused;
  if (use_tls) {
    return (ca_configured && has_user && has_password && port == 8883)
               ? MqttTransport::kTls
               : MqttTransport::kRefused;
  }
  if (bench_plaintext_local) {
    return (broker_is_local && port == 1883 && !has_user && !has_password)
               ? MqttTransport::kBenchPlaintext
               : MqttTransport::kRefused;
  }
  return MqttTransport::kRefused;
}

// Host local estrito (broker da bancada): IPv4 privado/loopback
// canônico (sem zero à esquerda), "localhost" exato ou *.local com
// rótulos válidos. Prefixo de string não basta: "192.168.evil.example"
// e "172.2.0.1" (público) reprovam.
inline bool IsLocalHost(const char* host) {
  if (host == nullptr || host[0] == '\0') return false;
  if (std::strcmp(host, "localhost") == 0) return true;
  unsigned int octets[4] = {0, 0, 0, 0};
  const char* p = host;
  bool ipv4 = true;
  for (int i = 0; i < 4 && ipv4; i++) {
    if (*p < '0' || *p > '9') { ipv4 = false; break; }
    const char* start = p;
    unsigned int value = 0;
    int digits = 0;
    while (*p >= '0' && *p <= '9') {
      value = value * 10 + static_cast<unsigned int>(*p - '0');
      p++;
      digits++;
      if (digits > 3 || value > 255) { ipv4 = false; break; }
    }
    if (!ipv4) break;
    if (digits > 1 && start[0] == '0') { ipv4 = false; break; }
    octets[i] = value;
    if (i < 3) {
      if (*p != '.') { ipv4 = false; break; }
      p++;
    }
  }
  if (ipv4 && *p == '\0') {
    const unsigned int a = octets[0];
    const unsigned int b = octets[1];
    return a == 10 || a == 127 || (a == 172 && b >= 16 && b <= 31) ||
           (a == 192 && b == 168);
  }
  const std::size_t len = std::strlen(host);
  if (len <= 6 || len > 253) return false;
  if (std::strcmp(host + len - 6, ".local") != 0) return false;
  std::size_t label_start = 0;
  for (std::size_t i = 0; i < len; i++) {
    if (host[i] == '.' || i == len - 1) {
      const std::size_t label_end = (host[i] == '.') ? i : len;
      if (label_end == label_start || label_end - label_start > 63) return false;
      if (host[label_start] == '-' || host[label_end - 1] == '-') return false;
      for (std::size_t j = label_start; j < label_end; j++) {
        const char c = host[j];
        const bool ok = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') ||
                        (c >= '0' && c <= '9') || c == '-';
        if (!ok) return false;
      }
      label_start = i + 1;
    }
  }
  return true;
}

// Comando MQTT só sobre TLS autenticado; na bancada em claro, nunca.
inline bool MqttCommandAllowed(MqttTransport transport) {
  return transport == MqttTransport::kTls;
}

}  // namespace luzcaiu
