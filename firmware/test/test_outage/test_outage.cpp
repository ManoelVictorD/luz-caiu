// Testes Unity — máquina de estados queda/retorno (espelho do simulador).
#include <unity.h>

#include "outage.h"

using namespace luzcaiu;

void setUp() {}
void tearDown() {}

static Event FeedRange(OutageDetector& d, uint64_t from_s, uint64_t to_s, bool mains,
                       int64_t wall0 = 1765140120000LL) {
  Event last;
  for (uint64_t s = from_s; s <= to_s; s++) {
    Event e = d.Feed(s * 1000, wall0 + static_cast<int64_t>(s * 1000), mains);
    if (e.type != EventType::kNenhum) last = e;
  }
  return last;
}

static void test_queda_confirma_apos_5s_no_instante_inicial() {
  OutageDetector d;
  FeedRange(d, 0, 9, true);
  Event none = FeedRange(d, 10, 14, false);
  TEST_ASSERT_EQUAL_INT(static_cast<int>(EventType::kNenhum), static_cast<int>(none.type));
  Event queda = FeedRange(d, 15, 20, false);
  TEST_ASSERT_EQUAL_INT(static_cast<int>(EventType::kQueda), static_cast<int>(queda.type));
  TEST_ASSERT_EQUAL_UINT64(10000, queda.at_mono_ms);
  TEST_ASSERT_EQUAL_INT(static_cast<int>(State::kSemEnergia), static_cast<int>(d.state()));
}

static void test_oscilacao_nao_vira_queda() {
  OutageDetector d;
  FeedRange(d, 0, 9, true);
  FeedRange(d, 10, 12, false);
  Event e = FeedRange(d, 13, 30, true);
  TEST_ASSERT_EQUAL_INT(static_cast<int>(EventType::kOscilacao), static_cast<int>(e.type));
  TEST_ASSERT_EQUAL_UINT64(3000, e.duration_ms);
  TEST_ASSERT_EQUAL_UINT32(1, d.flicker_count());
  TEST_ASSERT_EQUAL_UINT32(0, d.outage_count());
}

static void test_retorno_exige_10s_e_duracao_exata() {
  OutageDetector d;
  FeedRange(d, 0, 9, true);
  FeedRange(d, 10, 3609, false);
  Event e = FeedRange(d, 3610, 3620, true);
  TEST_ASSERT_EQUAL_INT(static_cast<int>(EventType::kRetorno), static_cast<int>(e.type));
  TEST_ASSERT_EQUAL_UINT64(3600000, e.duration_ms);
}

static void test_retorno_instavel_mesma_queda() {
  OutageDetector d;
  FeedRange(d, 0, 9, true);
  FeedRange(d, 10, 100, false);
  FeedRange(d, 101, 104, true);
  FeedRange(d, 105, 200, false);
  TEST_ASSERT_EQUAL_UINT32(1, d.outage_count());
  Event e = FeedRange(d, 201, 220, true);
  TEST_ASSERT_EQUAL_UINT64(191000, e.duration_ms);
}

static void test_sem_relogio_duracao_intacta() {
  OutageDetector d;
  for (uint64_t s = 0; s <= 9; s++) d.Feed(s * 1000, -1, true);
  Event queda;
  for (uint64_t s = 10; s <= 30; s++) {
    Event e = d.Feed(s * 1000, -1, false);
    if (e.type != EventType::kNenhum) queda = e;
  }
  TEST_ASSERT_EQUAL_INT64(-1, queda.at_wall_ms);
  Event retorno;
  for (uint64_t s = 31; s <= 60; s++) {
    Event e = d.Feed(s * 1000, -1, true);
    if (e.type != EventType::kNenhum) retorno = e;
  }
  TEST_ASSERT_EQUAL_UINT64(21000, retorno.duration_ms);
}

static void test_sample_invalido_ignorado() {
  OutageDetector d;
  FeedRange(d, 0, 9, true);
  Event e = d.Feed(5000, -1, false);  // monotônico para trás
  TEST_ASSERT_EQUAL_INT(static_cast<int>(EventType::kNenhum), static_cast<int>(e.type));
  TEST_ASSERT_EQUAL_UINT32(1, d.invalid_samples());
  TEST_ASSERT_EQUAL_INT(static_cast<int>(State::kComEnergia), static_cast<int>(d.state()));
}

static void test_open_outage_ms() {
  OutageDetector d;
  FeedRange(d, 0, 9, true);
  FeedRange(d, 10, 30, false);
  TEST_ASSERT_EQUAL_UINT64(60000, d.OpenOutageMs(70000));
  FeedRange(d, 31, 60, true);
  TEST_ASSERT_EQUAL_UINT64(0, d.OpenOutageMs(70000));
}

static void test_samples_esparsos_queda_nao_oscilacao() {
  OutageDetector d;
  d.Feed(0, -1, true);
  d.Feed(10000, -1, false);
  Event queda = d.Feed(70000, -1, true);
  TEST_ASSERT_EQUAL_INT(static_cast<int>(EventType::kQueda), static_cast<int>(queda.type));
  Event retorno = d.Feed(85000, -1, true);
  TEST_ASSERT_EQUAL_INT(static_cast<int>(EventType::kRetorno), static_cast<int>(retorno.type));
  TEST_ASSERT_EQUAL_UINT64(60000, retorno.duration_ms);
  TEST_ASSERT_EQUAL_UINT32(0, d.flicker_count());
}

int main(int, char**) {
  UNITY_BEGIN();
  RUN_TEST(test_queda_confirma_apos_5s_no_instante_inicial);
  RUN_TEST(test_oscilacao_nao_vira_queda);
  RUN_TEST(test_retorno_exige_10s_e_duracao_exata);
  RUN_TEST(test_retorno_instavel_mesma_queda);
  RUN_TEST(test_sem_relogio_duracao_intacta);
  RUN_TEST(test_sample_invalido_ignorado);
  RUN_TEST(test_open_outage_ms);
  RUN_TEST(test_samples_esparsos_queda_nao_oscilacao);
  return UNITY_END();
}
