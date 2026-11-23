# Escopo de telas e regras decididas

Base: `proposta.pdf` — *Desenvolvimento de um sistema web para interpretação de análises químicas de solo e simulação de correções de fertilidade*.

Este documento registra as decisões de escopo tomadas após a proposta. Onde há divergência, **este documento prevalece** e a proposta precisa ser reescrita nos pontos listados na seção "Ajustes necessários na proposta".

---

## 1. Telas do sistema

O sistema terá **4 telas**.

### 1.1 Tela inicial

- Entrada do sistema.
- Dois caminhos: **Interpretar análise completa** e **Simulações**.
- Aviso de que o sistema é ferramenta de apoio à decisão e não substitui avaliação de profissional habilitado (RNF08).

### 1.2 Tela de interpretação da análise

Tela única, com resultados exibidos progressivamente após o envio dos dados. Consolida o que a proposta separava em formulário, resultado, configuração e comparativo.

**Formulário de entrada** (RF01, RF02):

- faixa e teor de argila
- teores de areia e silte (opcionais)
- fósforo
- carbono
- pH em CaCl₂
- alumínio trocável (Al³⁺)
- acidez potencial (H + Al)
- cálcio + magnésio
- cálcio
- magnésio
- potássio
- saturação por bases que se pretende alcançar (meta de V%)

**Modal de configuração:**

- meta de V%
- parâmetros dos produtos usados na correção

Área **não** é informada pelo usuário. As doses são sempre expressas por hectare.

**Resultados na mesma tela:**

- indicadores derivados: SB, CTC efetiva (t), CTC potencial (T), V%, m% (RF03)
- classificação por atributo: valor, unidade, classe (RF04)
- atributos abaixo ou fora da meta (RF05)
- comparativo antes/depois: atributo, valor original, interpretação original, valor estimado, interpretação estimada (RF06, RF07)
- gráficos comparativos (RF12)
- busca/filtro por atributo na tabela de resultados

**Importação de amostragem por CSV:**

- botão "Importar CSV" abre um assistente em passos: arquivo (selecionar ou arrastar; separador "," ou ";" detectado), mapeamento de colunas com unidade por coluna e conclusão
- carbono é calculado a partir da matéria orgânica (MO ÷ 1,724) quando falta; Ca, Mg ou Ca + Mg ausente é calculado a partir dos outros dois
- o mapeamento pode ser salvo com nome no navegador (localStorage) e reaplicado em outros CSVs, associando colunas pelo nome do cabeçalho
- a amostragem importada fica em memória (não é persistida): a tela lista as amostras, permite alternar entre elas e usa a mesma configuração de correção para todas
- amostras com dados faltantes ou inválidos são importadas sinalizadas e corrigidas no formulário

### 1.3 Tela de simulações

Rota única com **4 abas**: fósforo, potássio, calcário, gesso (RF08).

- Cada aba tem formulário reduzido e resultado próprio.
- Estado independente por aba.
- **A comparação entre múltiplos produtos acontece somente aqui.** Cada aba permite selecionar mais de um produto e ver as doses lado a lado.

### 1.4 Tela de referências e limitações

- Regras agronômicas adotadas e a fonte de cada uma (RNF05).
- Escopo excluído e limitações do resultado.

---

## 2. Produtos

- Produtos ficam como **lista fixa no código**, no módulo de *dados de referência* (seção 3.12 da proposta).
- Organizados por tipo: calcário, gesso, fontes de fósforo, fontes de potássio.
- Cada simulação tem um **select de produto**, que preenche PRNT, concentração, eficiência e composição conforme o tipo.
- Os campos preenchidos são **editáveis** pelo usuário.
- A edição vale **somente para o cálculo atual**. Não há persistência, cadastro nem catálogo.
- Os valores editados são **validados no servidor** antes do cálculo.

---

## 3. Fora de escopo

Removido em relação à proposta:

- geração de relatório em PDF e tela correspondente (RF13)
- catálogo de produtos
- cadastro e persistência de produtos personalizados (RF09, RF10)
- **preço de produto, custo estimado por área e comparação por custo** (RF11)
- equivalência kg/ha e kg/alqueire e gráfico de dose × custo
- entrada de área pelo usuário — dose sempre por hectare
- histórico de análises persistido e comparação lado a lado entre múltiplas amostras (a importação de CSV permite alternar entre as amostras de uma amostragem, em memória)

Já estava fora pela proposta e continua fora:

- recomendação de adubação para cultura específica, exigência nutricional, produtividade esperada, época de aplicação e manejo
- emissão de receituário agronômico
- integração automática com laboratórios e leitura de laudos em formatos externos (exceto a importação manual de CSV de amostragem descrita na seção 1.2; PDF, xlsx e outros formatos seguem fora)
- compra de insumos e controle da aplicação no campo
- múltiplos papéis de usuário, níveis de permissão e fluxo de aprovação

---

## 4. Regras de cálculo

