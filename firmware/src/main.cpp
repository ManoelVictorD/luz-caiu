// luz-caiu — firmware ESP32.
//
// Registra queda e retorno da energia com horário, alerta local
// (LED + buzzer) e no celular (MQTT/webhook na rede local), e guarda o
// histórico para o dossiê à distribuidora/ANEEL/Procon.
//
// ⚠️ SEGURANÇA ELÉTRICA (ler docs/fiacao.md ANTES de montar):
// - NUNCA ligue o ESP32, um fio ou um divisor resistivo direto na rede
//   elétrica (127/220 V). Isso pode matar e pode incendiar.
// - A presença de energia é detectada por sensor ISOLADO: módulo
//   optoacoplador próprio para rede (ex.: H11AA1 com resistores de
//   potência dimensionados por quem sabe) OU, mais simples e seguro,
//   monitorando a saída de uma fonte USB/carregador comum ligado na
//   tomada (5 V isolados da rede pelo próprio carregador).
// - O ESP32 precisa continuar vivo DURANTE o apagão: alimente por
//   power bank / bateria (o carregador monitorado é OUTRO, só sensor).
// - Protótipo caseiro: NÃO é medidor certificado, não substitui a
//   medição oficial da distribuidora.
//
// Pinos: sensor isolado -> GPIO 34 (entrada, HIGH = há energia)
//        LED -> GPIO 2 | Buzzer -> GPIO 25 | Botão teste -> GPIO 0
#include <Arduino.h>
#include "esp09_guard.h"
#include "esp09_ota.h"
#include <HTTPClient.h>
#include <Preferences.h>
#include <PubSubClient.h>
#include <WiFi.h>

#include "esp09_interfaces.h"
#include <WiFiClient.h>
#include <WiFiClientSecure.h>
#include <time.h>

#include <esp_task_wdt.h>

#include <cstdio>
#include <cstring>

#include "alert.h"
#include "clock.h"
#include "history.h"
#include "mqtt_guard.h"
#include "outage.h"

#if __has_include("secrets.h")
#include "secrets.h"
#else
#define WIFI_SSID ""
#define WIFI_PASSWORD ""
#define MQTT_BROKER "192.168.0.100"
#define MQTT_PORT 8883
#define MQTT_USER ""
#define MQTT_PASSWORD ""
#define MQTT_USE_TLS 1
#define MQTT_CA_CERT ""
#define MQTT_BENCH_PLAINTEXT_LOCAL 0
#define ALERT_WEBHOOK_URL ""
#define DEVICE_NAME "casa"
#endif

// secrets.h antigo (sem os campos de TLS): o padrão é SEGURO (TLS
// ligado na 8883); sem CA/credencial o MQTT é recusado e o registro
// local continua. Configuração antiga em claro também é recusada.
#ifndef MQTT_USE_TLS
#define MQTT_USE_TLS 1
#endif
#ifndef MQTT_CA_CERT
#define MQTT_CA_CERT ""
#endif
#ifndef MQTT_BENCH_PLAINTEXT_LOCAL
#define MQTT_BENCH_PLAINTEXT_LOCAL 0
#endif

using namespace luzcaiu;

static constexpr uint8_t kPinSensor = 34;
static constexpr uint8_t kPinLed = 2;
static constexpr uint8_t kPinBuzzer = 25;
static constexpr uint8_t kPinButton = 0;
static constexpr const char* kTopicTelemetry = "luz-caiu/telemetria";
static constexpr const char* kTopicStatus = "luz-caiu/status";
static constexpr const char* kTopicAlert = "luz-caiu/alerta";
static constexpr const char* kTopicCommand = "luz-caiu/comando";
static constexpr unsigned long kSampleIntervalMs = 500UL;
static constexpr unsigned long kTelemetryIntervalMs = 60000UL;

static WiFiClient wifi_client;
static WiFiClientSecure wifi_client_secure;
static PubSubClient mqtt_client(wifi_client);
static bool mqtt_tls_configured = false;
static Preferences prefs;
static OutageDetector detector;
static AlertPlanner planner;
static History history;
static unsigned long last_sample_ms = 0;
static unsigned long last_telemetry_ms = 0;
static int64_t last_sync_mono_ms = -1;
static int64_t outage_start_wall_ms = -1;
static bool button_was_down = false;

// millis() estoura em ~49 dias; o monotônico de 64 bits não.
static uint64_t MonoMs() {
  static uint32_t last = 0;
  static uint64_t high = 0;
  const uint32_t now = millis();
  if (now < last) high += (1ULL << 32);
  last = now;
  return high + now;
}

static int64_t WallMs() {
  const time_t now = time(nullptr);
  if (now < 1704067200) return -1;  // antes de 2024: NTP ainda não veio
  return static_cast<int64_t>(now) * 1000;
}

