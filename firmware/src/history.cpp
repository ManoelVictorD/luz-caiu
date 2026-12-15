#include "history.h"

namespace luzcaiu {

void History::Push(const OutageRecord& record) {
  records_[head_] = record;
  head_ = (head_ + 1) % kHistoryCapacity;
  if (size_ < kHistoryCapacity) size_ += 1;
}

const OutageRecord& History::At(uint32_t i) const {
  const uint32_t start = (head_ + kHistoryCapacity - size_) % kHistoryCapacity;
  return records_[(start + (i % kHistoryCapacity)) % kHistoryCapacity];
}

uint64_t History::TotalMs() const {
  uint64_t total = 0;
  for (uint32_t i = 0; i < size_; i++) total += At(i).duration_ms;
  return total;
}

uint64_t History::LongestMs() const {
  uint64_t longest = 0;
  for (uint32_t i = 0; i < size_; i++) {
    if (At(i).duration_ms > longest) longest = At(i).duration_ms;
  }
  return longest;
}

}  // namespace luzcaiu
