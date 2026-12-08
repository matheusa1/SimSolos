# Escopo de telas e regras decididas

Base: `proposta.pdf` — *Desenvolvimento de um sistema web para interpretação de análises químicas de solo e simulação de correções de fertilidade*.

Este documento registra as decisões de escopo tomadas após a proposta. Onde há divergência, **este documento prevalece** e a proposta precisa ser reescrita nos pontos listados na seção "Ajustes necessários na proposta".

---

## 1. Telas do sistema

O sistema terá **4 telas de uso** (1.1 a 1.4). A entrega de contas e histórico acrescenta telas de conta e a lista do histórico (num painel lateral), descritas na seção 1.5.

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
- o mapeamento (template) pode ser salvo com nome e reaplicado em outros CSVs, associando colunas pelo nome do cabeçalho. Sem conta, fica no navegador (localStorage); com conta, fica na conta e vale em qualquer dispositivo (seção 1.5)
- a amostragem importada como conjunto fica na tela (e, com conta, é gravada; seção 1.5): a tela lista as amostras, permite alternar entre elas e usa a mesma configuração de correção para todas. Com conta, cada amostra interpretada vira uma análise independente no histórico (seção 1.5)
- amostras com dados faltantes ou inválidos são importadas sinalizadas e corrigidas no formulário
- amostragem montada à mão: "Adicionar amostra" transforma o que está no formulário na primeira amostra e abre uma vazia; também acrescenta amostras a uma amostragem de CSV. As amostras podem ser alternadas, renomeadas e removidas (com confirmação; a última não). Uma amostragem tem no máximo 2000 amostras; no limite, adicionar fica indisponível, com o motivo. Com conta, a amostragem pode ser renomeada e "Nova amostragem" volta ao formulário vazio. Sem amostragem aberta, a interpretação individual não muda

### 1.3 Tela de simulações

Rota única com **4 abas**: fósforo, potássio, calcário, gesso (RF08).

- Cada aba tem formulário reduzido e resultado próprio.
- Estado independente por aba.
- **A comparação entre múltiplos produtos acontece somente aqui.** Cada aba permite selecionar mais de um produto e ver as doses lado a lado.

### 1.4 Tela de referências e limitações

- Regras agronômicas adotadas e a fonte de cada uma (RNF05).
- Escopo excluído e limitações do resultado.

### 1.5 Contas, histórico e telas de conta

**Uso anônimo (padrão).** Todas as telas funcionam sem cadastro ou login. Nada do uso anônimo é gravado no servidor: o resultado não vai para o histórico, e templates e faixas personalizadas ficam no navegador (localStorage).

**Conta.** Cadastro com nome, e-mail e senha (mínimo de 8 caracteres). A conta é criada não confirmada: o sistema envia um e-mail de confirmação e só permite entrar depois que o link for aberto. Login com e-mail e senha, com a sessão mantida entre visitas e o usuário indicado na barra superior. Sair volta ao modo anônimo. Recuperação de senha por link de redefinição; ao redefinir, as sessões abertas são encerradas. Respostas de cadastro e recuperação são iguais existindo ou não a conta.

**Histórico (somente na tela de interpretação).**
- Cada interpretação concluída com sucesso (formulário, amostra de CSV ou média de amostras) é salva automaticamente na conta, com os dados do laudo, a configuração de correção, as faixas personalizadas usadas e a identificação da amostra, quando houver.
- Interpretação falhada na validação não é salva. Se o histórico não puder ser gravado, o resultado é exibido e o sistema avisa que a análise não foi salva.
- Sem duplicatas: uma análise idêntica a outra já salva não cria novo item; o existente sobe para o topo da lista.
- O histórico guarda os valores informados, não o resultado. Ao reabrir, a tela de análise é preenchida e o resultado é recalculado com as faixas salvas junto da análise, sem criar item nem mudar a ordem. Se as regras do sistema mudaram, o sistema avisa que o resultado pode diferir do original. Alterar e interpretar de novo usa as faixas atuais da conta e aplica as mesmas regras de salvamento.
- A lista do histórico mostra somente as análises do próprio usuário, da mais recente para a mais antiga, paginada, com renomear e excluir (exclusão com confirmação).

