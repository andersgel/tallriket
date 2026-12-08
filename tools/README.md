# Forhåndslagde stemmer

`tools/gen-voices.js` lager `audio/voice/<key>.mp3` (nevrale nb-NO-stemmer via Edge read-aloud, pakken `msedge-tts`) og `js/voice-manifest.js` for alle statiske replikker. Spillet laster ikke dette skriptet.

Regenerer (WSL, etter endret dialog):

1. Én gang: `cd C:\Users\Public\ttsgen && npm install msedge-tts`
2. `cmd.exe /c 'pushd \\wsl.localhost\Ubuntu\git\matte_spill && node tools\gen-voices.js'`

Inkrementelt: eksisterende mp3-filer hoppes over (slett en fil for å lage den på nytt, f.eks. etter endret stemmeprofil). Manifestet skrives på nytt hver gang. Nøkkel = FNV-1a 32-bit base36 av `speaker + '|' + rålinje` (rålinje med `{navn}`); samme funksjon som `TR.Voice.key` i `js/voice.js`.
Stemmeprofiler (stemme + pitch/rate i prosent) ligger i `PROFILES` i skriptet. Dynamiske linjer (tall fra runtime, quiz, impostor) har ingen fil og bruker speechSynthesis.
Ny dialog med runtime-verdier: bruk `{navn}` for spillernavn, ellers faller linja tilbake til speechSynthesis.
