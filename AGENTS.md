# AGENTS.md — Guia de Desenvolvimento do Yu-Gi-Oh! TCG Pocket

Este arquivo documenta a arquitetura, regras de negócio, identidade visual e convenções do projeto **`ygo-tcg`** para que qualquer agente ou desenvolvedor continue evoluindo o jogo com consistência e sem regressões.

---

## 1. Visão Geral & Stack
- **Site ao vivo (GitHub Pages):** `https://luydirb.github.io/ygo-tcg/` (publica direto da pasta `www/` / branch `main`).
- **Stack:** 100% estático — **HTML + CSS + Vanilla JavaScript** (sem bundler, sem Node.js, sem etapa de build).
- **Backend / Realtime:** Supabase (`www/js/supabase-client.js`) para autenticação, sincronização automática de save na nuvem, PvP online e Troca por Código em tempo real.
- **Idioma da UI e comunicação:** Português do Brasil (`pt-BR`).

---

## 2. Estrutura de Arquivos Principais (`www/`)
- `www/index.html` — Estrutura completa das telas, HUD, cidade SVG, 4 interiores, modais, tela inicial (`#title-splash-overlay`) e overlay do tutorial (`#yugi-tutorial-overlay`).
- `www/css/base.css` — Design System unificado (**Master Duel / Style C**), layout mobile-first (`#app-shell`), tela inicial, cidade viva e tutorial.
- `www/js/data.js` — Constantes, sets (`FM1`–`FM6`), definições dos 17 troféus (`TROPHY_DEFINITIONS`), torneio (`TOURNAMENT_DIFFICULTIES`, 11 personagens), quiz e baralhos temáticos.
- `www/js/state.js` — Estado global (`state`), save/load (`SAVE_KEY = 'ygo_tcg_fm_save_v25'`), normalização retrocompatível, sistema de nível/XP e curva de bônus de nível (`getDuelistLevelBonuses`, teto no Nv. 50).
- `www/js/views.js` — Renderização das telas (Perfil, Coleção, Troféus com medalhões da Relíquia do Milênio, Loja/Fusão, Arena/Torneio/Ranqueada, interiores da cidade `openModernBuilding`).
- `www/js/duel.js` — Motor completo de duelo (regras oficiais compactas de 3 zonas, 8.000 LP, tributo compacto ★5+ = 1 tributo, timer de 30s, gerador de decks temáticos do torneio).
- `www/js/card-effects.js` & `www/js/monster-effects.js` — Efeitos individuais de magias, armadilhas e monstros.
- `www/js/pack-opening.js` — Abertura de boosters (manter animação original de rasgar pacote) + aplicação do bônus de drop raro por nível.
- `www/js/pvp.js` — PvP online (Ranqueada e Duelo Privado por código).
- `www/js/trade.js` — Troca de cartas online em tempo real por código (1 a 5 cartas).
- `www/js/supabase-client.js` — Login/Cadastro, auto-sync com debounce de 1.5s + flush em `visibilitychange` / `pagehide`.
- `www/js/tutorial.js` — Tutorial interativo do **Yugi Muto** (6 capítulos: `map`, `shop`, `club`, `stadium`, `museum`, `duel`).
- `www/js/main.js` — Listeners globais, navegação entre telas, Quiz do Faraó, tela inicial com partículas sutis e `replayYugiTutorialFromCity()`.
- `www/assets/cards-db.json` — Banco de 723 cartas (preservar sets `FM1`–`FM6` intactos).

---

## 3. Regras de Ouro (OBRIGATÓRIO SEGUIR)

### A. Cache-Busting
- **SEMPRE** incremente o parâmetro `?v=NNN` em `www/index.html` ao modificar qualquer arquivo CSS ou JS (ex.: `base.css?v=136`, `tutorial.js?v=137`), senão navegadores mobile e GitHub Pages servem cache antigo.

### B. Compatibilidade de Save
- **NUNCA** altere `SAVE_KEY = 'ygo_tcg_fm_save_v25'` nem quebre campos antigos em `state.js`.
- Todo novo campo no `state` deve ter valor padrão em `createDefaultState()` e fallback seguro em `normalizeState()`.
- Chaves de telemetria (`telemetry.js`) não devem ser apagadas em reset/logout.

### C. Nomenclatura de Recursos
- A moeda secundária (chave interna `state.fusionDust`) chama-se na interface **"Fragmentos do Milênio"** (ou **"Fragmentos"** / **"Frag."** em espaços curtos). **NÃO** voltar a chamar de "Pó de Fusão" ou "Pó".
- É usada tanto no **Laboratório de Fusão** quanto na **Troca de Cartas**, e ganha na **Ranqueada/PvP** e no **Quiz do Faraó**.

