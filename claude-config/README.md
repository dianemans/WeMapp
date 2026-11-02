# Configuration Claude Code

Copie de `~/.claude/skills` et `~/.claude/agents`, pour les retrouver sur une autre machine.
Ce dossier n'est pas utilisé par l'appli WeMapp.

## Réinstaller

```bash
cp -R claude-config/skills/* ~/.claude/skills/
cp claude-config/agents/*.md ~/.claude/agents/
```

## Ce qui n'est pas copié ici, et pourquoi

- **Skills propres à la firme** (`mck_slide_master`, `slide-master`, `deck-studio`, `frontend-slides`) :
  elles citent McKinsey, un client, ou contiennent un design system marqué confidentiel. Elles restent
  sur le Mac de travail.
- **gstack** et les skills qu'il installe (`autoplan`, `browse`, `qa`, `review`, `ship`…) : outil tiers
  de 114 Mo avec un binaire de 60 Mo. Il se réinstalle depuis https://github.com/garrytan/gstack.
- **Skills Anthropic** (`pptx` et le dossier `synced` : docx, pdf, pptx, xlsx, skill-creator…) :
  licence propriétaire d'Anthropic. Elles se récupèrent via Claude (claude.ai, réglages des skills).
- **`.trash`** : la corbeille des skills supprimées.

## Alertes connues dans ces copies

Les scanners de sécurité signalent quatre points. Ils existent aussi dans les skills installées et
sont gardés tels quels ici, pour que la copie reste identique à l'original :

- `impeccable/scripts/live-browser.js` : `postMessage` vers n'importe quelle origine.
- `showcase-film/kit/render-film.mjs` : une requête en `http://` au lieu de `https://`.
- `slopmonster/.github/workflows/slop.yml` : action GitHub non épinglée sur un SHA. Sans effet ici,
  GitHub n'exécute que les workflows à la racine du repo.
- `scroll-film-studio/scripts` : `puppeteer-core` 23 tire des dépendances vulnérables
  (extract-zip, basic-ftp, zod). À mettre à jour avant de lancer `npm install` dans ce dossier.
