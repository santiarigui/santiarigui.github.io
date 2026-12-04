# Arrigui.me

Portafolio personal estático publicado con GitHub Pages. El juego y su ranking usan Firebase Authentication y Realtime Database.

## Guías

- [Guía del código y arquitectura](docs/GUIA-DEL-CODIGO.md)
- [Configuración del ranking en Firebase](FIREBASE_SETUP.md)

## Comprobación rápida

```bash
python3 scripts/check_site.py
node --check assets/js/main.js
node --check assets/js/firebase-config.js
node --check assets/js/firebase-leaderboard.js
```

Los cambios se prueban primero en ramas distintas de `main`; `main` es la rama publicada.
