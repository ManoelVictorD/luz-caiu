// luz-caiu — histórico de quedas em anel fixo (sem alocação dinâmica).
#pragma once

#include <cstdint>

namespace luzcaiu {

// Sem inicializadores de membro: agregado em C++17 (gnu++17 do ESP32).
struct OutageRecord {
  int64_t start_wall_ms;
  int64_t end_wall_ms;
  uint64_t duration_ms;
};

inline constexpr uint32_t kHistoryCapacity = 64;

class History {
 public:
  void Push(const OutageRecord& record);
  uint32_t size() const { return size_; }
  // i=0 é o mais antigo retido.
  const OutageRecord& At(uint32_t i) const;
  uint64_t TotalMs() const;
  uint64_t LongestMs() const;

 private:
  OutageRecord records_[kHistoryCapacity];
  uint32_t head_ = 0;  // próxima posição de escrita
  uint32_t size_ = 0;
};

}  // namespace luzcaiu
