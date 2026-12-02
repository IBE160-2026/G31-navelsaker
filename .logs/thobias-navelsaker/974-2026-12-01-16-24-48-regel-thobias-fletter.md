# Regel: Thobias fletter PR-ene selv

## 2026-12-01 kl. 16:24 — Thobias Navelsaker

### Oppgave
Etter flettingen av PR #20 spurte Thobias om han egentlig burde flette PR-ene selv. Han ba om at svaret ble lagt inn i CLAUDE.md som en egen commit, og valgte en egen PR for endringen.

### Plan
- Claude anbefalte at Thobias fletter selv. Teknisk er det likt, fordi `gh` bruker kontoen hans, men det gjør den siste beslutningen synlig som hans (sensorkriteriet om prosess og KI-styring, og tiltak 7).
- Ny regel under «Commits» i CLAUDE.md, på en egen branch `regel/thobias-fletter`, siden arbeidskopien sto på `main`.
- Egen PR med dokumentasjonscommit, som Thobias fletter selv.

### Resultat
- `CLAUDE.md:35`: «Thobias fletter PR-ene selv». Claude sjekker at PR-en kan flettes, minner om merge-commit og fører flettehashen i sesjonsloggen.
- Claude tok bort en første formulering om at Claude ikke skal flette «heller ikke når det blir bedt om i forbifarten», fordi den bandt Thobias for hardt.
- Dokumentasjonscommiten tar også med oppdateringen av sesjonslogg 975 og `issues.md` etter flettingen av PR #20 (`3d1561a`).

- **Etter dokumentasjonscommiten:** Thobias flettet PR #21 selv med merge-commit `194006b`, som første PR etter den nye regelen. Claude sjekket at det er en ekte merge-commit med begge commitene.

### Åpne punkter
Ingen.
