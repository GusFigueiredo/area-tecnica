# Área Técnica — protótipo

Simulador de carreira do Brasileirão Série A (GDD v1.2). Protótipo funcional: o visual é provisório, mas os cards estão nas posições das telas de referência.

## Como rodar

Abra `index.html` no navegador (duplo clique). Não precisa de servidor nem de instalação.
Os saves ficam no `localStorage` do navegador. Use **Exportar** (rodapé) para baixar a carreira em JSON e **Importar** na tela inicial para recuperá-la.

Testes do núcleo (requer Node):

```
node tests/core.test.js
```

## Estrutura

```
index.html
css/style.css            estilo provisório (cores em variáveis no :root)
js/core/                 regras do jogo, sem DOM (também rodam em Node)
  util.js                RNG com semente, datas, formatação em euro
  data.js                posições, 8 formações, 7 estilos, clubes, janelas, objetivos
  continental.js         países, 81 clubes estrangeiros, vagas, datas, premiação das copas
  realdata_cont.js       elencos reais de 20 sul-americanos (gerado por tools/build_realdata_cont.py)
  realdata_world.js      grandes ligas europeias + brasileiros em outras ligas (gerado por tools/build_world_data.py)
  lz.js                  compressão dos saves no localStorage
  cups.js                Libertadores, Sul-Americana e Copa do Brasil; registro de plugins para as outras competições
  domestic.js            Estaduais (8 estados) e Supercopa do Brasil
  world.js               clubes de outros continentes, campeões continentais, Copa Intercontinental e Mundial de Clubes
  market.js              regra dos rivais e negociações entre clubes da IA
  coach.js               carreira do técnico: passagens, retrospecto, reputação e propostas de outros clubes
  achievements.js        conquistas: 53 regras, XP por raridade, contadores e registro no save
  generate.js            geração de elencos fictícios e valor de mercado
  engine.js              motor de partida: gera a lista de eventos com semente
  season.js              tabela turno/returno, datas das rodadas, classificação, janelas
  career.js              estado da carreira, avanço de tempo, mercado, objetivos, notícias, virada de temporada
  press.js               imprensa: veículos (CazéTV, TNT Sports BR, BTB Sports), colunas sobre o técnico, frases pós-jogo
  storage.js             saves com versão de schema, exportar/importar
js/ui/                   telas (HTML em string + delegação de eventos)
  inicial.js             lista de carreiras e nova carreira
  inicio.js  elenco.js  escalacao.js  calendario.js  clube.js  partida.js  penaltis.js  tecnico.js
  visuals.js (camisas, padrão dos uniformes, gráficos)  flags.js (bandeiras em SVG)  conquistas.js (notificação e seção de conquistas)  tutorial.js (tour do auxiliar técnico)  jogador.js (ficha do jogador)  festa.js (confete e números animados)
  classificacao.js       tela Classificação (troca de competição ‹ › e abas por fase)
js/app.js                navegação por hash, ações e autosave
tests/core.test.js       tabela de jogos, determinismo, balanceamento e uma temporada completa
```

## O que já funciona

- Criar, continuar, excluir, exportar e importar carreiras (autosave a cada ação).
- Temporada de 1º de janeiro a 31 de dezembro, 38 rodadas, todos os 380 jogos simulados.
- Janelas: 04/jan–02/mar e 19/jul–10/set. **Sai** soma o valor ao orçamento na hora e o jogador só deixa o elenco quando a janela fecha. **Chega** marca as contratações da janela. **Empresta** tira o jogador da escalação até o fim da temporada (ou até clicar em **Volta**).
- Mercado com filtros de nome, posição, idade, valor e clube; colunas ordenáveis (clique inverte), gols, assistências e %FD (finalizações defendidas, goleiros). Preço fixo, sem negociação.
- Escalação com as 8 formações, compatibilidade de posição (natural, secundária, adaptado, improvisado), titular e reserva escolhidos por posição (botões Titular/Reserva), escalação automática e 7 estilos táticos com compatibilidade por formação.
- Avanço de tempo dia a dia (0,65 s por dia, com botão para parar). Início: avança até o próximo jogo e vira **Simular partida** no dia. Calendário: avança até a data escolhida; os jogos do seu time no caminho são simulados direto e aparecem em "Resultados do período".
- Partida: 22 jogadores em campo acompanhando a bola, seu time sempre atacando para a direita; 2 minutos por tempo em 1x, velocidades 2x e 4x, pausa e **Simular até o final**. Os dois modos reproduzem a mesma lista de eventos.
- Clube: força, posição, pontos, sala de troféus (5 categorias, incluindo Mundiais), estatísticas ordenáveis, 3 objetivos esportivos por temporada e histórico de temporadas.
- Fase dos jogadores (ótima, regular ou má) calculada pelas notas das últimas partidas.
- Virada de temporada: campeão recebe o título, jogadores envelhecem e evoluem de forma simples, quem tem 36 anos se aposenta, emprestados voltam, a nova tabela é gerada e o orçamento é renovado.

