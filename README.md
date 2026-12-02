# YGO TCG — Forbidden Temple Edition

Aplicação web modular (pronta para empacotamento com Capacitor) inspirada em *Yu-Gi-Oh! Forbidden Memories* e *TCG Pocket*.

## Estrutura do Projeto

- `www/index.html` — marcação HTML principal
- `www/css/` — `base.css`, `cards.css`, `pack-opening.css`, `arena.css`
- `www/js/` — `data.js`, `state.js`, `api.js`, `cards-ui.js`, `pack-opening.js`, `views.js`, `duel.js`, `main.js`
- `www/assets/packs/` — capas reais dos 6 boosters clássicos (`LOB`, `MRD`, `MRL`, `PSV`, `LON`, `IOC`)
- `IDEIAS.md` — backlog de ideias futuras (ex.: Modo Cube / Draft)

## Como rodar localmente

```powershell
python -m http.server 8080 --directory www --bind 0.0.0.0
```

Acesse `http://127.0.0.1:8080` no PC ou `http://<IP-LOCAL>:8080` no celular na mesma rede Wi-Fi.
