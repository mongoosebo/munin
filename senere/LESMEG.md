# Lagt til side: desktop-klient og Android-app

Disse filene brukes når nettsiden er ferdig og vi skal lage PC- og telefonversjonen.
De pakker inn den samme koden fra `www/`, så ingenting må skrives på nytt.

- `desktop/` – Electron (PC-klient med systemkurv og varsler)
- `capacitor.config.json`, `scripts/` – Capacitor (Android-app med varsler i bakgrunnen)
- `package.json` – avhengigheter og byggeskript
- `assets/`, `build/` – app-ikoner

Når vi tar dem i bruk, flyttes de tilbake til rotmappa.