**Templates e faixas na conta.** Conectado, o usuário salva, aplica e remove templates de CSV e personaliza ou restaura faixas na conta, disponíveis em qualquer dispositivo. Ao entrar, se houver templates ou faixas no navegador que ainda não estão na conta, o sistema pergunta se deseja importá-los: a importação copia sem apagar nada do navegador e mantém a versão da conta em caso de conflito. "Não importar" não volta a ser perguntado para aquela conta naquele navegador.

**Mapa e propriedades.** Tela única (`/properties`), aberta pelo item "Propriedades" do menu, visível a todos. Não há item "Mapa" separado nem mapa em modal. Para visitante, a tela tem o título "Mapa". À esquerda fica o mapa e à direita a coluna da lista; em telas estreitas os blocos ficam empilhados. As propriedades são somente da conta: cada usuário vê apenas as próprias.
- Visitante: vê o mapa e a busca por coordenadas, com um convite para entrar no lugar da lista e do cadastro, sem ser redirecionado.
- Busca por coordenadas (qualquer usuário): nome do ponto, longitude e latitude; o mapa mostra o ponto e vai até ele. Valores inválidos mostram erro por campo.
- Lista (conta): as propriedades do usuário, da mais recente para a mais antiga, com nome, município e área em hectares, e um campo de busca por nome ou município, sem diferenciar maiúsculas nem acentos. O mapa desenha o contorno de todas, enquadradas na visão inicial. Sem propriedades, destaca a criação da primeira; se a lista não puder ser carregada, o mapa continua utilizável e a coluna mostra o aviso com "Tentar novamente". Excluir pede confirmação; as análises salvas permanecem e apenas perdem o vínculo.
- Seleção: pela lista ou pelo clique no contorno. O mapa aproxima a propriedade, destaca o contorno e o item e abre um popup com nome, município, observações (se houver), área, número de amostragens vinculadas, número de pontos posicionados (os da amostragem mais recentemente alterada entre as que têm ao menos um ponto) e hectares por ponto (área ÷ pontos; não disponível sem pontos).
- Criação: pela ação "Criar", num modal; ao salvar, a propriedade entra na lista já selecionada. A rota `/properties/new` continua exigindo conta (visitante vai para `/login`) e é usada pela importação de CSV. Campos: nome (obrigatório, único por conta sem diferenciar maiúsculas de minúsculas), município e observações (opcionais) e o polígono desenhado no mapa (um anel simples, sem cruzamentos). O polígono é guardado com PostGIS e a área em hectares é calculada no banco. Desenho por mouse, toque ou teclado (adicionar vértice no centro do mapa, desfazer, limpar e fechar), com o resumo (vértices e área) anunciado a leitores de tela.
- Vínculo na importação de CSV: na conclusão do assistente, o usuário conectado pode vincular a amostragem a uma propriedade (escolher, trocar ou remover; "Criar propriedade" abre outra aba sem perder a amostragem). A propriedade é indicada no painel de amostras e as análises salvas a partir de então ficam associadas a ela; o item do histórico mostra o nome. Remover o vínculo não altera análises já salvas e uma análise idêntica já salva mantém o vínculo existente. Visitante vê só um convite para entrar.
- Posicionar talhões: com a amostragem vinculada a uma propriedade, o usuário conectado vê no painel de amostras o botão "Posicionar talhões", que abre um mapa com o polígono da propriedade e, embaixo, uma bandeja com os talhões. Cada talhão é arrastado da bandeja para dentro da propriedade; o ponto pode ser movido ou removido. Alternativa sem arrastar (teclado e toque): selecionar o talhão e "Posicionar no centro do mapa", mover o ponto com as setas e remover com Delete. Um ponto fora do polígono não é aceito e o usuário é avisado. As posições só valem para a propriedade vinculada (trocar ou remover o vínculo, ou descartar a amostragem, as descarta) e ficam na amostragem até Confirmar; Cancelar as descarta. A posição é guardada na análise (ponto PostGIS) quando o talhão é interpretado: o servidor confere que o ponto está dentro da propriedade do próprio usuário e não salva nada se estiver fora. A posição não faz parte da identidade da análise: interpretar de novo o mesmo talhão com outra posição atualiza o ponto, e sem posição mantém o ponto salvo, desde que a propriedade seja a mesma. Amostra digitada à mão só pode ser posicionada com os dados completos, e perde a posição se deixar de estar completa. A média das amostras e a análise individual (sem amostragem) nunca levam posição. Um talhão posicionado e nunca interpretado não é guardado no banco.
- Ver interpolação: com as mesmas condições do posicionamento, o painel de amostras mostra o botão "Ver interpolação", habilitado com ao menos 3 amostras posicionadas. Ele abre um mapa com uma superfície do nível estimado de um elemento em toda a propriedade, com os marcadores das amostras, identificados pelo nome, por cima (o popup mostra o nome e o valor do laudo, com a unidade). O seletor lista os elementos que têm escala (argila, fósforo, carbono, pH, alumínio, H+Al, cálcio, magnésio e potássio) e ao menos um valor entre as amostras posicionadas; trocar de elemento atualiza a mesma camada. A estimativa é por IDW (peso 1/d², células de 1/40 da largura da propriedade, menores em propriedade estreita para caber ao menos 5 no lado menor, com piso de 5 m e no máximo 2500, só as de centroide dentro do polígono), calculada no navegador. Valor fora do intervalo aceito pelo campo na análise (pH acima de 14, por exemplo) fica sem valor só para aquele elemento. A cor é por classe, com a escala fixa por elemento tirada das regras padrão de interpretação (as faixas personalizadas da conta não valem aqui); o fósforo usa a faixa de argila da média das amostras posicionadas e o potássio é convertido para cmolc/dm³. Com menos de 3 amostras com valor, o mapa mostra um aviso no lugar da superfície; com valores iguais, um único nível. O algoritmo fica atrás da interface `Interpolator` e a validação cruzada leave-one-out (RMSE e MAE por elemento) existe como função pura, sem tela, para comparar com krigagem no TCC.
- Amostragens no histórico: com conta conectada, toda amostragem, importada de CSV ou montada à mão, é gravada automaticamente com todas as amostras (inclusive as incompletas ou com valor inválido, como digitadas), os nomes, a propriedade vinculada e as posições, e qualquer mudança (valores, nomes, lista de amostras, vínculo ou posições) regrava a mesma amostragem, inclusive depois de reaberta. Visitante não grava nada. Importar o mesmo CSV outra vez cria outra amostragem, mas tentar de novo uma gravação que falhou não duplica. Na lista do histórico a amostragem é um item próprio ao lado das análises, com o nome (o do arquivo, no CSV; "Amostragem", na manual; renomeável com ela aberta), a propriedade, o número de amostras e de posicionadas e a data da última alteração; pode ser aberta e excluída (com confirmação), e excluir não apaga as análises individuais já salvas. A amostragem excluída que ainda está na tela não é recriada, e o usuário é avisado. Abrir leva a `/analysis?sampling=<id>` e restaura os dados atuais: lista de amostras com a primeira selecionada, vínculo e posições; com outra amostragem na tela, pede confirmação para substituir. Excluída a propriedade, a amostragem permanece sem vínculo e sem posições visíveis. Falha ao gravar não bloqueia a tela e é avisada, com "Tentar novamente"; uma amostragem grande demais para o envio fica só na tela, com aviso próprio. A média das amostras não é gravada. Id de outro usuário, inexistente ou banco fora do ar mostram aviso de indisponível.
- Fora desta entrega: editar propriedade, interpolação de elementos derivados (V%, CTC), da página da propriedade ou das análises salvas, coordenadas lidas do CSV, exibir os pontos salvos no histórico ou na análise reaberta (o dado já é carregado), polígonos com furos ou múltiplos, importação de KML/shapefile/GeoJSON, compartilhamento.