## Copa do Brasil

Formato de referência de 2026: os 20 da Série A estreiam na 5ª fase contra os 12 sobreviventes das fases iniciais; ida e volta até a semifinal; final única.
- As fases 1 a 4 (Séries B, C e D, jogo único) não são jogadas partida a partida: em abril, 12 dos 32 clubes das Séries B/C/D cadastrados
  (`LOWER` em `js/core/continental.js`, elencos gerados) avançam, pesando a força. Eles aparecem na aba "Fases iniciais".
- 5ª fase com dois potes (16 mais fortes decidem em casa); depois, sorteio livre a cada fase (pode dar clássico).
- Empate no agregado vai direto aos pênaltis; a final tem prorrogação e pênaltis, num sábado de pausa do Brasileirão (início de dezembro).
- Jogos nas quartas-feiras livres das copas continentais: nenhum clube joga duas vezes no mesmo dia.
- Campeão: vaga direta na fase de grupos da Libertadores; vice: pré-Libertadores. Se algum finalista já estava no G5, a vaga desce na tabela (G6, G7).
- Premiação por fase, telas de cada confronto, título na sala de troféus (com os títulos reais até 2025) e em "Suas conquistas".
- Carreiras de versões anteriores ganham a Copa do Brasil a partir da temporada seguinte.

## Título do Brasileirão

- O título é decidido assim que fica matematicamente garantido (ou na última rodada). Na hora aparece a tela de troféu
  "É CAMPEÃO BRASILEIRO!" e, se foi no seu jogo, o fim da partida mostra o aviso de campeão.
- Troféu, premiação (+€ 3 mi) e confiança (+15) entram no mesmo dia; a tela Classificação mostra o card de CAMPEÃO acima da tabela.
- Quem não foi campeão recebe, no fim da última rodada, o balanço: posição final e a vaga continental do ano seguinte.

## Libertadores e Sul-Americana

**Vagas** (tabela do ano anterior; na 1ª temporada, a classificação real de 2026):
- Brasil: G4 + campeão da Copa do Brasil direto na fase de grupos; 5º + vice da Copa do Brasil na pré (2ª fase); os 6 seguintes na Sul-Americana.
  Na primeira temporada (sem Copa do Brasil 2026 no jogo) fica G5 direto e 6º–7º na pré. Campeões da Libertadores e da Sul-Americana
  entram direto e, se já estavam na zona, abrem vaga extra (G8, G9).
- Exterior: Argentina 5 + 1 na pré + 6 na Sul-Americana; os outros 8 países 2 + 2 + 2. Quem vai de cada país sai de um
  "campeonato local" simulado pela força dos clubes (como o "resto do mundo" dos jogos).

**Formato** (referência 2026, pré simplificada):
- Pré-Libertadores: 1ª fase (6 clubes), 2ª (16), 3ª (8). Ida e volta, empate no agregado vai direto aos pênaltis. Os 4 que passam vão aos grupos; os 4 que caem na 3ª fase vão para a Sul-Americana.
- Fase de grupos: 8 grupos de 4 (potes por força e títulos, sem dois clubes do mesmo país no grupo, exceto quem veio da pré).
- Libertadores: 1º e 2º às oitavas; o 3º vai aos playoffs da Sul-Americana.
- Sul-Americana: 1º direto às oitavas; o 2º joga os playoffs contra os 3º da Libertadores.
- Oitavas, quartas e semifinal em ida e volta (chaveamento fixo depois das oitavas; a volta é na casa de quem fez melhor campanha).
- Final única em campo neutro, num sábado sem rodada do Brasileirão, com prorrogação e pênaltis.

**Calendário:** jogos das copas às quartas-feiras (fevereiro a outubro); finais da Sul-Americana e da Libertadores no fim de novembro e da
Copa do Brasil no início de dezembro. O Brasileirão pausa nos sábados das três finais e termina em meados de dezembro.

