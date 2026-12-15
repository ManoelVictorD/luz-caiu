// Testes Unity — saúde do relógio NTP e salto de parede.
#include <unity.h>

#include "clock.h"

using namespace luzcaiu;

void setUp() {}
void tearDown() {}

static constexpr int64_t kWall = 1765140120000LL;  // 07/12/2026 17h42 -03

static void test_sincronizado_recente() {
  TEST_ASSERT_EQUAL_INT(static_cast<int>(ClockStatus::kSincronizado),
                        static_cast<int>(AssessClock(kWall, 60000, 0)));
}
static void test_sincronia_velha_incerto() {
  TEST_ASSERT_EQUAL_INT(static_cast<int>(ClockStatus::kIncerto),
                        static_cast<int>(AssessClock(kWall, 25ULL * 3600000, 0)));
}
static void test_nunca_sincronizou() {
  TEST_ASSERT_EQUAL_INT(static_cast<int>(ClockStatus::kSemRelogio),
                        static_cast<int>(AssessClock(kWall, 0, -1)));
}
static void test_parede_absurda_boot_sem_ntp() {
  TEST_ASSERT_EQUAL_INT(static_cast<int>(ClockStatus::kSemRelogio),
                        static_cast<int>(AssessClock(kWallFloorMs - 1, 0, 0)));
  TEST_ASSERT_EQUAL_INT(static_cast<int>(ClockStatus::kSemRelogio),
                        static_cast<int>(AssessClock(-1, 0, 0)));
}
static void test_salto_ntp_detectado() {
  TEST_ASSERT_FALSE(DetectClockJump(kWall, 0, kWall + 60000, 60000));
  TEST_ASSERT_TRUE(DetectClockJump(kWall, 0, kWall + 360000, 60000));
  TEST_ASSERT_TRUE(DetectClockJump(kWall, 0, kWall - 10000, 60000));
  TEST_ASSERT_FALSE(DetectClockJump(-1, 0, kWall, 1));
}
static void test_nomes() {
  TEST_ASSERT_EQUAL_STRING("sincronizado", ClockStatusName(ClockStatus::kSincronizado));
  TEST_ASSERT_EQUAL_STRING("incerto", ClockStatusName(ClockStatus::kIncerto));
  TEST_ASSERT_EQUAL_STRING("sem-relogio", ClockStatusName(ClockStatus::kSemRelogio));
}

int main(int, char**) {
  UNITY_BEGIN();
  RUN_TEST(test_sincronizado_recente);
  RUN_TEST(test_sincronia_velha_incerto);
  RUN_TEST(test_nunca_sincronizou);
  RUN_TEST(test_parede_absurda_boot_sem_ntp);
  RUN_TEST(test_salto_ntp_detectado);
  RUN_TEST(test_nomes);
  return UNITY_END();
}
