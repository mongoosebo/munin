# Munin 🐦‍⬛

En vennlig planlegger for kroppspleie og et ryddig hjem, laget for dager der depresjon gjør alt tungt.
Munin er en liten ravn – en snillere fetter av Clippy fra gamle Office – som minner deg på oppgaver, feirer hver lille seier og aldri kjefter.

**Status:** Vi utvikler nettsiden først. Desktop-klient og Android-app kommer når nettsiden er ferdig (se `senere/`).

## Funksjoner
- **I dag** med energisjekk. På dager med lite energi vises bare det viktigste, i *minste versjon* («bare vask ansiktet»).
- **XP og nivåer**: karakteren din går opp i nivå (fra «Ravneunge» til «Odins venn»), og Munin får nytt utstyr. Tunge dager gir dobbel XP, og du mister aldri noe for å hvile.
- **«Ikke i dag»**-knapp – å hoppe over er lov og telles aldri mot deg.
- **Plan** med oppgaver hver dag, på bestemte ukedager, med noen dagers mellomrom, eller én gang. Påminnelsestid og ferdige forslag.
- **Påminnelser** til riktig tid, pluss én valgfri vennlig ekstra påminnelse (på nettsiden bare mens den er åpen).
- **Munin** dukker opp med hilsener, dytt, feiring og snille ord. Trykk på ham når som helst.
- **Guide**: tunge dager, små steg, hygiene-alternativer, rydding med lite energi, pusteøvelse, jording, snillere tanker og hjelpetelefoner.
- Ingen «streaks» som brytes – bare **dager du var med**.
- Alt lagres lokalt i nettleseren. Eksport/import under Innstillinger. Lys og mørk modus.

## Kjør lokalt
```bash
cd www && python3 -m http.server 8765    # åpne http://localhost:8765
```

## Publisering
Hver push til `main` publiserer `www/` til GitHub Pages automatisk (`.github/workflows/pages.yml`).

## Struktur
```
www/              nettsiden (HTML/CSS/JS, ingen byggesteg)
  js/app.js         visninger, planlegging, påminnelser
  js/munin.js       ravnen
  js/content.js     oppgaveforslag, Munins replikker, guiden ← tekst endres her
  js/notify.js      varsler
senere/           desktop- og Android-innpakning, lagt til side
```

*Munin er en vennlig hjelper, ikke en erstatning for profesjonell hjelp.*