static bool IsLocalUrl(const char* url) {
  const char* host = std::strstr(url, "://");
  if (host == nullptr) return false;
  host += 3;
  return std::strncmp(host, "192.168.", 8) == 0 || std::strncmp(host, "10.", 3) == 0 ||
         std::strncmp(host, "172.16.", 7) == 0 || std::strncmp(host, "172.17.", 7) == 0 ||
         std::strncmp(host, "172.18.", 7) == 0 || std::strncmp(host, "172.19.", 7) == 0 ||
         std::strncmp(host, "172.2", 5) == 0 || std::strncmp(host, "172.30.", 7) == 0 ||
         std::strncmp(host, "172.31.", 7) == 0 || std::strncmp(host, "localhost", 9) == 0 ||
         std::strncmp(host, "127.", 4) == 0;
}

static void Beep(uint16_t freq_hz, uint16_t ms) {
  tone(kPinBuzzer, freq_hz, ms);
  delay(ms + 80);
}

static void SendAlert(const char* title, const char* body) {
  if (mqtt_client.connected()) {
    char payload[384];
    std::snprintf(payload, sizeof(payload),
                  "{\"titulo\":\"%s\",\"mensagem\":\"%s\",\"deviceId\":\"%s\"}",
                  title, body, DEVICE_NAME);
    mqtt_client.publish(kTopicAlert, payload, true);
  }
  if (ALERT_WEBHOOK_URL[0] != '\0' && IsLocalUrl(ALERT_WEBHOOK_URL) &&
      WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.setTimeout(3000);
    if (http.begin(ALERT_WEBHOOK_URL)) {
      http.addHeader("Content-Type", "application/json");
      char payload[384];
      std::snprintf(payload, sizeof(payload), "{\"text\":\"%s: %s\"}", title, body);
      (void)http.POST(reinterpret_cast<uint8_t*>(payload), std::strlen(payload));
      http.end();
    }
  }
}

static void PublishTelemetry(bool mains) {
  if (!mqtt_client.connected()) return;
  const uint64_t mono = MonoMs();
  char payload[320];
  std::snprintf(payload, sizeof(payload),
                "{\"deviceId\":\"%s\",\"mains\":%s,\"state\":\"%s\","
                "\"openOutageMs\":%llu,\"clockStatus\":\"%s\",\"ts\":%llu}",
                DEVICE_NAME, mains ? "true" : "false",
                detector.state() == State::kSemEnergia ? "sem-energia"
                : detector.state() == State::kSuspeitaQueda ? "suspeita-queda"
                : detector.state() == State::kSuspeitaRetorno ? "suspeita-retorno"
                                                              : "com-energia",
                static_cast<unsigned long long>(detector.OpenOutageMs(mono)),
                ClockStatusName(AssessClock(WallMs(), mono, last_sync_mono_ms)),
                static_cast<unsigned long long>(mono));
  mqtt_client.publish(kTopicTelemetry, payload, true);
}

static void OnEvent(const Event& event) {
  char duration[32];
  char body[256];
  switch (event.type) {
    case EventType::kQueda:
      planner.Reset();
      outage_start_wall_ms = event.at_wall_ms;
      prefs.putLong64("queda_wall", event.at_wall_ms);
      Beep(440, 200);
      Beep(440, 200);
      SendAlert("A luz caiu",
                "Queda de energia registrada em casa. O cronometro do dossie comecou.");
      break;
    case EventType::kRetorno: {
      history.Push(OutageRecord{outage_start_wall_ms, event.at_wall_ms, event.duration_ms});
      prefs.putULong("quedas", detector.outage_count());
      prefs.putULong64("total_ms", history.TotalMs());
      prefs.putLong64("queda_wall", -1);
      FormatDuration(event.duration_ms, duration, sizeof(duration));
      std::snprintf(body, sizeof(body),
                    "Energia restabelecida apos %s. O dossie ja pode ser gerado.", duration);
      Beep(880, 150);
      Beep(880, 150);
      SendAlert("A luz voltou", body);
      break;
    }
    case EventType::kOscilacao:
      break;  // só conta como qualidade da rede; sem alerta
    case EventType::kNenhum:
      break;
  }
}

