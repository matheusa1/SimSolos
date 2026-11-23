# Cenários de avaliação do sistema

Cenários das seções 4.2.3 e 4.3.5 do TCC. Cada um registra entrada, regra aplicada, etapas e saída esperada.

- **Saída esperada**: calculada fora da aplicação pelo script [`expected_values.py`](expected_values.py) (`python3 docs/cenarios-teste/expected_values.py`), só com as fórmulas e os valores de referência descritos aqui.
- **Execução**: os testes `src/server/evaluation-scenarios-analysis.test.ts` e `src/server/evaluation-scenarios-simulations.test.ts` enviam as mesmas entradas às funções de servidor (as mesmas chamadas pelas telas) e comparam a saída com o valor esperado com 6 casas decimais, sem arredondamento intermediário. Rodar com `bun run test`.
- Os valores abaixo aparecem com 2 casas só para leitura.
- Os valores de referência (faixas de interpretação, metas, produtos) ainda estão marcados como provisórios no código (`needsReview`). Se forem alterados, os cenários de classificação e de dose precisam ser recalculados.

## Amostra base

| Atributo | Valor |
| --- | --- |
| Faixa de argila | 35–60 % (argila 42 %, areia 28 %, silte 30 %) |
| P (Mehlich-1) | 6,4 mg/dm³ |
| C | 21 g/dm³ |
| pH CaCl₂ | 4,8 |
| Al³⁺ | 0,45 cmolc/dm³ |
| H + Al | 6,20 cmolc/dm³ |
| Ca²⁺ | 2,10 cmolc/dm³ |
| Mg²⁺ | 1,00 cmolc/dm³ |
| K⁺ | 0,18 cmolc/dm³ |
| Meta de V% | 70 % |
| Calcário | dolomítico (PRNT 85, CaO 30 %, MgO 18 %) |
| Fonte de P | superfosfato triplo (P₂O₅ 46 %, eficiência 30 %) |
| Fonte de K | cloreto de potássio (K₂O 60 %, eficiência 70 %) |

Camada de referência: p = 20 cm.

## Interpretação da análise

| Cenário | Entrada | Regra | Etapas | Saída esperada | Resultado |
| --- | --- | --- | --- | --- | --- |
| CEN-01 Indicadores | Amostra base | SB = Ca + Mg + K; t = SB + Al; T = SB + (H + Al); V = 100·SB/T; m = 100·Al/t | 2,10 + 1,00 + 0,18; 3,28 + 0,45; 3,28 + 6,20; 100·3,28/9,48; 100·0,45/3,73 | SB 3,28; t 3,73; T 9,48 cmolc/dm³; V 34,60 %; m 12,06 % | Passou |
| CEN-01 Classificação | Amostra base | Tabelas de interpretação em `src/reference-data/interpretation-rules.ts`, intervalos (mín; máx] | Busca da regra por atributo, método e faixa de argila | pH acidez alta; P médio; K médio; Ca médio; Mg médio; C alto; Al médio; H + Al alto; V% baixo; m% baixo | Passou |
| CEN-02 Conversão de K | K = 70,3764 mg/dm³ | K (cmolc/dm³) = K (mg/dm³) / 390,98 | 70,3764 / 390,98 | K 0,18 cmolc/dm³; SB 3,28 | Passou |
| CEN-03 Derivação de Mg | Ca 2,10 e Ca + Mg 3,10 (Mg em branco) | Mg = (Ca + Mg) − Ca | 3,10 − 2,10 | Mg 1,00 cmolc/dm³ | Passou |
| CEN-04 Limite de classe | pH 5,0 e pH 5,01 | Classe "acidez alta" = (4,3; 5,0] | 5,0 pertence ao intervalo; 5,01 cai no seguinte | 5,0 → acidez alta; 5,01 → acidez média | Passou |
| CEN-05 Entradas inválidas | P = −1; C = "abc"; Al vazio; meta V% = 120; Ca + Mg = 3,5 | Validação no servidor; tolerância Ca + Mg = 0,1 cmolc/dm³ | |2,10 + 1,00 − 3,5| = 0,4 > 0,1 | Erro em cada campo, sem cálculo; Ca + Mg = 3,15 aceito (diferença 0,05) | Passou |
| CEN-06 Sem regra compatível | Areia 28 % e silte 30 % | Sem tabela adotada para areia e silte | Nenhuma faixa vizinha é usada | "Não classificável" | Passou |
| CEN-08 Cenário após correção | Amostra base | Calagem (CEN-07) + elevação de K (CEN-11); N = ΔCa + ΔMg; Al' = máx(0, Al − N); (H + Al)' = máx(0, H + Al − N) | ΔCa 1,80; ΔMg 1,50; N 3,29; K' 0,30 | SB' 6,69; T' 9,60 cmolc/dm³; V' 69,73 %; m' 0,00 % | Passou |

