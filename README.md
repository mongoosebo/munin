# Hugin & Munin 🐦‍⬛

En vennlig planlegger for kroppspleie og et ryddig hjem, laget for dager der depresjon gjør alt tungt.
To ravner hjelper deg: **Munin** («minne») – en snillere fetter av Clippy fra gamle Office – minner deg på oppgaver, feirer hver lille seier og kjefter aldri. **Hugin** («tanke») lytter når du vil sette ord på noe du føler.

Nettside: https://mongoosebo.github.io/munin/ (repoet og adressen heter fortsatt `munin`).

**Status:** Vi utvikler nettsiden først. Desktop-klient og Android-app kommer når nettsiden er ferdig (se `senere/`).

## Funksjoner
- **Introduksjon**: første gang viser Hugin og Munin deg rundt i en animert omvisning på omtrent halvannet minutt: hvem de to er, hva appen er for, hvordan du får XP og hvorfor, og hva Hugin kan hjelpe med. Kan hoppes over og ses igjen fra Innstillinger.
- **I dag** med energisjekk. På dager med lite energi vises bare det viktigste, i *minste versjon* («bare vask ansiktet»).
- **XP og nivåer**: karakteren din går opp i nivå (fra «Ravneunge» til «Odins venn»), og Munin får nytt utstyr. Tunge dager gir dobbel XP, og du mister aldri noe for å hvile.
- **Gjør det sammen**: Munin starter en to-minutters nedtelling og gjør oppgaven sammen med deg. Du får XP for å prøve, også når du ikke blir ferdig.
- **Pust med Munin**: pusteøvelse i fullskjerm (1½ minutt) med forklaring på hva den kan hjelpe med. Ligger øverst på «I dag» og i «Guide», og i Munins meny.
- **Rydd med Munin**: guidet fem-minutters runde (søppel, oppvask, klær, ting med plass, ting uten plass) – og så stopper vi.
- **Munins meny**: trykk på ham for «Gi meg én liten ting», pause, «Jeg orker ingenting i dag», småprat eller en klapp. Han kan dras dit du vil, sover om natta, og Hugin stikker innom en sjelden gang.
- **Fly med meg**: du holder en grein med pekeren eller fingeren, og Munin flyr etter. Hold den stille, så lander han.
- **Hugin lytter**: en ravn til, nede til venstre. Skriv hva du føler (eller velg et ord), så anerkjenner og normaliserer han, og foreslår ett lite steg. Han kjenner igjen ord og svarer med ferdigskrevne setninger – ingen KI, og teksten lagres ikke og sendes ingen steder. Skriver noen om selvmord eller selvskading, viser han hjelpetelefonene i stedet.
- **Munins reir**: hver oppgave gir en skatt (24 slag, noen sjeldne).
- **Kveldsord og uka di**: kort oppsummering om kvelden, ukesoversikt med energi, og en tekstoppsummering du kan vise fastlegen.
- **Velkommen tilbake**: etter noen dager borte får du bare glede og en bonus – aldri et ord om fraværet.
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
