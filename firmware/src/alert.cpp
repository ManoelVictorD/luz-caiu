#include "alert.h"

#include <cstdio>

namespace luzcaiu {

uint8_t AlertPlanner::Due(uint64_t open_outage_ms) {
  uint8_t due = 0;
  for (int i = 0; i < 4; i++) {
    const uint8_t bit = static_cast<uint8_t>(1u << i);
    if (open_outage_ms >= kMilestoneMs[i] && (sent_mask_ & bit) == 0) {
      due = static_cast<uint8_t>(due | bit);
      sent_mask_ = static_cast<uint8_t>(sent_mask_ | bit);
    }
  }
  return due;
}

const char* FormatDuration(uint64_t duration_ms, char* buf, uint32_t buf_len) {
  if (buf == nullptr || buf_len == 0) return "";
  const uint64_t total_seconds = (duration_ms + 500) / 1000;
  if (total_seconds < 60) {
    std::snprintf(buf, buf_len, "%llu s",
                  static_cast<unsigned long long>(total_seconds));
  } else if (total_seconds < 3600) {
    std::snprintf(buf, buf_len, "%llu min",
                  static_cast<unsigned long long>(total_seconds / 60));
  } else {
    const uint64_t hours = total_seconds / 3600;
    const uint64_t minutes = (total_seconds % 3600) / 60;
    if (minutes == 0) {
      std::snprintf(buf, buf_len, "%llu h",
                    static_cast<unsigned long long>(hours));
    } else {
      std::snprintf(buf, buf_len, "%llu h %llu min",
                    static_cast<unsigned long long>(hours),
                    static_cast<unsigned long long>(minutes));
    }
  }
  return buf;
}

}  // namespace luzcaiu
