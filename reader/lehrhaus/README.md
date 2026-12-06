# Lehrhaus · geführtes Zohar-Lernen und Rashash-Bibliothek

Stand 6.12.2026. Alles hier wirkt nur in der Bereitstellungskopie `_site/`. `site/` (Export der Redaktion), freigegebene Lehrtexte, Quellenblätter und TXT-Dateien bleiben unverändert. Ein Regressionstest vergleicht jeden Artikel vor und nach dem Build.

## Was die Leser bekommen

**„Begin learning / בואו נלמד“** auf jeder Zohar-Lektion öffnet das Lehrhaus über der Seite. Aufbau wie bei Shiurim und Daf Yomi:

- Eröffnung mit **Leschem Jichud aus dem Siddur HaRashash** (HB21519, „קודם כל דבר יאמר“). Die Gottesnamen werden angezeigt, aber nicht vorgelesen; „י״ה בו״ה“ wird so gesprochen, wie man es sagt. Danach folgt das Gebet **Rabbi Nechunjas** (Berachot 28b), am Ende die **Hodaah**.
- Fünf Lehrerrollen: Chavruta, Rav, Rosch Jeschiwa, Talmid Chacham, Joez. Wortwahl und Ablauf variieren per Seed-Zufall: ähnlich, aber nie gleich.
- Lerneinheiten: der **geführte Weg** (die Ankerstellen der vier Stationen), jede **Station ganz**, die **ganze Parascha** oder **nur Wiederholung**.
- Pro Zohar-Absatz zeigt das Lehrhaus die Aramäisch der Seite und das Englisch der **Soncino-Ausgabe 1933** (gemeinfrei, über Sefaria), dazu die Begriffe, die der Absatz berührt. Wählt der Lehrer, kommen hinzu:
  - die Erklärung aus dem Glossar;
  - **Nahar Shalom** dort, wo der Rashash denselben Begriff entwickelt (in Abschnitten, Abkürzungen antippbar, beim Vorlesen ausgeschrieben);
  - der **Siddur HaRashash**, wo der Begriff zur Kawana wird;
  - einmal je Sitzung Likutei Moharan zur Parascha.
- Zum Mitmachen gibt es antippbare Wörter (Begriff, Abkürzung oder Verweis auf Jastrow/Sefaria), Auswahlfragen, „Frag den Lehrer“ mit Suche in allen Texten der Lektion und Notizen. Am Ende stehen die Schlussfragen der Lektion und ein Begriffsquiz.
- Fortschritt, Notizen und Wiederaufnahme liegen im Browser; es gibt eine JSON-Sicherung. `#lehrhaus` öffnet direkt.
- Neuer Panel-Reiter **Rashash / הרש״ש**: die Hauptbegriffe des Zohar dieser Parascha, jeweils mit Links in Nahar Shalom und den Siddur.
- Lesebereich `/rashash/` mit vier Teilen:
  - Nahar Shalom vollständig, eine Seite je Daf, Abkürzungen erklärt;
  - Siddur HaRashash, alle neun Transkriptionen, je Band eine Seite;
  - Glossar mit 36 Begriffen und 118 Abkürzungen, in beide Richtungen verknüpft (Zohar-Lektion ↔ Nahar Shalom ↔ Siddur).

Die Verknüpfung Zohar ↔ Rashash läuft **über Begriffe**, nicht als Kommentar zur einzelnen Zeile. So wird sie den Lesern auch angezeigt.

## Englisch für Nahar Shalom und den Siddur

**Freigabe erteilt am 6.12.2026 durch Mario**, als stehende Freigabe für beide Werke. Jeder Übersetzungsdurchgang ist damit gleich nach dem Build online sichtbar. Nicht übersetzte Absätze zeigen Hebräisch, die erklärten Abkürzungen und das Glossar. Die Seiten weisen die Übersetzung als KI-gestützt (Claude) und freigegeben aus.

- Die Übersetzungen liegen in `translations/nahar-shalom.en.json` und `translations/siddur.en.json`. Jeder Absatz trägt Status, Durchgang, Übersetzer, Datum und Freigabe; die stehende Freigabe steht unter `approval`.
- Stand: **Teil 1 – Daf 2a–3a** (in `nahar-shalom.en.json`) und **Teil 2 – Daf 3b–4a** (`nahar-shalom/teil-02-3b-4a.json`), zusammen 23 Absätze, freigegeben. `todo` zeigt die offenen Abschnitte.

### Portionen hochladen (ohne Kommandozeile)

Jede Übersetzungsportion ist **eine eigene Datei** `teil-NN-<von>-<bis>.json`. Hochladen genügt:

