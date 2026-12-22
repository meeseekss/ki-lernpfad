<!-- AUTO:START -->
# 03 · Wir zwei

Eine kleine Web-App für zwei: Stimmung teilen, jeden Tag eine selbst ausgedachte Frage beantworten und „Was würdest du eher?“ spielen. Sie sieht aus wie eine iPhone-App, lässt sich auf den Homescreen legen und kostet nichts.

## Funktionen

| Bereich | Was passiert |
| --- | --- |
| **Heute** | Unter dem Titel eine dezente Zeile „Seit … zusammen“ (Datum in den Einstellungen; an Jahres-/Monatstagen und jedem 100. Tag wird sie rosa, z. B. „Heute vor genau 1 Jahr 💞“). Stimmung des Schatzes oben, darunter die eigene (10 Stimmungen). Je nach Stimmung gibt es den Knopf „Umarmung schicken“, „Ich ruf dich gleich an“ oder bei „Krank“ „Genesungsumarmung schicken“. Beim anderen fliegen Herzen über den Bildschirm. Die Pflanze wächst mit jedem Tag, an dem ihr beide die Eher-Frage beantwortet habt. |
| **Fragen** | Jeder denkt sich pro Tag eine Frage aus, beide beantworten beide. Die Antwort des anderen bleibt versteckt, bis man selbst geantwortet hat. Antworten sind danach fest. Eine Frage für morgen kann man schon einplanen. Alte Fragen landen im Archiv-Tab. |
| **Eher** | Jeden Tag um Mitternacht eine neue Frage aus `js/inhalte.js` (149 Stück). Ein Tipp, fest gespeichert, dann „Match!“ oder „Uneinig“. |
| **Foto** | Der Kamera-Knopf in der Mitte der Leiste: einmal am Tag ein Foto im BeReal-Stil. Erst die Rückkamera, dann automatisch ein Selfie mit Countdown. Das Foto des anderen ist sofort sichtbar, Antippen des kleinen Bildes tauscht groß und klein. Um Mitternacht verschwindet alles, auch vom Server. |
| **Archiv** | Eigener Tab mit allen früheren Fragen und Antworten. |
| **Mitteilungen** | Push aufs Handy, wenn der andere eine Umarmung schickt, die Stimmung ändert, eine Frage stellt, antwortet oder bei „Eher“ wählt. Für morgen eingeplante Fragen werden um 8 Uhr gemeldet. Auf dem iPhone ab iOS 16.4 und nur vom Home-Bildschirm aus. Einschalten über die Karte auf „Heute“ oder in den Einstellungen. |

## Aufbau

Bewusst **ohne Build-Schritt und ohne npm-Pakete** für die App selbst: reines HTML, CSS und JavaScript-Module. Die Supabase-Bibliothek lädt der Browser zur Laufzeit von jsDelivr.

```
index.html              Einstieg, lädt app.css und js/app.js
app.css                 Gestaltung (Hell/Dunkel, Apple-nah)
js/app.js               Zustand, Ansichten, Klicks
js/inhalte.js           Stimmungen, Eher-Fragen, Ideen für eigene Fragen
js/hilfen.js            Datum (deutsche Zeit), Serie, Herz-Animation, Hinweise
js/konfig.js            Supabase-Zugang (leer = Demo-Modus)
js/daten-demo.js        Demo: alles im Browser, ausgedachte Partnerin „Sie“
js/daten-supabase.js    Echt: Supabase mit Echtzeit
js/kamera.js            Kamera-Ablauf fürs Foto des Tages (Rück- dann Frontkamera)
js/duo.js               Duo-Modus: Schalter merken, Statusleiste umstellen, Leiste platzieren
sw.js, manifest.webmanifest, icons/   Homescreen-App und Offline-Start
supabase/schema.sql     Tabellen und Zugriffsregeln
supabase/functions/push/index.ts   Edge Function: schickt die Push-Mitteilung an den Partner
supabase/functions/aufraeumen/index.ts   Edge Function: löscht alte Fotos (stündlich per pg_cron)
tests/app.spec.ts       Playwright-Tests im Demo-Modus
tools/server.mjs        Mini-Webserver ohne Abhängigkeiten
```

Beide Datenquellen haben dieselben Funktionen (`laden`, `antworten`, `eherWaehlen` …), `app.js` merkt keinen Unterschied.

**Die Regeln stehen in der Datenbank, nicht nur in der App** (`supabase/schema.sql`): Jeder sieht nur sein Paar. Antworten können nur angelegt, nie geändert werden. Die Antwort des anderen ist erst nach der eigenen lesbar. Die Frage für morgen sieht der andere erst ab morgen.

## Lokal starten

```bash
cd 03-wir-zwei
npm start                 # http://localhost:4173 – echt, mit Supabase
```