// Comandos MQTT (validação estrita — ver simulator/src/telemetry.ts):
// {"action":"testar"} | {"action":"gerar-dossie"}
static void OnMqttMessage(char* topic, uint8_t* payload, unsigned int length) {
  // Validação estrita (auditoria 15/12/2026), espelhando parseCommand do
  // simulador: tópico exato e payload JSON exato, sem substring solta.
  if (topic == nullptr || std::strcmp(topic, kTopicCommand) != 0) return;
  if (length == 0 || length > 512) return;
  char buf[513];
  std::memcpy(buf, payload, length);
  buf[length] = '\0';
  const bool testar = std::strcmp(buf, "{\"action\":\"testar\"}") == 0;
  const bool dossie = std::strcmp(buf, "{\"action\":\"gerar-dossie\"}") == 0;
  if (testar) {
    Beep(660, 150);
    PublishTelemetry(digitalRead(kPinSensor) == HIGH);
  } else if (dossie) {
    char duration[32];
    char body[256];
    FormatDuration(history.TotalMs(), duration, sizeof(duration));
    std::snprintf(body, sizeof(body),
                  "Dossie: %lu queda(s), total %s sem energia. Gere o texto completo no simulador web.",
                  static_cast<unsigned long>(history.size()), duration);
    SendAlert("Dossie luz-caiu", body);
  }
}

static void ConnectWifiAndNtp() {
  if (WIFI_SSID[0] == '\0' || WiFi.status() == WL_CONNECTED) return;
  // ESP-09 (2026-12-28): estação explícita, ponto de acesso
  // desligado. Sem esta linha o modo dependia do padrão da pilha.
  WiFi.mode(WIFI_STA);
  WiFi.softAPdisconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  const unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 15000) delay(500);
  if (WiFi.status() == WL_CONNECTED) {
    // NTP (pool brasileiro) + fuso America/Sao_Paulo (UTC-3, sem horário
    // de verão desde 2019).
    configTime(-3 * 3600, 0, "pool.ntp.br", "a.ntp.br");
    for (int i = 0; i < 20 && WallMs() < 0; i++) delay(500);
    if (WallMs() > 0) last_sync_mono_ms = static_cast<int64_t>(MonoMs());
  }
}

static void ConnectMqtt() {
  if (MQTT_BROKER[0] == '\0' || mqtt_client.connected()) return;
  // Padrão seguro (ESP-09): TLS 8883 com CA + credencial por
  // dispositivo, fail-closed sem CA/credencial — usuário/senha nunca
  // viajam em claro na LAN. Bancada em claro explícita: broker local,
  // sem credencial e sem subscribe de comando.
  const MqttTransport transport = MqttTransportDecision(
      MQTT_USE_TLS != 0, MQTT_BENCH_PLAINTEXT_LOCAL != 0,
      MQTT_CA_CERT[0] != '\0', MQTT_USER[0] != '\0',
      MQTT_PASSWORD[0] != '\0', IsLocalHost(MQTT_BROKER), MQTT_PORT);
  if (transport == MqttTransport::kRefused) {
    Serial.println("MQTT nao conectado: padrao seguro e TLS 8883 com MQTT_CA_CERT e MQTT_USER/MQTT_PASSWORD em secrets.h");
    return;
  }
  if (WiFi.status() != WL_CONNECTED) return;
  if (transport == MqttTransport::kTls && !mqtt_tls_configured) {
    wifi_client_secure.setCACert(MQTT_CA_CERT);
    wifi_client_secure.setHandshakeTimeout(5);
    mqtt_client.setClient(wifi_client_secure);
    mqtt_tls_configured = true;
  }
  mqtt_client.setServer(MQTT_BROKER, MQTT_PORT);
  mqtt_client.setCallback(OnMqttMessage);
  char client_id[32];
  std::snprintf(client_id, sizeof(client_id), "luz-caiu-%06X",
                static_cast<unsigned int>(ESP.getEfuseMac() & 0xFFFFFF));
  // LWT retido (ESP-09): queda do dispositivo aparece como offline no
  // broker; ao conectar, publica online retido no mesmo topico.
  const bool connected =
      transport == MqttTransport::kTls
          ? mqtt_client.connect(client_id, MQTT_USER, MQTT_PASSWORD,
                                kTopicStatus, 1, true, "offline")
          : mqtt_client.connect(client_id, nullptr, nullptr,
                                kTopicStatus, 1, true, "offline");
  if (connected) mqtt_client.publish(kTopicStatus, "online", true);
  if (connected && MqttCommandAllowed(transport)) {
    mqtt_client.subscribe(kTopicCommand);
  } else if (connected) {
    Serial.println("BANCADA MQTT em texto claro: sem comando (modo inseguro, so teste local)");
  }
}

