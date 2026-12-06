# Zohar-Seitenpanel: Quellenprüfung und Exportschutz

Geprüft am **4. Dezember 2026**. Grundlage sind die vom Nutzer gelieferten Dateien `zohar-wochenabschnitt.zip` und `zohar-publish.yml`, ergänzt um die unten dokumentierten Quellen. Die KI-Produktion bleibt pausiert. Die Ergänzung erzeugt keine neuen fachlichen Freigaben und verändert keine freigegebenen Lehrtexte.

## Was im Panel hinzukommt

| Reiter | Inhalt | Umfang / Zuordnung |
|---|---|---|
| Sulam / הסולם | Links zum vollständigen Sulam-Abschnitt und eine lokal lesbare englische Einführung | 48 Paraschot mit ausdrücklich benannten Sulam-Abschnitten; Bereshit I/II bleiben getrennt. Sifra DiTzniuta, Idra Rabba und Idra Zuta werden als eigene zugeordnete Teile bezeichnet. |
| Commentaries / מפרשים | Mikdash Melekh, Ketem Paz, Ohr HaChammah | 44 belegte Parasha-Bereiche für Mikdash Melekh, 12 für Ketem Paz. Ohr HaChammah öffnet sein vollständiges Werkverzeichnis; kein erfundener Parasha-Bereich. |
| DailyZohar | Vorhandene Parasha-Verweise, Zohar-Original und passende Zohar-Chadash-Verweise | DailyZohar-Artikel werden verlinkt. Zohar Chadash wird als eigener Text mit eigener Nummerierung bezeichnet. |
| Likutei Moharan | Die gelieferten ausgewählten EN/HE-Lektionen | Auswahl und Herkunft aus dem ZIP bleiben erhalten; die englische Ausgabe trägt CC-BY-NC. |
| Reference / כלי עזר | Zohar Chadash, Tikkunei Zohar, Jastrow und verbundene Quellen in Sefaria | 21 ausdrücklich benannte Zohar-Chadash-Parasha-Abschnitte. Tikkunei Zohar und Jastrow sind allgemeine Nachschlagezugänge. |

„Keine Zuordnung“ wird nicht durch einen ähnlich klingenden Abschnitt ersetzt. Insbesondere erhalten Masei, Devarim und andere Paraschot ohne eigenen Sulam-Abschnitt keinen erfundenen Sulam-Text. Druckseiten eines klassischen Kommentars werden nicht aus den Kapitel- und Absatznummern des Lehrtextes abgeleitet.

## Frei zugänglich und frei nachdruckbar unterscheiden

Die folgenden Angaben sind die **Metadaten der jeweiligen Ausgabe**, keine pauschale Lizenz für alle Fassungen eines Werkes. Die englischen und hebräischen Fassungen können unterschiedliche Rechte haben.

| Werk / Ausgabe | Nachgewiesene Metadaten | Umsetzung |
|---|---|---|
| Sulam on Zohar, Hebräisch: *Zohar with Sulam commentary, Jerusalem 1945* | `unknown` | Verlinkt, kein neuer Volltextimport. |
| Sulam on Zohar, Englisch: *The Sefaria Sulam, 2023* | Beim Abruf für dieses Werk `unknown`; einzelne Community-Übersetzungen CC0 | Keine vollständige freie englische Übersetzung behauptet. Auf Sefaria sind ausgewählte Abschnitte übersetzt. |
| **Introduction to Sulam Commentary**, Englisch: *The Sefaria Sulam, 2023* | **CC-BY** | Lokal übernommen, mit vollständigem Editions- und Übersetzernachweis. Dies ist ein eigenes Werk; seine Lizenz wird nicht auf den ganzen Sulam übertragen. |
| Dieselbe Einführung, Hebräisch: Ausgabe Jerusalem 1945 | `unknown` | Hebräischer Originaltext wird auf Sefaria geöffnet. |
| Mikdash Melekh, Hebräisch: *Zholkva, 1864* | **Public Domain** | Passende ganze Parasha-Bereiche verlinkt. Ein späterer vollständiger lokaler Import dieser konkreten Ausgabe ist möglich. |
| Ketem Paz, Hebräisch: *Livorno, 1795* | **Public Domain** | Belegte Bereiche verlinkt; kein vollständiger Kommentar außerhalb der vorhandenen Textabdeckung behauptet. |
| Ohr HaChammah, Hebräisch: *Ohr Hachama, Peremyshl, 1896–1898* | **Public Domain** | Gesamtwerk verlinkt. |
| Zohar Chadash, Hebräisch | **Public Domain** | Passende eigene Abschnitte verlinkt. Community-Englisch ist CC0, jedoch kein Nachweis einer lückenlosen Übersetzung. |
| Tikkunei Zohar, *Tikkunei Zohar – Vocalized* | **Public Domain** | Gesamtwerk verlinkt. Die englische Solomon-Ausgabe 2024 trägt CC-BY-NC. |
| Likutei Moharan, gelieferte BRI-Übersetzung | **CC-BY-NC** | Bestehende Attribution und nichtkommerzielle Lizenz im Panel erhalten. |
| DailyZohar | Frei lesbare Studien; Bedingungen können je Angebot oder Download abweichen | Artikel bleiben beim Anbieter verlinkt. Keine pauschale Nachdruckerlaubnis aus kostenloser Lesbarkeit abgeleitet. |