Mit `?demo` in der Adresse (http://localhost:4173/?demo) läuft die App immer im Demo-Modus, auch wenn Supabase eingetragen ist. Die Tests nutzen das.

## Tests

```bash
npm install
npx playwright install chromium
npm test
```

Neunzehn Tests im Demo-Modus (iPhone-Größe): Stimmung bleibt gespeichert, Umarmung, Antwort deckt auf und ist fest, eigene Frage stellen, Eher-Wahl ist fest, Archiv, Foto aufnehmen/posten/tauschen, Kamera abbrechen, Zeile „Seit … zusammen“, Sicherheitsregeln (CSP), neue Stimmungen Krank und Neutral, Genesungsumarmung, iPhone Duo (ohne Duo-Modus unverändert, Schalter in den Einstellungen an/aus und nach Neuladen, Leiste so breit wie die gemeldete Statusspalte, in App-Farben mit schwarzer Kappe, aufgeklappt hochkant zweispaltig mit schwarzem Band, quer mit Leiste rechts, Auf- und Zuklappen) und normales iPhone. Die Statusspalte täuschen die Tests über die Variablen `--rand-oben`/`--rand-rechts` vor. Die Kamera ist in den Tests eine Testkamera von Chromium (grünes Bild).

## Echt machen (einmalig)

1. **Supabase-Projekt** auf [supabase.com](https://supabase.com) anlegen (kostenloser Plan). „Automatically expose new tables“ aus, „Enable automatic RLS“ an.
2. **SQL Editor**: Inhalt von `supabase/schema.sql` ausführen.
3. **Authentication → Sign In / Providers → Email**: „Confirm email“ ausschalten. Angemeldet wird mit E-Mail und Passwort, ohne Bestätigungsmail. (Die E-Mail-Vorlagen lassen sich ohne eigenen Mail-Server nicht ändern, deshalb kein Code per Mail.) Bleibt „Confirm email“ an, funktioniert es auch: Dann kommt nach dem Registrieren eine Mail mit Bestätigungslink.
4. **Project Settings → API Keys**: Project URL und anon-Schlüssel in `js/konfig.js` eintragen. Der anon-Schlüssel darf öffentlich sein, der `service_role`-/secret-Schlüssel nie.
5. **GitHub Pages**: Repo → Settings → Pages → Source „GitHub Actions“. Nach dem Push veröffentlicht `.github/workflows/wir-zwei-pages.yml` die App unter `https://meeseekss.github.io/ki-lernpfad/`.
6. Seite in **Safari** öffnen → Teilen → „Zum Home-Bildschirm“. Einer registriert sich und erstellt das Paar, der andere registriert sich und tritt mit dem Code bei.

## Push-Mitteilungen

- Die App ruft nach einer Aktion die Edge Function `push` auf (nur mit der Art, z. B. `umarmung`). Die Funktion baut den Text selbst, sucht über die Zugriffsregeln den Partner und schickt an seine Geräte (`push_abos`).
- Der private VAPID-Schlüssel liegt in der Tabelle `push_schluessel`, die nur die Funktion lesen kann. Der öffentliche steht in `js/konfig.js`.
- Neue Version der Funktion: `supabase/functions/push/index.ts` ändern und neu deployen (`npx supabase functions deploy push`).
- `sw.js` zeigt die Mitteilung an und öffnet beim Tippen die passende Seite.
- Um 8 Uhr deutscher Zeit ruft der Datenbank-Job `fragen-um-8` (pg_cron) die Funktion mit einem Geheimnis aus `push_schluessel.cron_geheimnis` auf; sie meldet alle Fragen, die vor heute für heute eingeplant wurden. Sofort testen: `select public.fragen_des_tages_melden(true);` im SQL Editor.

## Foto des Tages

- iPhone-Browser können nicht beide Kameras gleichzeitig nutzen, deshalb nacheinander: Rückkamera, dann Selfie nach 3-2-1. Geht die Live-Kamera nicht, bietet die App zwei Knöpfe, die die Kamera-App öffnen.
- Bilder werden auf 3:4 zugeschnitten (1080×1440 und 600×800, JPEG) und in den privaten Bucket `fotos` geladen; der Browser bekommt Links, die eine Stunde gelten.
- Die Datenbank erlaubt Posten nur, wenn beide Bilder da sind, und danach kein Ersetzen mehr.
- Job `fotos-aufraeumen` läuft stündlich und löscht über die Edge Function `aufraeumen` alles vor heute (auch nie gepostete Reste).

## Sicherheit

- **Zugriffsregeln in der Datenbank** (`supabase/schema.sql`): Ohne Anmeldung gibt es nichts, mit Anmeldung nur das eigene Paar. Änderbar sind nur einzelne Spalten (Name, Stimmung, „Zusammen seit“).
- **Kein Code von fremden Servern:** supabase-js liegt als eine Datei in `js/vendor/` (Version 2.45.4, wie sie erzeugt wurde, steht im Kopf der Datei). Eine Content-Security-Policy in `index.html` erlaubt nur eigene Skripte und Verbindungen zur eigenen Supabase. Neue Supabase-URL → auch dort eintragen.
- **Fotos:** privat, Links gelten eine Stunde, der Partner kommt erst nach dem Posten an die Bilder, um Mitternacht ist alles weg. Ohne Metadaten (GPS), weil die App sie über ein Canvas neu erzeugt.
- **Push-Inhalte** sind für das Gerät verschlüsselt und enthalten nur Name und einen festen Satz.
- **Dashboard:** Wenn beide registriert sind, unter Authentication „Allow new users to sign up“ ausschalten. Das Supabase-Konto mit Zwei-Faktor-Anmeldung schützen – wer dort hineinkommt, sieht alles.
- **Grenzen:** Keine Ende-zu-Ende-Verschlüsselung (Projekt-Inhaber und Supabase könnten mitlesen). Fragen und Antworten lassen sich nicht löschen.

## Ideen für später

- Herzchen auf einzelne Antworten
- Eigene Eher-Fragen vorschlagen
## iPhone Duo und breite Bildschirme

Ab 600 Punkten Breite (iPhone Duo aufgeklappt, iPhone quer, iPad) wird die App zweispaltig: „Heute“ links Partnerin und eigene Stimmung, rechts Pflanze und „Für heute“; Fragen und Archiv als Kartenraster; beide Fotos des Tages nebeneinander; bei „Eher“ die zwei Möglichkeiten nebeneinander; Einstellungen als Fenster in der Mitte. Die Lücke zwischen den Spalten liegt beim Duo auf der Falz. Zugeklappt (≈ 466 Punkte) bleibt alles einspaltig wie bisher. Umgesetzt nur mit CSS (`@media (min-width: 600px)` in `app.css`, Hüllen `.spalten`, `.raster`, `.paar-raster` mit `display: contents` im Schmalformat), deshalb wechselt das Layout live beim Auf- und Zuklappen. Ab 820 Punkten sind die Stimmungen dreispaltig.

**Duo-Modus (Schalter in den Einstellungen):** Zugeklappt und aufgeklappt im Querformat zeigt iOS Uhrzeit und Akku auf dem Duo als Spalte am rechten Rand, unter der Kamera. Im Duo-Modus stehen Zahnrad und Tabs dann senkrecht in einer Spalte am rechten Rand (gleiche Farben wie die Tab-Leiste unten) (ab 152 Punkten von oben, unter Kamera, Uhrzeit und Akku), der Inhalt bleibt links daneben; aufgeklappt hochkant bleibt die Leiste unten. Gesteuert von `js/duo.js` (im `<head>` mit `defer`: blockiert das Laden nicht und läuft trotzdem vor der App): Es merkt sich den Schalter in localStorage (`wir-zwei-duo`, auch per Adresse `?duo=an` / `?duo=aus`) und setzt `data-leiste="rechts"` (oder `"links"`) an `<html>`. Ohne Duo-Modus ändert sich nichts.

Damit die Leiste *in* der Statusspalte sitzt statt daneben, stellt der Duo-Modus die Statusleiste auf `black-translucent`: Nur dann reicht die App unter die Spalte, und `env(safe-area-inset-right)` meldet ihre Breite (sonst 84 Punkte). iOS liest diesen Stil aber nur beim Hinzufügen zum Home-Bildschirm, und Safari und Home-Bildschirm-App haben getrennten Speicher. Deshalb: App entfernen, in Safari `…/ki-lernpfad/?duo=an` öffnen, zum Home-Bildschirm hinzufügen, in der App den Duo-Modus noch einmal einschalten. Mit `black-translucent` schreibt iOS die Statusleiste immer weiß: Liegt die App unter der Statusspalte (`data-unter-statusspalte`), liegt im hellen Design eine schwarze, abgerundete Kappe hinter Kamera, Uhrzeit und Akku; aufgeklappt hochkant liegt oben ein schwarzes Band.

**Schnelles Öffnen:** `index.html` lädt `js/daten-supabase.js` und `js/vendor/supabase-2.45.4.js` per `<link rel="modulepreload">` gleich zusammen mit `app.js`, statt sie erst nacheinander zu holen. Bei neuer supabase-js-Version auch dort den Dateinamen ändern. Gemessen mit nachgestelltem Handynetz (150 ms Wartezeit je Anfrage): Öffnen von 1,5 s auf 0,8 s.

<!-- AUTO:END -->

## Meine Notizen