## Simulações isoladas

| Cenário | Entrada | Regra | Etapas | Saída esperada | Resultado |
| --- | --- | --- | --- | --- | --- |
| CEN-07 Calagem, PRNT diferentes | V₁ 34,60 %; V₂ 70 %; T 9,48; dolomítico (PRNT 85), calcítico (PRNT 90, CaO 42, MgO 4), magnesiano (PRNT 78, CaO 32, MgO 12) | NC (t/ha) = (V₂ − V₁)·T / PRNT · (p/20); ΔCa = NC·1000·CaO%·PRNT% / (28,04·p); ΔMg = NC·1000·MgO%·PRNT% / (20,15·p) | (70 − 34,60)·9,48 / 85 | NC 3,95 / 3,73 / 4,30 t/ha; dolomítico: ΔCa 1,80 e ΔMg 1,50 cmolc/dm³ | Passou |
| CEN-09 Calagem desnecessária | V₁ 72 %; V₂ 70 % | V₁ ≥ V₂ → NC = 0 | — | Dose 0, "sem necessidade" | Passou |
| CEN-10 Fósforo, concentrações diferentes | P 6,4 → meta 10 mg/dm³; triplo (46 %) e simples (18 %), eficiência 30 % | P (kg/ha) = ΔP·0,1·p; P₂O₅ = P·2,2914; dose = P₂O₅ / conc% / efic% | 3,6·0,1·20 = 7,2; 7,2·2,2914 = 16,50 | Triplo 119,55 kg/ha; simples 305,52 kg/ha | Passou |
| CEN-11 Potássio, concentrações diferentes | K 0,18 → meta 0,30 cmolc/dm³; cloreto (60 %) e sulfato (50 %), eficiência 70 % | K (kg/ha) = ΔK·39,098·p; K₂O = K·1,2046; dose = K₂O / conc% / efic% | 0,12·39,098·20 = 93,84; ·1,2046 = 113,03 | Cloreto 269,13 kg/ha; sulfato 322,95 kg/ha | Passou |
| CEN-12 Nutriente já na meta | P 12 → meta 10 mg/dm³ | ΔP = máx(0, meta − P) | máx(0, −2) = 0 | Dose 0, "sem necessidade" | Passou |
| CEN-13 Gesso (método "Teor de argila × 50") | Argila 42 %; subsolo Ca 0,3, Al 0,6, m 25 %; gesso agrícola (Ca 17 %, S 14 %) e alta pureza (Ca 20 %, S 16 %) | NG = 50·argila·Ca_ref / Ca_produto (Ca_ref = 17 %); indicação se Ca < 0,5 ou Al > 0,5 ou m > 20 % em 20–40 cm | 50·42 = 2100; 2100·17/20 = 1785 | Agrícola 2100 kg/ha (Ca 357, S 294); alta pureza 1785 kg/ha (Ca 357, S 285,6); critério indicado. Sem dados de subsolo: dose igual, critério "não avaliado" | Passou |
| CEN-13b Gesso (método padrão, saturação por Ca na CTCe) | Subsolo Ca 0,2, Mg 0,2, K 0,09, Al 1,4; gesso agrícola (Ca 17 %) | CTCe = K+Mg+Ca+Al; NG (t/ha) = (0,6·CTCe − Ca)·6,4 | CTCe 1,89; (0,6·1,89 − 0,2)·6,4 = 5,98 | NG ≈ 5 977,6 kg/ha (≈ 6,0 t/ha, igual ao slide); sem Ca/Mg/K/Al informados, erro de campo obrigatório | Passou (teste automatizado) |

## Observação para a análise dos resultados

No CEN-08, a V% estimada após a calagem fica em 69,73 %, abaixo da meta de 70 %, mesmo com o K elevado. Isso acontece porque o aporte de Ca e Mg é estimado pela composição do calcário (CaO, MgO e fração reativa = PRNT), e não pela diferença de V% usada na fórmula da necessidade de calagem. O cenário após a correção é uma estimativa, e essa diferença pode ser discutida no capítulo de resultados.
