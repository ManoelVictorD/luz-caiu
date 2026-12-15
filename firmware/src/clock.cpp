#include "clock.h"

namespace luzcaiu {

ClockStatus AssessClock(int64_t wall_ms, uint64_t mono_ms,
                        int64_t last_sync_mono_ms) {
  if (wall_ms < kWallFloorMs || last_sync_mono_ms < 0) {
    return ClockStatus::kSemRelogio;
  }
  if (mono_ms < static_cast<uint64_t>(last_sync_mono_ms)) {
    return ClockStatus::kIncerto;
  }
  return (mono_ms - static_cast<uint64_t>(last_sync_mono_ms) > kSyncStaleMs)
             ? ClockStatus::kIncerto
             : ClockStatus::kSincronizado;
}

bool DetectClockJump(int64_t prev_wall_ms, uint64_t prev_mono_ms,
                     int64_t next_wall_ms, uint64_t next_mono_ms) {
  if (prev_wall_ms <= 0 || next_wall_ms <= 0) return false;
  if (next_mono_ms < prev_mono_ms) return true;
  const int64_t wall_delta = next_wall_ms - prev_wall_ms;
  const int64_t mono_delta = static_cast<int64_t>(next_mono_ms - prev_mono_ms);
  const int64_t diff = wall_delta - mono_delta;
  return diff > kJumpThresholdMs || diff < -kJumpThresholdMs;
}

const char* ClockStatusName(ClockStatus status) {
  switch (status) {
    case ClockStatus::kSincronizado: return "sincronizado";
    case ClockStatus::kIncerto: return "incerto";
    default: return "sem-relogio";
  }
}

}  // namespace luzcaiu