### D. Identidade Visual (Master Duel · Style C)
- Paleta: azul-marinho real profundo + molduras chanfradas (`clip-path`) azul metálico e dourado (`Cinzel` + `Exo 2`).
- **Não** usar caixas/botões verdes legados, nem `text-shadow` borrado em botões dourados.
- Textos longos de regras ou tabelas de custo devem ir dentro de botões **`?`** (`.screen-help-btn`) no canto superior direito dos painéis, mantendo as telas limpas.

### E. Organização dos 4 Prédios da Cidade
1. **Loja de Cartas (`#mscene-shop`):** `Boosters`, `Compra & Venda`, `Laboratório de Fusão` (5 slots visuais ➔ ?) e `Coleção` (no computador).
2. **Café dos Duelistas (`#mscene-club`):** `Duelos do Café` (Treino + Duelo Privado), `Quiz do Faraó` e `Troca & Decks` (Troca por código + Meus Decks + Coleção).
3. **Arena (`#mscene-stadium`):** `Torneio` (11 personagens clássicos do Forbidden Memories, 3 dificuldades, 8.000 LP, decks temáticos sem Ritual/Fusão, cutscene pré-duelo limpa), `Arena PvP / Ranqueada` e `Meus Decks`.
4. **Museu do Milênio (`#mscene-museum`):** `Perfil & Relíquias` (3 cartas favoritas, 3 troféus exibidos, bônus de nível), `Coleção` e `Troféus` (17 troféus em 4 níveis Bronze→Platina com medalhão da Relíquia do Milênio e ícones em `assets/icons/types-nobg/`).

### F. Regras do Duelo & Bônus de Nível
- **Duelo:** 8.000 LP, Deck fixo de **30 cartas**, 3 zonas de monstro + 3 zonas de M/A + 1 Terreno compartilhado, mão máx. 6 cartas, 1 Invocação Normal/turno (**★1–4 = 0 tributos · ★5–6 = 1 tributo · ★7+ = 2 tributos**), **+1 Invocação Auxiliar extra por turno** para Monstros Normais (sem efeito) com **`< 1.000 ATK` (`DEF < 1.400`)**, Turno 1 sem ataque, timer de 30s (pausado durante animações, pickers e tutorial do Yugi).
- **Boosters & Raridades por Estrelas:** Coleções `FM1`–`FM4` ativas (480 cartas; `FM5`–`FM6` preservadas no banco): Booster 1 sorteia `FM1 + FM3` e Booster 2 sorteia `FM2 + FM4`. Raridades alinhadas às estrelas (`Comum` = ★1–3 e ★4 básicos até 1.450 ATK; `Rara` = ★5 e ★4 1.500–1.750/efeito; `Super Rara` = ★6 e ★4 1.800+; `Ultra Rara` = ★7–8 e ícones como Caveira/Exodia; `Secreta Rara` = ★9+ e lendas supremas).
- **Ranqueada (8 Elos, Tetos de DP p/ 30 cartas):** `Bronze (2.400)` → `Prata (3.000)` → `Ouro (3.700)` → `Diamante (4.500)` → `Esmeralda (5.300)` → `Campeão (6.100, libera Torneio)` → `Lenda (7.000)` → `Mestre dos Duelistas (Sem limite)`.
- **Bônus de Nível:** começa no Nv. 2 (`+0,02%` raro/especial, `+2%` moedas/fragmentos, `+2%` XP) e tem teto no **Nv. 50** (`+5,00%` raro/especial, `+100%` moedas/fragmentos, `+50%` XP).

### G. O Que Preservar Intacto
- Mapa vivo da cidade (camada de água sob o recorte do terreno + rotas customizadas de carros/pedestres abaixo dos prédios + torcida na arena).
- Animação original de rasgar booster em `pack-opening.js`.
- Pastas `www/assets/icons/types/` (originais junto com `types-nobg/`), `www/assets/bg/backups/` e `www/assets/bg/past/`.
- Tela inicial minimalista dark (`title-art-dark.jpg` + fundo `#373B3E` + partículas douradas sutis, sem borrões de gradiente).

### H. Git & Push Manual
- **NUNCA** executar `git push` automaticamente — o usuário sempre faz o push manualmente.

---

## 4. Próximas Melhorias Sugeridas (Backlog)
- **Matchmaking PvP Real na Ranqueada com Fallback de Bot:** criar sistema de fila online (Supabase Realtime/Postgres) na Ranqueada para parear jogadores reais do mesmo elo/DP; se não encontrar adversário em alguns segundos (ex: 10–15s), cair automaticamente contra um Bot escalado ao ranque.
- **Visualizador de Perfil Público:** permitir abrir o perfil de outro duelista (inclusive a partir da Lista de Amigos: 3 cartas favoritas, 3 troféus exibidos, rank PvP e estatísticas).
- **Polimento das Telas do Café:** modernizar visual de Treino/Desafios e Quiz do Faraó com fundo temático e botões `?`.
- **Polimento do Construtor de Decks e Tela de Duelo** no padrão Master Duel (C).