## Vollständigkeit der englischen Sulam-Einführung

`reader/parashah-aids/sulam-introduction.en.json` enthält alle **88 Abschnitte und 196 englischen Absätze**, die die explizit gewählte CC-BY-Ausgabe beim Abruf geliefert hat. Die Originalnummerierung bleibt erhalten. Der Anbieter liefert keinen **separat nummerierten** englischen Absatz für **41:5**. Dieser Platz ist im lokalen Leser sichtbar markiert und mit dem Original verlinkt; kein Text wird ergänzt oder erfunden.

Auch Fußnoteninhalt bleibt erhalten. Nur aktive HTML-Elemente und Attribute werden entfernt. Die Prüfung kontrolliert Editionsname, Lizenz, alle Abschnittsnummern, erklärte Lücken und die Prüfsumme. Es wird keine vollständige eigene hebräische oder automatisch erzeugte Übersetzung hinzugefügt.

Attribution: Rabbi Yehuda Leib HaLevi Ashlag; *The Sefaria Sulam, 2023*; Übersetzer Avi Steinhart; Managing Editor Jason Rappoport; Editor Zev Bannett; Content Editor Barak Hoffman; Copy-editor Suri Brand. Lizenz laut Sefaria: CC-BY.

## Kontrollierter Exportweg

Der aktuelle Publisher in **Zohar-Redaktion**, `tools/zohar.py`, wurde geprüft:

1. `public_files()` versieht alle exportierten Pfade mit `site/`.
2. Der Abgleich vorhandener Dateien beschränkt sich ebenfalls auf `site/`.
3. Löschungen betreffen nur nicht mehr benötigte Dateien innerhalb dieses Bereichs.
4. Der neue Git-Baum verwendet den vorhandenen Baum als `base_tree`.
5. Vor dem Branch-Update wird geprüft, dass der Ausgangs-Commit noch aktuell ist; es erfolgt kein Force-Push.

Damit ersetzt der gegenwärtige Export **nicht das gesamte Repository**. `reader/`, diese Dokumentation, die README und `.github/workflows/publish.yml` bleiben erhalten. Künftige Änderungen am Publisher müssen diese Grenze beibehalten.

Die Veröffentlichung arbeitet anschließend so:

```text
Redaktion → geprüfter Export in site/
GitHub Pages → Kopie nach _site/
reader/parashah_panel.py → Ergänzungen ausschließlich in _site/
GitHub Pages → _site/ veröffentlichen
```

Der Workflow entspricht der gelieferten `zohar-publish.yml`. Die Quelldateien in `site/`, freigegebene Artikel, vollständige Originalquellen, separate Quellenblätter und TXT-Dateien werden durch den Panel-Build nicht verändert. Ein Regressionstest vergleicht alle bestehenden Artikel und Quellenansichten.

## Prüfung und Aktualisierung

```bash
python -m unittest discover -s reader/tests -q
cp -r site _site
python reader/parashah_panel.py --site _site
```

