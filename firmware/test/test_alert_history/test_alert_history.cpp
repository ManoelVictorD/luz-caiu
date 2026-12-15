// Testes Unity — marcos de alerta, formatação e histórico em anel.
#include <unity.h>

#include <cstring>

#include "alert.h"
#include "history.h"

using namespace luzcaiu;

void setUp() {}
void tearDown() {}

static void test_marcos_uma_vez_sem_spam() {
  AlertPlanner p;
  TEST_ASSERT_EQUAL_UINT8(0x01, p.Due(0));          // queda
  TEST_ASSERT_EQUAL_UINT8(0x00, p.Due(10 * 60000)); // nada novo
  TEST_ASSERT_EQUAL_UINT8(0x02, p.Due(31 * 60000)); // 30 min
  TEST_ASSERT_EQUAL_UINT8(0x04, p.Due(3ULL * 3600000));  // 2 h
  TEST_ASSERT_EQUAL_UINT8(0x08, p.Due(7ULL * 3600000));  // 6 h
  TEST_ASSERT_EQUAL_UINT8(0x00, p.Due(8ULL * 3600000));
  p.Reset();
  TEST_ASSERT_EQUAL_UINT8(0x01, p.Due(0));
}

static void test_format_duration() {
  char buf[32];
  TEST_ASSERT_EQUAL_STRING("38 s", FormatDuration(38000, buf, sizeof(buf)));
  TEST_ASSERT_EQUAL_STRING("47 min", FormatDuration(47ULL * 60000, buf, sizeof(buf)));
  TEST_ASSERT_EQUAL_STRING("2 h 14 min", FormatDuration(134ULL * 60000, buf, sizeof(buf)));
  TEST_ASSERT_EQUAL_STRING("3 h", FormatDuration(3ULL * 3600000, buf, sizeof(buf)));
  TEST_ASSERT_EQUAL_STRING("", FormatDuration(1000, nullptr, 0));
}

static void test_historico_total_e_maior() {
  History h;
  h.Push(OutageRecord{1000, 2000, 3600000});
  h.Push(OutageRecord{3000, 4000, 600000});
  TEST_ASSERT_EQUAL_UINT32(2, h.size());
  TEST_ASSERT_EQUAL_UINT64(4200000, h.TotalMs());
  TEST_ASSERT_EQUAL_UINT64(3600000, h.LongestMs());
  TEST_ASSERT_EQUAL_UINT64(3600000, h.At(0).duration_ms);
}

static void test_historico_anel_sobrescreve_mais_antigo() {
  History h;
  for (uint32_t i = 0; i < kHistoryCapacity + 5; i++) {
    h.Push(OutageRecord{static_cast<int64_t>(i), 0, i * 1000ULL});
  }
  TEST_ASSERT_EQUAL_UINT32(kHistoryCapacity, h.size());
  TEST_ASSERT_EQUAL_INT64(5, h.At(0).start_wall_ms);  // 0–4 saíram do anel
}

int main(int, char**) {
  UNITY_BEGIN();
  RUN_TEST(test_marcos_uma_vez_sem_spam);
  RUN_TEST(test_format_duration);
  RUN_TEST(test_historico_total_e_maior);
  RUN_TEST(test_historico_anel_sobrescreve_mais_antigo);
  return UNITY_END();
}
