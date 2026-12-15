// luz-caiu — marcos de alerta sem spam (espelho de simulator/src/alert.ts).
#pragma once

#include <cstdint>

namespace luzcaiu {

// Marcos: queda (0), 30 min, 2 h, 6 h — cada um uma vez por queda.
inline constexpr uint64_t kMilestoneMs[4] = {
    0ULL, 30ULL * 60 * 1000, 2ULL * 60 * 60 * 1000, 6ULL * 60 * 60 * 1000};
inline constexpr const char* kMilestoneKey[4] = {"queda", "30min", "2h", "6h"};

class AlertPlanner {
 public:
  // Nova queda: zera os marcos enviados.
  void Reset() { sent_mask_ = 0; }
  // Devolve máscara dos marcos vencidos ainda não enviados e marca
  // como enviados (bit i = marco i).
  uint8_t Due(uint64_t open_outage_ms);
  bool Sent(int index) const {
    return index >= 0 && index < 4 && (sent_mask_ & (1u << index)) != 0;
  }

 private:
  uint8_t sent_mask_ = 0;
};

// Formata duração em pt-BR num buffer ("2 h 14 min"). Devolve o buffer.
const char* FormatDuration(uint64_t duration_ms, char* buf, uint32_t buf_len);

}  // namespace luzcaiu