**Telas de conta.** Entrar (`/login`), criar conta (`/register`), esqueci a senha (`/forgot-password`), redefinir a senha (`/reset-password`), confirmar o e-mail (`/confirm-email`) e o histórico, que não é uma tela própria: abre num painel lateral (drawer) a partir do menu superior e dos atalhos da tela de interpretação. A análise reaberta do histórico usa a tela de interpretação (`/analysis`).

---

## 2. Produtos

- Produtos ficam como **lista fixa no código**, no módulo de *dados de referência* (seção 3.12 da proposta).
- Organizados por tipo: calcário, gesso, fontes de fósforo, fontes de potássio.
- Cada simulação tem um **select de produto**, que preenche PRNT, concentração, eficiência e composição conforme o tipo.
- Os campos preenchidos são **editáveis** pelo usuário.
- A edição vale **somente para o cálculo atual**. Não há cadastro nem catálogo de produtos. Quando a análise é guardada no histórico, grava os parâmetros usados nela, sem criar um cadastro.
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
- comparação lado a lado entre múltiplas análises, do histórico ou de uma amostragem CSV (a importação permite alternar entre as amostras de uma amostragem, em memória; no histórico, cada análise é aberta separadamente)
- renomear uma amostragem pela lista do histórico (renomeia-se com ela aberta), agrupar análises já salvas em uma amostragem e detectar edição simultânea da mesma amostragem em duas abas ou aparelhos

