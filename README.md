# Tallriket - Regnevokterens eventyr

3D-eventyrspill i nettleseren der du øver på matte fra første halvår på 6. trinn. Ingen installasjon: dobbeltklikk `index.html` (fungerer fra fil, uten nettverk).

## Slik spiller du
Du er Regnevokteren. Feilregneren har knust de åtte Tallkrystallene. Utforsk den blokkaktige verdenen, løs oppgaver mot skapninger, åpne skjulte kister, avslør spioner og beseir åtte voktere. To biomer er åpne ved start, og hver beseirede vokter åpner to nye.

## Styring
- WASD gå, mus se seg rundt (klikk i vinduet for pekerlås), piltaster snur kameraet
- Mellomrom hopp, Shift løp, E bruk/snakk/åpne
- Venstreklikk eller J: sverd (hold nede for å grave tre, stein og malm), høyreklikk: bygg, 1-9 eller musehjul velger blokk
- Tab sekk, smia (E ved ambolten i Tallby) lager utstyr, M kart, P foreldreside, K lyd av/på, Esc pause
- Oppgaver: trykk 1-4 for flervalg, skriv svar med tastatur eller skjermtastatur. Hint koster 1 krystall.
- Nettbrett: joystick, knapper og dra for å se seg rundt (startes automatisk på berøringsskjerm, eller legg til `?touch=1` i adressen).

## Foreldreside
Trykk P i spillet, eller «Foreldreside» på tittelskjermen: besvarte oppgaver, treffprosent og nivå per fag, de 20 siste feilene (spørsmål, elevens svar og riktig svar), spilletid og gjenopprettede krystaller. Her kan du også nullstille alt (med bekreftelse). Oppgavenivået (1-3) justeres automatisk ut fra de siste 8 svarene per fag.

## Fag og biomer
Store tall (Sletta), regning (Skogen), desimaltall (Stranden), negative tall (Isfjellet), brøk (Ørkenen), prosent (Soppskogen), geometri (Fjellene), statistikk og koordinater (Lavalandet).

## Filer
`index.html`, `css/style.css`, `questions.js` (oppgavegenerator), `vendor/three.min.js` (Three.js r159), `js/`: core (hjelpere, støy), blocks (blokker og tekstur), world (terreng, biomer, strukturer), mesh (chunk-mesher, shadere), env (himmel, dag/natt, partikler), audio, models, input, player, camera, entities (mobs, partikler, Pixel), npc (landsbyfolk, kister, bord), quiz-ui, impostor, crafting, quests, save, hud, main.

Lagring skjer i nettleserens localStorage (autolagring hvert 30. sekund og ved hendelser).
