# Rio Pratagy: onde restaurar a APP primeiro (v2, 30/12/2026)

No ar: https://geohorus.com/estudos/app-pratagy/ (gerado por `montar.py`).

**Por que a v0 de 04/12 foi trocada.** A v0 modelava os rios pelo relevo (442 km, 694 cabeceiras). Na conferência com imagem, um dos 10 primeiros trechos caía dentro de uma pedreira.
Com a rede mapeada da FBDS (1:25.000) são 130 km e 37 nascentes, perto dos 113 km do IBGE. A APP caiu de 2.814 para 805 ha e a parte sem vegetação nativa de 1.440 para 218 ha. **Não usar os números da v0.**

Ordem dos scripts: `01_bacia_v0.py` (só a parte da bacia), `01_dados_v2.py`, `02_app_fbds.py`, `03_indice_e_sensibilidade.py`, `04_imagens_mapa_v2.py`, `05_conferencia_visual.py`.
A FBDS sai de https://geo.fbds.org.br/AL/ (pastas HIDROGRAFIA de Maceió, Messias, Rio Largo e vizinhos).

Conferência visual: dos 20 primeiros trechos, 13 batem com a imagem e 7 saíram (linha deslocada ou dúvida). Falta campo.

```json
{
 "versao": "v2 (30/12/2026), rede FBDS 1:25.000",
 "bacia_km2": 144.9,
 "drenagem_km": 130.1,
 "nascentes_fbds": 37,
 "app_ha": 804.9,
 "app_nativa_ha": 581.0,
 "app_construida_ha": 5.6,
 "app_deficit_ha": 218.3,
 "deficit_pasto_ha": 193.2,
 "deficit_lavoura_ha": 24.6,
 "deficit_solo_exposto_ha": 0.6,
 "bacia_nativa_pct": 36.1,
 "deficit_com_perda_pos2008_ha": 5.0,
 "pesos_v0": {
  "F1": 0.3,
  "F2": 0.2,
  "F3": 0.25,
  "F4": 0.1,
  "F5": 0.15
 },
 "quintis_indice": [
  0.326,
  0.37,
  0.429,
  0.514
 ],
 "oat_mudanca_classe_pct": {
  "F1 x0.8": 12.0,
  "F1 x1.2": 10.2,
  "F2 x0.8": 10.8,
  "F2 x1.2": 8.6,
  "F3 x0.8": 11.3,
  "F3 x1.2": 10.2,
  "F4 x0.8": 0.6,
  "F4 x1.2": 0.6,
  "F5 x0.8": 0.6,
  "F5 x1.2": 0.6
 },
 "mc_rodadas": 500,
 "pct_pixels_estaveis": 84.4,
 "top20_trechos_deficit_ha": 52.7,
 "top20_trechos_ha_robusto": 28.5,
 "ha_sempre_top20": 28.1,
 "ha_top20_base": 43.7,
 "conferidos": 13,
 "fora_na_imagem": 7,
 "top10_conferidos_ha": 32.3
}
```