Excluídos da entrega de contas e histórico:

- histórico das simulações (fósforo, potássio, calcário, gesso)
- login social
- papéis, permissões e compartilhamento de análises entre usuários
- busca e filtros no histórico
- edição de perfil, troca de e-mail e exclusão de conta
- limpeza periódica de registros de usuários anônimos
- hospedagem e provisionamento do Postgres de produção

Já estava fora pela proposta e continua fora:

- recomendação de adubação para cultura específica, exigência nutricional, produtividade esperada, época de aplicação e manejo
- emissão de receituário agronômico
- integração automática com laboratórios e leitura de laudos em formatos externos (exceto a importação manual de CSV de amostragem descrita na seção 1.2; PDF, xlsx e outros formatos seguem fora)
- compra de insumos e controle da aplicação no campo
- múltiplos papéis de usuário, níveis de permissão e fluxo de aprovação (cada conta é de um único usuário, sem papéis)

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

- Aplicação **Next.js única**. Sem backend nem API independente: a API de autenticação (Better Auth) roda como rota do próprio Next.js (`/api/auth/[...all]`).
- **Banco de dados:** PostgreSQL com a extensão PostGIS (propriedades guardadas como `geography`), acessado com Drizzle ORM (driver `pg`). Migrações SQL versionadas na pasta `drizzle/`; a primeira migração de propriedades cria a extensão.
- **Autenticação:** Better Auth, com sessão em cookie e sessão anônima criada no cliente. Tabelas de usuário, sessão, conta e verificação seguem o formato gerado pela biblioteca.
- **E-mail:** SMTP (nodemailer), para confirmação e redefinição de senha.
- Componentes React para formulários, navegação, tabelas, gráficos e mensagens.
- Validações e cálculos executados no servidor por funções da própria aplicação.

Módulos (seção 3.12 da proposta):

| Módulo | Responsabilidade |
|---|---|
| interface | páginas, formulários e componentes de apresentação |
| funções de servidor | recebimento, validação e coordenação do processamento |
| módulos agronômicos | fórmulas, conversões, classificações e simulações |
| dados de referência | tabelas de interpretação, parâmetros das regras e lista fixa de produtos |
| conta e histórico | autenticação, histórico de análises, templates e faixas da conta, repositórios no PostgreSQL |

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
- **Autenticação e histórico** — a proposta precisa refletir que há contas (e-mail e senha, com confirmação e recuperação) e uso anônimo; que as análises interpretadas, os templates de CSV e as faixas personalizadas são salvos na conta; e que o banco é PostgreSQL com Drizzle e a autenticação é feita com Better Auth. O resumo, os objetivos, os requisitos funcionais e a arquitetura precisam citar esses pontos, e a seção 3.12 deve descrever o módulo de conta e persistência.

Inconsistências pré-existentes, não relacionadas a estas decisões:

- capa datada de 2023, com referências acessadas em 2026 e tabelas atribuídas a "Autoria própria (2026)"
- orientador em branco na folha de rosto
- seção 1.5 anuncia capítulos de trabalhos correlatos e de materiais e métodos que não constam do sumário
- "O Tabela 1" e "O Tabela 2" — erro de concordância