**Na carreira:**
- Telas especiais: aviso da temporada continental, sorteio do grupo (com os escudos), cada fase de mata-mata com o adversário, eliminação, vice e título (tela de troféu).
- Objetivo continental da diretoria (substitui o "Ataque positivo" em ano de copa), definido pela força do clube entre os participantes. Cumprir dá +6 de confiança, falhar tira 8, título dá +15.
- Premiação por fase (escalada ao orçamento do jogo) entra direto no orçamento; vitórias na fase de grupos também pagam.
- Títulos vão para a sala de troféus (Libertadores e Sul-Americana) e para "Suas conquistas".
- A Imprensa noticia sorteios, classificados, brasileiros que avançam ou caem e os campeões.

**Tela Classificação:** no Início, "Ver classificação completa". Setas ‹ › trocam entre Brasileirão, Libertadores e
Sul-Americana; abas por fase (Eliminatórias, Fase de grupos, Playoffs, Oitavas, Quartas, Semifinais, Final), com agregado,
pênaltis, ✕ nos eliminados, ★ no seu clube e tela de CAMPEÃO na final.

**Equilíbrio** (`node tests/cup_balance.js a,b,c,d,e,f 6`: 6 sementes × 6 temporadas): Libertadores ~53% Brasil,
~39% Argentina, ~8% outros; Sul-Americana ~36% Brasil, ~39% Argentina. Ajuste em `adj`/`boost` por país e
`FOREIGN_BOOST` (`js/core/continental.js`). Os clubes estrangeiros gerados acompanham a inflação da Série A.

## Grandes ligas e brasileiros no exterior

- Base: planejadordeelencos.com.br (dados de 24/11/2026; o site usa SportsBase, Transfermarkt e 365Scores). O arquivo exportado fica
  em `tools/planejador/elencos-area-tecnica.json`; gere o pacote com
  `python3 tools/build_world_data.py tools/planejador/elencos-area-tecnica.json js/core/realdata_world.js`.
- Elencos completos de **Premier League, La Liga, Serie A, Bundesliga, Ligue 1 e Liga Portugal** (114 clubes) e de Al-Hilal, Al-Nassr,
  Al-Ahli, Al-Ittihad, Monterrey, Tigres, América, Cruz Azul, Pachuca, Inter Miami, LAFC, Seattle, Ajax e PSV.
- **Brasileiros em outras ligas** (Rússia, Turquia, Ucrânia, Grécia, Catar, Arábia, MLS, México, Bélgica e outros): o clube aparece
  no mercado só com os brasileiros (ex.: Luiz Henrique no Zenit). Esses clubes não jogam competições.
- Overall: mesma fórmula (valor + idade), com um desconto por liga para o melhor clube ficar no alvo — Real Madrid, Arsenal, City e PSG
  em ~84, Bayern 83, Inter 82, Benfica/Porto 79; no Brasil os melhores ficam em ~80.
- O site não informa quem já jogou pela seleção; por isso entram todos os brasileiros dessas ligas e, nos clubes de fora delas,
  os que valem € 1,5 mi ou mais.

## Economia

- Premiações das competições pela metade (título brasileiro: € 3 mi). Patrocinador surpresa, bônus por sequência e verba
  condicionada valem bem menos e aparecem menos.
- Virada do ano: **metade da sobra** da temporada passa para a seguinte + verba da diretoria (60% do orçamento anual,
  **mínimo de € 12,5 mi**) + bônus por título conquistado no ano: Mundial € 4 mi; Libertadores e Brasileirão € 3 mi;
  Intercontinental € 2,5 mi; Copa do Brasil e Sul-Americana € 2 mi; Supercopa e estadual € 1 mi. A notícia
  "Começa a temporada" mostra a conta. A carreira também começa com pelo menos € 12,5 mi.
- Saves no navegador são compactados (LZ): ~180 mil caracteres por carreira, mesmo com ~6.600 jogadores reais.
  O salvamento roda em segundo plano logo depois da ação (e ao fechar a aba), então Fica/Sai/Empresta respondem na hora.

## Estaduais

- Carioca, Paulistão, Mineiro, Gauchão, Paranaense, Baiano, Catarinense e Parazão, com 8 clubes cada (os da Série A + clubes
  reais do interior/capital das outras divisões). Turno único às quartas (jan–fev), semifinal em jogo único na casa do melhor
  (1º x 4º, 2º x 3º) e final em ida e volta em março. Empate no mata-mata vai direto aos pênaltis.