1. Auf GitHub im Repo **Moriahise/Zohar**, Branch `main`, den Ordner `reader/lehrhaus/translations/nahar-shalom/` öffnen (für den Siddur später `reader/lehrhaus/translations/siddur/`).
2. **Add file → Upload files**, die Datei hineinziehen, **Commit changes**.
3. Der Workflow „Publish Zohar“ baut die Seite neu. Das Englisch erscheint dank der stehenden Freigabe sofort auf `/rashash/nahar-shalom/<daf>/` und im Lehrhaus.

Bestehende Dateien werden nie überschrieben. Was in `nahar-shalom.en.json` steht, hat Vorrang; so bleiben Korrekturen und `revoke` erhalten. Die Tests prüfen jede Portion (Absatz-IDs, Pflichtfelder).

```
python3 reader/lehrhaus/translations.py status
python3 reader/lehrhaus/translations.py todo nahar-shalom
python3 reader/lehrhaus/translations.py review nahar-shalom 2a          # HE und EN nebeneinander
python3 reader/lehrhaus/translations.py add nahar-shalom entwurf.json --pass 2 --by "Übersetzer"   # bei stehender Freigabe sofort sichtbar
python3 reader/lehrhaus/translations.py revoke nahar-shalom 3a-4        # einen Absatz zurücknehmen
python3 reader/lehrhaus/translations.py withdraw-all nahar-shalom       # stehende Freigabe beenden; neue Durchgänge bleiben dann Entwurf
python3 reader/lehrhaus/translations.py approve nahar-shalom 3b --by "Name"   # Einzelfreigabe ohne stehende Freigabe
```

## Quellen

| Datei | Inhalt | Herkunft und Rechte |
|---|---|---|
| `data/soncino/*.json.gz` | Zohar Englisch, 46 Abschnitte, 10.782 Absätze, Absatznummern deckungsgleich mit den Lektionen | Sefaria-Export, „The Zohar; London, Soncino Press, 1933“, **Public Domain**. Lücken der Soncino-Ausgabe bleiben Lücken. |
| `data/nahar-shalom.json.gz` | Nahar Shalom vollständig: 93 Amudim, 899 Absätze (Rechovot haNahar Daf 2–9, dann 10–48) | Werk gemeinfrei (Saloniki 1806). Digitaler Text aus der Otzaria-Bibliothek (github.com/Sivan22/otzaria-library, Sammlung „On Your Way“). Commit und SHA-256 sind in der Datei vermerkt. Seitenmarken wie (צ״ה ע״ב) stammen aus der Vorlage. |
| `data/siddur-harashash.json.gz` | Siddur HaRashash, 9 Bände, 1.284 PDF-Seiten, Text und Tabellen | Transkriptionen des azara-Projekts (`data/rashash-text-*.json`), vom Nutzer zur Einbindung übergeben. Es sind Niqqud-Arbeitsfassungen; Status und [?]-Stellen bleiben sichtbar. Keine PDFs übernommen. 21519 und 21520 bleiben getrennt. |
| `glossary.json` | 36 Begriffe EN/HE mit Suchmustern, 118 Abkürzungen | Für diese Website verfasst (KI-gestützt), als Lesehilfe gekennzeichnet; Prüfung durch die Redaktion vorgesehen. |

Erneuter Import (nur bei Bedarf, nie im Build):

```
python3 reader/lehrhaus/import_sources.py soncino            # lädt aus dem Sefaria-Export
python3 reader/lehrhaus/import_sources.py nahar-shalom --otzaria /pfad/otzaria-library
python3 reader/lehrhaus/import_sources.py siddur --azara /pfad/azara
```

Otzaria lässt sich ohne Vollklon holen: `git clone --filter=blob:none --no-checkout https://github.com/Sivan22/otzaria-library`, dann `git sparse-checkout set "OnYourWayToOtzaria/ספרים/קבלה/רבי שלום שרעבי"` und `git checkout`.

## Dateien

- `build.py`: Build-Schritt, aufgerufen von `reader/parashah_panel.py`, wenn `config.json` den Eintrag `"learn": true` hat. Er schreibt `/rashash/`, `/lehrhaus/<lektion>.json.gz`, den Startknopf und den Panel-Reiter.
- `concepts.py`: Begriffsindex. Dieselben Muster lesen Aramäisch, die Abkürzungen des Rashash und den Siddur; „רבי אבא“ zählt nicht als Abba.
- `assets/learn.js`, `learn-voices.js`, `learn.css`: das Lehrhaus (CSP `script-src 'self'`, keine Inline-Skripte).
- `assets/rashash.css`: die Leseseiten. Abkürzungs-Tooltips funktionieren ohne JavaScript.
- Tests: `reader/tests/test_lehrhaus.py`.