`_site` muss für einen frischen Build leer bzw. entfernt sein. Während des Builds erfolgen keine Sefaria-, DailyZohar- oder KI-Anfragen. Neue reguläre Wochenlektionen erhalten ihr Panel automatisch aus den 54 vorbereiteten Parasha-Datensätzen. Bei einer erneuten Quellenübernahme müssen konkrete Ausgabe, Lizenz, Abschnittsgrenzen und erklärte Lücken erneut geprüft werden.

## Primärquellen

- [Sefaria: neue Zohar-Lernmöglichkeiten, Sulam, Glossar und Mikdash Melekh](https://voices.sefaria.org/sheets/461956)
- [Sefaria: Ausgaben und Lizenzangaben richtig prüfen](https://help.sefaria.org/hc/en-us/articles/18490043237148-How-to-Find-and-Understand-Licensing-or-Copyright-Information)
- [Sefaria: Copyright and Data Use](https://developers.sefaria.org/docs/usage-of-our-name-and-logo)
- [Sefaria: frei digitalisierte ältere Werke](https://www.sefaria.org/digitized-by-sefaria)
- [Sulam – Index-API](https://www.sefaria.org/api/v2/raw/index/Sulam_on_Zohar) · [Ausgaben](https://www.sefaria.org/api/texts/versions/Sulam_on_Zohar)
- [Einführung – Ausgaben-API](https://www.sefaria.org/api/texts/versions/Introduction_to_Sulam_Commentary)
- [Mikdash Melekh – Index-API](https://www.sefaria.org/api/v2/raw/index/Mikdash_Melekh_on_Zohar) · [Ausgaben](https://www.sefaria.org/api/texts/versions/Mikdash_Melekh_on_Zohar)
- [Ketem Paz – Index-API](https://www.sefaria.org/api/v2/raw/index/Ketem_Paz_on_Zohar) · [Ausgaben](https://www.sefaria.org/api/texts/versions/Ketem_Paz_on_Zohar)
- [Ohr HaChammah – Ausgaben-API](https://www.sefaria.org/api/texts/versions/Ohr_HaChammah_on_Zohar)
- [Zohar Chadash – Ausgaben-API](https://www.sefaria.org/api/texts/versions/Zohar_Chadash)
- [Tikkunei Zohar – Ausgaben-API](https://www.sefaria.org/api/texts/versions/Tikkunei_Zohar)
- [DailyZohar: eigene Beschreibung des freien Studienangebots](https://dailyzohar.com/about/)

## Ergänzung 6.12.2026 · Lehrhaus und Rashash-Bibliothek

| Werk / Ausgabe | Nachgewiesene Metadaten | Umsetzung |
|---|---|---|
| Zohar, Englisch: *The Zohar; London, Soncino Press, 1933* | **Public Domain** (Sefaria-Export) | Lokal importiert, nur im geführten Lernen. Absatznummern geprüft gegen die Lektionen; fehlende Soncino-Absätze bleiben leer. |
| Nahar Shalom (R. Shalom Sharabi), Hebräisch | Werk gemeinfrei (1806); Digitalisat aus der Otzaria-Bibliothek ohne eigene Lizenzangabe | Vollständig lokal, mit Commit und SHA-256 der Quelle. Englisch nur nach Freigabe. |
| Siddur HaRashash, Transkriptionen des azara-Projekts | Vom Nutzer zur Einbindung übergeben; Scans bleiben bei azara | Text ohne PDFs, Status der Niqqud-Arbeitsfassung sichtbar. |
| Glossar | Eigene Lesehilfe (KI-gestützt) | Als Erklärung gekennzeichnet, nicht als Übersetzung. |

**Freigabe vom 6.12.2026:** Mario hat die Veröffentlichung der englischen Übersetzungen von Nahar Shalom und dem Siddur HaRashash erteilt, als stehende Freigabe für alle Durchgänge. Sie ist in `reader/lehrhaus/translations/*.en.json` unter `approval` vermerkt. Die Übersetzung ist KI-gestützt und wird auf den Seiten so ausgewiesen. Für andere Texte des Repos gilt weiterhin die bisherige Regel. Einzelne Absätze lassen sich mit `revoke` zurücknehmen, die stehende Freigabe mit `withdraw-all` beenden. Details: [reader/lehrhaus/README.md](../lehrhaus/README.md).