- Título: +€ 1 mi e confiança +6; um dos dois favoritos do estado que cai antes da semifinal perde confiança.
- Classificação → setas até o estadual; os chips trocam de estado. Os campeões dos 8 estados saem numa notícia só.
- Os elencos dos clubes do interior são gerados no início do ano e saem do save quando o estadual acaba.

## Supercopa do Brasil

- Campeão brasileiro x campeão da Copa do Brasil do ano anterior (se for o mesmo clube, entra o vice do Brasileirão), jogo único
  no Mané Garrincha no domingo antes da 1ª rodada. Empate vai aos pênaltis.
- Em 2027, a vaga da Copa do Brasil 2026 é sorteada entre Grêmio e Palmeiras (a final real é em 6/12/2026, depois dos dados do jogo).

## Copa Intercontinental e Mundial de Clubes

- **Clubes de outros continentes:** os 20 da Premier League 2026/27 com elenco real; Real Madrid, Barcelona, Bayern, PSG, Inter e
  outros gigantes europeus, além de clubes da Ásia, África, Concacaf e Oceania, com elenco gerado só quando entram em campo.
- **Campeões continentais:** todo 1º de junho o jogo define os campeões da Champions League e das Champions da Ásia, África,
  Concacaf e Oceania (sorteio ponderado pela força). 2025 e 2026 usam os campeões reais (PSG nas duas Champions); a Libertadores 2026
  (Estudiantes x Palmeiras) é sorteada.
- **Intercontinental (todo dezembro, no Catar):** 1ª fase (África x Oceania), Copa África-Ásia-Pacífico, Dérbi das Américas
  (campeão da Libertadores x Concacaf), Copa Challenger e final contra o campeão europeu. Jogos únicos com prorrogação e pênaltis.
- **Mundial de 32 (2029, 2033...):** campeões continentais dos 4 anos anteriores + ranking (12 Europa, 6 América do Sul, 4 Ásia, 4 África,
  5 Concacaf, 1 Oceania), no máximo 2 por país. 8 grupos de 4, oitavas em diante em jogo único, de junho a julho. O Brasileirão para
  durante o torneio (nesse ano só há uma pausa regular). Os estádios usam a edição de 2025 como referência.
- Equilíbrio (`node tests/int_balance.js a,b,c,d,e,f 3`): a Europa leva perto de 3 em cada 4 Intercontinentais, parecido com a vida real.

## Calendário

- Estaduais às quartas de janeiro a março; a pré-Libertadores passou para as terças. Supercopa no domingo antes da estreia do Brasileirão.
- Brasileirão aos sábados, com uma pausa a cada 7 semanas até outubro; termina por volta de 10 de dezembro, antes da Intercontinental.

## Coletivas

- Antes de clássicos, semifinais, finais, jogos do Mundial/Intercontinental e do jogo que pode valer o título, um veículo
  (CazéTV, TNT Sports BR ou BTB Sports) faz uma pergunta e a carreira para até você responder.
- 3 respostas: **Confiança total** (moral do time sobe; perdeu, a diretoria cobra), **Pé no chão** (efeito pequeno; diretoria aprova)
  e **Polêmica** (pode inflamar ou rachar o vestiário; a diretoria não gosta, mas vitória depois dela vale bônus).
- A resposta vira manchete com a frase do técnico e muda o rendimento do time naquele jogo.

## Entrevista pós-jogo

- Depois de jogos decisivos ou de placar fora da curva um repórter pega o técnico na saída do campo:
  final perdida, título, eliminação no mata-mata, ida perdida no mata-mata (agregado negativo),
  goleada por 3+ gols em clássico, derrota por 2+ em clássico, vitória por 4+ e derrota por 3+.
- 3 respostas. Jogo ruim: **Assumir a responsabilidade** (diretoria aprova), **Prometer reação** (moral sobe; se perder
  de novo, a diretoria cobra) e **Cobrar elenco e arbitragem** (pode chacoalhar ou rachar o vestiário).
  Jogo bom: **Exaltar o grupo**, **Pé no chão** e **Provocar**.
- O efeito vale para o PRÓXIMO jogo (moral no overall efetivo) e mexe na confiança da diretoria. Jogos decisivos sempre
  geram entrevista; goleadas respeitam um intervalo de 6 dias. Ela substitui a coluna de jornal sobre aquele jogo.