// ESP-09 (2026-12-21): sequencia monotonica de versao persistida em
// NVS (anti-rollback). Downgrade detectado na partida fica registrado
// e sinalizado; a recusa na instalacao exige OTA assinado A/B e
// secure boot em hardware, aberto nomeado em docs/ESPECIALISTAS.md.
// O alerta local nunca e desligado por isto: aparelho de seguranca
// mudo e pior que aparelho em versao antiga sinalizada.
static constexpr uint32_t kFirmwareSeqEsp09 = 2;
static bool g_downgrade_detectado_esp09 = false;
static uint8_t g_medicao_esp09[32] = {};
static void VerificarAntiRollbackEsp09() {
  Preferences prefs_esp09;
  prefs_esp09.begin("esp09", false);
  const uint32_t persistida = prefs_esp09.getUInt("fw_seq", 0);
  if (luzcaiu::DecidirVersao(kFirmwareSeqEsp09, persistida) ==
      luzcaiu::DecisaoVersao::kDowngradeRecusado) {
    g_downgrade_detectado_esp09 = true;
    Serial.println("ESP-09: downgrade recusado, sequencia persistida maior");
  }
  // A sequencia persistida so avanca na confirmacao de saude da
  // imagem (Esp09OtaSaudeTick no loop): imagem nova que nao
  // confirma retorna a anterior sem virar downgrade.
  prefs_esp09.end();
  Serial.printf("ESP-09: sequencia %u, downgrade detectado: %s\n",
                static_cast<unsigned>(kFirmwareSeqEsp09),
                g_downgrade_detectado_esp09 ? "sim" : "nao");
  char particao_esp09[17] = "desconhecida";
  uint8_t hash_imagem_esp09[32] = {};
  luzcaiu::ota_aparelho::ParticaoAtiva(particao_esp09, sizeof(particao_esp09));
  luzcaiu::ota_aparelho::HashImagemAtiva(hash_imagem_esp09);
  luzcaiu::MedirFirmwareCompleta("luz-caiu", kFirmwareSeqEsp09, "producao",
                              particao_esp09, hash_imagem_esp09,
                              g_medicao_esp09);
  Serial.printf("ESP-09: medicao %02x%02x%02x%02x\n", g_medicao_esp09[0],
                g_medicao_esp09[1], g_medicao_esp09[2], g_medicao_esp09[3]);
}

void setup() {
  VerificarAntiRollbackEsp09();
  Serial.begin(115200);
  pinMode(kPinSensor, INPUT);
  pinMode(kPinLed, OUTPUT);
  pinMode(kPinBuzzer, OUTPUT);
  pinMode(kPinButton, INPUT_PULLUP);
  prefs.begin("luz-caiu", false);
  digitalWrite(kPinLed, HIGH);
  Beep(660, 120);
  ConnectWifiAndNtp();
  ConnectMqtt();
  // Watchdog de tarefa (ESP-09): 30 s sem alimentar o loop reinicia o
  // dispositivo em vez de travar em silencio.
  esp_task_wdt_init(30, true);
  esp_task_wdt_add(nullptr);
}

void loop() {
  luzcaiu::ota_aparelho::Esp09OtaSaudeTick(kFirmwareSeqEsp09);
  esp_task_wdt_reset();  // watchdog (ESP-09): loop travado reinicia
  const unsigned long now = millis();
  const bool button_down = digitalRead(kPinButton) == LOW;
  if (button_down && !button_was_down) {
    Beep(660, 150);
    PublishTelemetry(digitalRead(kPinSensor) == HIGH);
  }
  button_was_down = button_down;

  if (now - last_sample_ms >= kSampleIntervalMs) {
    last_sample_ms = now;
    const bool mains = digitalRead(kPinSensor) == HIGH;
    const uint64_t mono = MonoMs();
    const Event event = detector.Feed(mono, WallMs(), mains);
    if (event.type != EventType::kNenhum) OnEvent(event);
    // Marcos de duração (30 min / 2 h / 6 h), uma vez por queda.
    if (detector.state() == State::kSemEnergia) {
      const uint8_t due = planner.Due(detector.OpenOutageMs(mono));
      char duration[32];
      char body[256];
      for (int i = 1; i < 4; i++) {
        if ((due & (1u << i)) != 0) {
          FormatDuration(detector.OpenOutageMs(mono), duration, sizeof(duration));
          std::snprintf(body, sizeof(body), "Ja sao %s sem energia. Guarde protocolos e fotos.",
                        duration);
          SendAlert("Ainda sem luz", body);
        }
      }
    }
    digitalWrite(kPinLed, mains ? HIGH : ((now / 500UL) % 2UL == 0UL ? HIGH : LOW));
  }

  if (now - last_telemetry_ms >= kTelemetryIntervalMs) {
    last_telemetry_ms = now;
    ConnectWifiAndNtp();
    ConnectMqtt();
    PublishTelemetry(digitalRead(kPinSensor) == HIGH);
  }
  if (mqtt_client.connected()) mqtt_client.loop();
  delay(50);
}
