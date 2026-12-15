// luz-caiu — detecção de queda/retorno (lógica pura, espelho do
// simulador em simulator/src/outage.ts). Sem Arduino: testável nativo.
//
// SEGURANÇA ELÉTRICA: a entrada `mains` vem de um sensor ISOLADO
// (optoacoplador / fonte USB monitorada — ver docs/fiacao.md).
// NUNCA ligue o ESP32 direto na rede elétrica.
#pragma once

#include <cstdint>

namespace luzcaiu {

enum class State : uint8_t {
  kComEnergia,
  kSuspeitaQueda,
  kSemEnergia,
  kSuspeitaRetorno,
};

enum class EventType : uint8_t { kNenhum, kQueda, kRetorno, kOscilacao };

struct Event {
  EventType type = EventType::kNenhum;
  uint64_t at_mono_ms = 0;
  int64_t at_wall_ms = -1;  // -1 = sem relógio confiável
  uint64_t duration_ms = 0; // retorno/oscilação
};

class OutageDetector {
 public:
  explicit OutageDetector(uint32_t confirm_outage_ms = 5000,
                          uint32_t confirm_restore_ms = 10000)
      : confirm_outage_ms_(confirm_outage_ms),
        confirm_restore_ms_(confirm_restore_ms) {}

  // Alimenta um sample; devolve o evento confirmado (ou kNenhum).
  Event Feed(uint64_t mono_ms, int64_t wall_ms, bool mains);

  State state() const { return state_; }
  uint32_t flicker_count() const { return flickers_; }
  uint32_t outage_count() const { return outages_; }
  uint32_t invalid_samples() const { return invalid_; }
  uint64_t OpenOutageMs(uint64_t now_mono_ms) const;
  int64_t open_outage_start_wall_ms() const {
    return (state_ == State::kSemEnergia || state_ == State::kSuspeitaRetorno)
               ? outage_start_wall_
               : -1;
  }

 private:
  Event MaybeConfirmOutage(uint64_t now_mono_ms);
  Event MaybeConfirmRestore(uint64_t now_mono_ms);

  uint32_t confirm_outage_ms_;
  uint32_t confirm_restore_ms_;
  State state_ = State::kComEnergia;
  uint64_t transition_start_mono_ = 0;
  int64_t transition_start_wall_ = -1;
  uint64_t outage_start_mono_ = 0;
  int64_t outage_start_wall_ = -1;
  uint64_t last_mono_ = 0;
  bool has_last_ = false;
  uint32_t flickers_ = 0;
  uint32_t outages_ = 0;
  uint32_t invalid_ = 0;
};

}  // namespace luzcaiu