- Fim de campeonato também rende entrevista: título, vice e rebaixamento no Brasileirão e queda na fase de grupos
  (Libertadores, Sul-Americana, Mundial) ou na 1ª fase do estadual.
- Na fase de classificação dos estaduais (clássico quase toda semana) não há coletiva nem entrevista por goleada;
  só semifinal, final e eliminação.

## Técnico

- Aba **Técnico**: nome (editável), reputação de 0 a 100 (Em baixa, Promessa, Respeitado, Consagrado, Lenda),
  títulos e retrospecto da carreira (jogos, V-E-D, aproveitamento).
- **Trajetória**: cada passagem por clube com anos, jogos, aproveitamento, posição em cada Brasileirão, títulos e
  como terminou (atual, saiu por proposta ou demitido). Saves antigos reconstroem a trajetória pelo histórico.
- **Propostas**: todo dia 1º clubes da Série A podem sondar você (cerca de 3 a 4 por ano). A reputação define até que
  tamanho de clube procura você. A proposta vale até o fim do mês; aceitar troca de clube na hora (com confirmação).
  Depois de trocar, ninguém sonda por 4 meses, e o clube que demitiu você não volta a procurar.

## Pênaltis no avanço pelo calendário

- Quando um jogo seu simulado pelo calendário vai para os pênaltis, o avanço pausa e abre a disputa cobrança a cobrança
  (placar, bolinhas de cada time, quem bateu, quem perdeu). **Pular para o resultado** mostra tudo de uma vez;
  **Continuar** segue o avanço. Enter/Esc também pulam/continuam.
- Regras de desempate: em ida e volta (inclusive finais de estadual) a ida nunca tem pênaltis; a volta vai direto aos
  pênaltis se o agregado empatar. Jogo único (finais continentais e da Copa do Brasil, Supercopa, Mundial) tem prorrogação
  e depois pênaltis; semifinal de estadual vai direto aos pênaltis. O resultado dos pênaltis vale para todas as copas
  (antes Copa do Brasil, estaduais, Supercopa e Mundial ignoravam a disputa e davam a vaga a quem jogava a volta em casa).

## Mercado entre clubes e rivais

- **Rivais de clássico não vendem titulares:** técnico do Botafogo não tira o Rossi do Flamengo, mas pode contratar o reserva (Andrew).
  No mercado, o titular rival aparece com 🔒 Rival. A regra vale também para a IA.
- **A IA negocia:** durante as janelas, clubes da Série A e estrangeiros com elenco real compram onde estão mais fracos; o vendedor
  recebe um jogador em troca ou repõe a posição. Negócios grandes, saídas para o exterior e movimentos dos seus rivais viram notícia;
  no fechamento da janela sai um resumo.

## Mercado internacional

- O mercado mostra a Série A **e** os clubes do exterior que têm elenco: os 16 com elenco real e os gerados que estão nas
  copas da temporada. Clubes das Séries B, C e D seguem fora.
- Filtros novos: **liga** (Brasileirão, exterior ou um país), **clube** (agrupado por liga/país) e **nacionalidade**
  (brasileiros, estrangeiros ou um país específico). A bandeira do país aparece ao lado do clube.
- Ao vender, o clube estrangeiro repõe a posição com um atleta gerado do próprio país. A notícia cita o país de origem.
- Preço = valor de mercado (já na escala do jogo). Desfazer a compra dentro da janela funciona igual.

## Técnico e imprensa

- Na nova carreira, o campo **NOME DO TÉCNICO** é obrigatório e vira o nome do save. O nome aparece no topo da tela e pode
  ser trocado em **Clube** (saves antigos começam sem nome e pedem um lá).
- Toda notícia tem um veículo: **CazéTV** (resenha, "Poxa, o Bassoto está fazendo um ótimo trabalho no Botafogo!"),
  **TNT Sports BR** (análise e números) ou **BTB Sports** (manchete provocativa). Comunicados da diretoria saem como **Nota oficial**.
- **Colunas** sobre o técnico: 3, 5 e 8 vitórias seguidas; 6, 10 e 15 jogos sem perder; 3 e 5 derrotas seguidas; 5 e 8 jogos
  sem vencer; clássico ganho ou perdido; goleada aplicada ou sofrida; assumir a liderança. Marcos de sequência sempre saem;
  as outras respeitam um intervalo de 6 dias.
