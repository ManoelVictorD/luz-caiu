// ESP-09 (2026-12-28): interfaces não usadas desligadas, ETSI EN
// 303 645 disposição 5.6-1. A política é a mesma que o main.cpp
// aplica ao declarar a estação Wi-Fi e desligar o ponto de acesso.
#include <unity.h>

#include "esp09_interfaces.h"

using namespace luzcaiu;

void setUp() {}
void tearDown() {}

void test_so_a_estacao_wifi_fica_ligada() {
  TEST_ASSERT_TRUE(kInterfacesDoAparelho.wifi_estacao);
  TEST_ASSERT_FALSE(kInterfacesDoAparelho.wifi_ponto_de_acesso);
  TEST_ASSERT_FALSE(kInterfacesDoAparelho.bluetooth);
  TEST_ASSERT_FALSE(kInterfacesDoAparelho.telnet);
  TEST_ASSERT_FALSE(kInterfacesDoAparelho.ftp);
  TEST_ASSERT_FALSE(kInterfacesDoAparelho.servidor_web_local);
  TEST_ASSERT_TRUE(InterfacesConformeEtSi(kInterfacesDoAparelho));
}

void test_depuracao_e_atualizacao_sem_assinatura_desligadas() {
  TEST_ASSERT_FALSE(kInterfacesDoAparelho.ota_por_rede_sem_assinatura);
  TEST_ASSERT_FALSE(kInterfacesDoAparelho.comando_por_serial);
  TEST_ASSERT_FALSE(kInterfacesDoAparelho.depuracao_jtag);
}

void test_qualquer_interface_extra_reprova_a_politica() {
  PoliticaInterfaces com_ap = kInterfacesDoAparelho;
  com_ap.wifi_ponto_de_acesso = true;
  TEST_ASSERT_FALSE(InterfacesConformeEtSi(com_ap));
  PoliticaInterfaces com_jtag = kInterfacesDoAparelho;
  com_jtag.depuracao_jtag = true;
  TEST_ASSERT_FALSE(InterfacesConformeEtSi(com_jtag));
  PoliticaInterfaces sem_estacao = kInterfacesDoAparelho;
  sem_estacao.wifi_estacao = false;
  TEST_ASSERT_FALSE(InterfacesConformeEtSi(sem_estacao));
}

int main(int, char**) {
  UNITY_BEGIN();
  RUN_TEST(test_so_a_estacao_wifi_fica_ligada);
  RUN_TEST(test_depuracao_e_atualizacao_sem_assinatura_desligadas);
  RUN_TEST(test_qualquer_interface_extra_reprova_a_politica);
  return UNITY_END();
}
