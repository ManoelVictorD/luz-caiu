// luz-caiu — saúde do relógio NTP (espelho de simulator/src/clock.ts).
#pragma once

#include <cstdint>

namespace luzcaiu {

enum class ClockStatus : uint8_t { kSincronizado, kIncerto, kSemRelogio };

// 2024-01-01T00:00:00Z em ms: parede antes disso = boot sem NTP.
inline constexpr int64_t kWallFloorMs = 1704067200000LL;
inline constexpr uint64_t kSyncStaleMs = 24ULL * 60 * 60 * 1000;
inline constexpr int64_t kJumpThresholdMs = 2000;

// last_sync_mono_ms < 0 = nunca sincronizou.
ClockStatus AssessClock(int64_t wall_ms, uint64_t mono_ms,
                        int64_t last_sync_mono_ms);

// Salto de parede entre duas leituras (correção NTP/ajuste manual).
bool DetectClockJump(int64_t prev_wall_ms, uint64_t prev_mono_ms,
                     int64_t next_wall_ms, uint64_t next_mono_ms);

const char* ClockStatusName(ClockStatus status);

}  // namespace luzcaiu