- Notícia de cada jogo termina com uma frase do técnico (“…”, disse Bassoto), e os títulos trazem a comemoração.
- Tudo é determinístico: a mesma carreira gera as mesmas manchetes.

## Condição física

- Cada jogo gasta fôlego (24 pontos para linha, 8 para goleiro, um pouco mais para quem tem 31+); todo dia o elenco recupera
  (mais rápido quando está muito cansado). Com um jogo por semana, o time chega inteiro; com quarta e sábado, os titulares caem para ~70–80%.
- **O overall não muda.** O efeito é no jogo: abaixo de 85% de média, o time finaliza menos e cede mais chances no 2º tempo.
- A condição aparece na Escalação (barra sob cada titular, média do time e aviso de titulares abaixo de 70%), no Elenco, no Clube e no card do próximo jogo.
- "Escalar automaticamente" poupa quem está cansado; o computador também faz rodízio.

## Objetivo da temporada

A diretoria define a meta pela posição da temporada anterior, pedindo um degrau acima:
1º–3º → disputar o título · 4º–7º → Libertadores (G6) · 8º–14º → Sul-Americana (top 12) · 15º–17º → meio de tabela · 18º–20º → evitar o Z4.
Na primeira temporada, a base é a classificação real do Brasileirão 2026 (36ª rodada, 27/11/2026). Ajuste em `goalFromPosition` e `PREV_SEASON` (`js/core/data.js`).

## Balanceamento

`node tests/balance.js 20 drift` mede: (1) quantos títulos um Botafogo com todo o elenco 82+ ganha em 20 temporadas; (2) a média dos titulares da liga ano a ano (inflação).
Referência atual: 13 títulos em 20 e top 3 em 19 de 20; a média da liga sobe ~0,3 por ano (antes subia ~0,8).

## Diretoria e eventos inesperados

- **Confiança da diretoria** (0–100) na barra do canto superior direito. Vitórias, metas e pedidos cumpridos sobem; derrotas (clássicos pesam mais), metas e pedidos não cumpridos descem.
- Abaixo de 25 vem o **ultimato** (pontos nos próximos 3 jogos). Se falhar, você é **demitido** e escolhe entre 3 propostas de clubes menores; a temporada continua.
- Eventos importantes abrem uma tela especial que **interrompe o avanço de dias**. Os pequenos vão só para A Imprensa.
- **Pré-temporada (2 de janeiro):** a diretoria analisa a temporada passada (ataque e defesa entre os 6 piores do campeonato) ou, no primeiro ano, o setor mais fraco do time, e pede um reforço com overall mínimo até o fim da 1ª janela.
- Eventos atuais: cobrança por resultados, ultimato, mudança de escalação, mudança tática, defesa vulnerável (estilo defensivo), falta de criatividade (estilo ofensivo), jogador decepcionando, jovem promessa, corte de verba, patrocinador, verba condicionada, bônus por sequência, venda obrigatória, oferta irrecusável (aceitar/recusar), jogador intocável, rival se reforça, destaque do mês, aviso de clássico e balanço da temporada.
- Pedidos que envolvem tática e escalação são conferidos **nos jogos disputados**, não só na tela (não dá para trocar e voltar antes do jogo).
- Regras de frequência: no máximo 2 pedidos ativos, intervalo mínimo de 14 dias entre telas grandes (exceto urgentes) e intervalo por tipo de evento.
- Pedidos ativos aparecem no painel de objetivos (Início e Clube).

## Empréstimos

- No elenco, o botão alterna **Fica → Sai → Empresta**. Empresta só vale quando a janela fecha: o jogador vai para um clube aleatório e ganha o rótulo **Emprestado · clube**.
- Emprestado, o botão alterna **Emprestado → Voltar → Sai** a qualquer momento (janela aberta ou fechada); a escolha vale no próximo fechamento de janela (Sai = vendido pelo valor de mercado).
- Jovens emprestados (até 25 anos) evoluem mais rápido.

## Dados