Referência principal: *Manual de Adubação e Calagem para o Estado do Paraná* (PAULETTI; MOTTA, 2019).

Indicadores derivados:

- `SB = Ca²⁺ + Mg²⁺ + K⁺` — sódio fora do escopo
- `t = SB + Al³⁺` (CTC efetiva)
- `T = SB + (H + Al)` (CTC potencial)
- `V(%) = 100 × SB / T`
- `m(%) = 100 × Al³⁺ / t`

Regras gerais:

- Todas as parcelas devem estar na mesma unidade antes da soma. O sistema conhece a unidade de entrada e aplica o fator de conversão quando necessário.
- CTC efetiva e CTC potencial são grandezas distintas, preservadas separadamente no modelo de dados e na apresentação.
- Precisão interna preservada durante o processamento; arredondamento só na apresentação (RNF06).
- Cada regra de interpretação registra os limites numéricos, o atributo, a unidade, o método analítico, as condições adicionais e a referência bibliográfica (RNF05).
- Calagem usa CTC potencial, V% atual, V% meta e PRNT do produto.
- Gesso é funcionalidade independente da calagem, com critérios e resultados próprios. A interface não pode apresentá-lo como substituto do calcário.
- Fósforo e potássio: elevar o teor atual até a meta. O cálculo distingue teor do elemento, teor equivalente (P₂O₅, K₂O) e eficiência da fonte.

---

## 5. Regras de validação e apresentação

- Validação executada **no servidor**; valores vindos da interface são tratados como não confiáveis.
- Rejeitar valores negativos, percentuais fora do intervalo permitido e texto onde se espera número.
- Quando cálcio, magnésio e a soma Ca + Mg forem todos informados, verificar consistência entre eles. Diferença acima da tolerância definida é comunicada antes da interpretação.
- Campo obrigatório ausente é sinalizado no formulário. O sistema **nunca** completa o cálculo com valor presumido.
- Quando não existir regra compatível com os dados informados, o atributo é marcado como **não classificável**. É proibido usar automaticamente a faixa mais próxima.
- Cada campo exibe a unidade esperada e, quando necessário, explicação curta (RNF03).
- Cor não pode ser o único portador de significado nas classes de interpretação.
- O resultado "após a correção" é cenário calculado, não previsão de laudo laboratorial futuro. A tela deve comunicar isso.
- O diagnóstico apresentado tem caráter de apoio e depende do contexto da propriedade.

---

## 6. Arquitetura

- Aplicação **Next.js única**. Sem backend nem API independente.
- Componentes React para formulários, navegação, tabelas, gráficos e mensagens.
- Validações e cálculos executados no servidor por funções da própria aplicação.

Módulos (seção 3.12 da proposta):

| Módulo | Responsabilidade |
|---|---|
| interface | páginas, formulários e componentes de apresentação |
| funções de servidor | recebimento, validação e coordenação do processamento |
| módulos agronômicos | fórmulas, conversões, classificações e simulações |
| dados de referência | tabelas de interpretação, parâmetros das regras e lista fixa de produtos |

- Módulos agronômicos implementados como funções que recebem dados e devolvem resultados, sem acessar a interface.
- Nenhuma fórmula dentro de componente visual ou de função que recebe formulário.
- O módulo de *relatórios* previsto na proposta deixa de existir junto com o PDF.

---

## 7. Testes

Testes automatizados obrigatórios (RNF07) cobrindo:

- valores representativos de cada classe de interpretação
- limites entre intervalos
- entradas inválidas
- conversões de unidade
- produtos com diferentes concentrações e PRNT
- casos de uso principais

Resultados esperados obtidos de exemplos calculados conforme as referências agronômicas adotadas.

---

## 8. Ajustes necessários na proposta

Pontos do `proposta.pdf` que ficaram divergentes desta decisão e precisam ser reescritos:

- **Resumo e abstract** — prometem comparar custos estimados e cadastrar produtos personalizados.
- **Seção 1.3.2 (objetivos específicos)** — item de comparação entre fontes e cadastro de produtos personalizados.
- **Seção 3.8 (Produtos e comparação de cenários)** — descreve catálogo, produto personalizado, preço, custo por área, kg/ha e kg/alqueire.
- **Seção 3.9** — cita geração de relatório em PDF.
- **Tabela 1 (requisitos funcionais)** — remover RF09, RF11 e RF13; reescrever RF10 como "editar os parâmetros do produto selecionado para a simulação atual".
- **Seção 3.12** — remover o módulo de relatórios.

Inconsistências pré-existentes, não relacionadas a estas decisões:

- capa datada de 2023, com referências acessadas em 2026 e tabelas atribuídas a "Autoria própria (2026)"
- orientador em branco na folha de rosto
- seção 1.5 anuncia capítulos de trabalhos correlatos e de materiais e métodos que não constam do sumário
- "O Tabela 1" e "O Tabela 2" — erro de concordância