- **Clubes:** os 20 da Série A 2026 (Chapecoense, Coritiba, Mirassol e Remo no lugar de Fortaleza, Ceará, Juventude e Sport).
- **Jogadores reais:** 617 atletas com nome, posição, posições secundárias, idade e valor de mercado em euro, tirados do FotMob em 26/11/2026. Os elencos brutos ficam em `tools/elencos/*.txt`.
- **Overall:** estimado a partir do valor de mercado e da idade (jovens têm valor inflado; veteranos, deflacionado; goleiros recebem ajuste). Não há tabela pública do FCM26 para usar diretamente.
- **Nacionalidade:** conferida manualmente para estrangeiros conhecidos; o restante aparece como Brasil.
- **Para atualizar:** edite `tools/elencos/<clube>.txt` (formato `Nome | posições | idade | valor`) e rode `python3 tools/build_realdata.py tools/elencos js/core/realdata.js`. Para trocar o overall de alguém na mão, edite o 7º campo do jogador em `js/core/realdata.js`.
- Escudos e fotos continuam provisórios (sigla e iniciais). Só o Botafogo tem a sala de troféus preenchida.
- Carreiras criadas antes desta versão continuam com os jogadores fictícios; crie uma nova para usar os reais.
- **Premier League (20):** elencos do FotMob (27/11/2026). Como os valores da Premier são inflados, o overall estimado usa o valor
  dividido por 3 (teto 90): Arsenal e City ficam em ~82, Hull e Coventry em ~75.
- **Estrangeiros com elenco real (20 sul-americanos):** River, Boca, Racing, Estudiantes, Vélez, Talleres, Lanús, Independiente,
  Rosario Central, San Lorenzo e Argentinos (ARG), Universitario (PER),
  Peñarol e Nacional (URU), Colo-Colo (CHI), Atlético Nacional (COL), Cerro Porteño e Olimpia (PAR), LDU e Independiente del Valle (ECU)
  (FotMob; Peñarol e Nacional pelo FootballTransfers, consultados em 27/11/2026). Fontes brutas em
  `tools/elencos_cont/*.txt` (formato `Nome | posições | idade | valor | país`); gere com
  `python3 tools/build_realdata_cont.py tools/elencos_cont js/core/realdata_cont.js`. Os outros 65 clubes têm elenco gerado com nomes do país.
  Os 8 clubes novos mantêm o nível calibrado nas copas: o overall estimado é deslocado até a média dos 16 melhores bater com a força do clube.
- **Saves:** o formato salvo é compacto (≈0,5 MB por carreira). Saves antigos são migrados: ganham os clubes estrangeiros e a
  condição física; se já passou de janeiro, as copas começam na temporada seguinte. Na v5, os 8 clubes que ganharam elenco real
  trocam o elenco gerado pelo real, as notícias antigas recebem um veículo e o técnico fica sem nome até você definir em Clube.
  Na v6 entram os clubes dos estaduais e de outros continentes; estaduais, Supercopa, Intercontinental e Mundial começam na temporada seguinte.

## Evolução de overall

Todo dia 1º (fevereiro a dezembro) cada jogador pode subir ou cair 1 ponto, conforme a tendência anual:
até 22 anos cresce bastante; de 23 a 29 ainda tende a crescer; a partir dos 30 a queda fica mais provável
(zagueiros e volantes a partir dos 31, goleiros só a partir dos 33). Boa fase acelera a evolução e má fase acelera a queda.
A variação da temporada aparece ao lado do overall (ex.: 80⁺²) no Elenco, no Clube e no Mercado.

O valor de mercado acompanha a evolução: cada ponto de overall multiplica o valor e, quando o jogador sobe, parte da
distância até o valor "justo" pela fórmula (overall + idade + posição) é recuperada. Um jovem de 70 que custou
€ 100 mil e chega a 74 emprestado passa a valer alguns milhões. Valores abaixo de € 1 mi arredondam de 10 em 10 mil
(antes o arredondamento de 100 em 100 mil travava a valorização dos baratos). Saves antigos são corrigidos ao abrir (v8).

## Visual (v13)

- **Uniformes**: cada clube tem um padrão de camisa (lisa, listras verticais, horizontais, faixa, diagonal,
  tricolor). A Escalação mostra camisas com o padrão do time e a numeração clássica pela função; o goleiro usa verde.
- **Partida ao vivo**: gramado listrado, jogadores com o padrão da camisa, gráfico de **pressão** por faixa de 5 minutos
  (quem estava por cima, gols marcados) e animação de **GOL** com o escudo de quem marcou; o relógio para um instante.
- **Gráfico**: evolução do overall mês a mês na **ficha do jogador** (clique no jogador no Elenco ou na tabela do Clube).
  (A posição por rodada e o caixa mensal continuam sendo registrados no save, sem gráfico na tela.)
- **Comemoração**: troféu dourado animado e confete nas telas de título; números dos painéis sobem animados ao abrir
  uma tela (respeita "reduzir movimento" do sistema).
- Escudos e fotos dos jogadores continuam no visual original (círculo com sigla e quadrado com iniciais).
- Sala de troféus: "Conquistas" mostra só os títulos do técnico no clube atual; a carreira completa fica na aba Técnico.
- Bônus de título na virada do ano conta só os títulos ganhos pelo clube atual.
- **Bandeiras desenhadas** (flags.js): o Windows não mostra emoji de bandeira (aparecia "BR", "AR"), então toda bandeira
  da página vira um desenho SVG simplificado (118 países). Nas listas de seleção do mercado, onde não cabe desenho, o
  emoji é retirado.
- Clube: "Conquistas" e "Histórico de temporadas" mostram 3 linhas e rolam o restante.

## Conquistas

- 53 conquistas em 6 grupos: Títulos, Partidas, Mercado, Carreira, Momentos inesquecíveis e 3 **secretas**
  (Tempo de Botafogo, Coringão, Mengo), que aparecem como "Conquista secreta" até serem desbloqueadas.
- Raridade dá XP: Bronze 50, Prata 100, Ouro 250, Platina 500, Secreta 750. A cada 500 XP sobe um nível.
- **Notificação estilo Steam** no canto inferior direito, no visual dos cards do site (fundo do painel, faixa e
  detalhes em verde-limão): ícone da conquista num azulejo, "CONQUISTA DESBLOQUEADA", nome, requisito, raridade e XP. Entra deslizando, some sozinha em 6 s (ou com um clique) e várias ficam em fila
  (até 3 na tela). Não aparece durante o replay da partida nem na disputa de pênaltis, para não estragar o resultado.
- **Som** opcional de desbloqueio (liga/desliga na seção; a escolha fica guardada no navegador).
- **Seção Conquistas** na aba Técnico: total desbloqueado, XP, nível e filtros Todas / Desbloqueadas / Bloqueadas /
  Secretas, com data e clube de cada desbloqueio. Tudo fica gravado no save.
- Saves antigos: o que já tinha acontecido (títulos, temporadas, vitórias…) é desbloqueado em silêncio ao abrir.
- Interpretações: "Eu avisei" = receber uma cobrança da diretoria e perder o jogo seguinte; "Temporada perfeita" =
  ganhar todas as competições disputadas no ano (mínimo duas); "De tirar o fôlego" = vencer com o gol da vitória
  depois dos 90'; "Negócio de mestre" usa o valor pago na contratação.
- Ajuste no motor: o goleiro não chutava mais a gol por acaso (peso 0 virava 0,1); agora ele só pode marcar subindo
  para o último escanteio quando o time perde por um gol nos acréscimos (raro).

## Avisos e ordem das telas (v16)

- **Janela de transferências**: aviso no canto da tela (mesmo formato das conquistas) 7 dias antes de abrir, no dia em
  que abre e 3 dias antes de fechar, com botão "Ver mercado". A semana antes também vira notícia.
- **Resultado antes da entrevista**: quando há várias telas ao mesmo tempo, aparecem primeiro os resultados e avisos
  (título, eliminação…), depois a entrevista pós-jogo e por último a coletiva do próximo jogo.

## Tutorial (v17)

- Na **primeira carreira** criada no navegador, o **auxiliar técnico** apresenta o jogo num tour único de 15 passos:
  Início (diretoria, próximo jogo, objetivos, imprensa) → Elenco (ficha, Fica/Sai/Empresta, mercado) → Escalação
  (campo, esquema e tática) → Calendário → Clube → Técnico (carreira e conquistas) → volta ao "Avançar".
- A tela escurece e destaca um elemento por vez, com o balão da fala e o passo atual ("3/15").
- **Próximo**: clique avança; **segure ~1 s** para pular o tutorial (uma barra enche dentro do botão; soltar antes
  cancela). "← Voltar" volta um passo. Teclado: Enter/→ avança, ← volta, segurar Esc pula.
- Visto ou pulado, não aparece de novo (fica guardado no navegador).
- Botão **?** no topo: refaz só o trecho de uma tela (Início, Elenco, Escalação, Calendário, Clube, Técnico) ou o
  tutorial completo; ao terminar, volta para a tela onde você estava.

