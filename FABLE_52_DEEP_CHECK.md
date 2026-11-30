# INFINITY EARN – Tiefenprüfung der teilweise umgesetzten Funktionen

Eigenreview durch Claude Fable 5.2. Geprüft wird bereichsweise, was die 86 als „teilweise umgesetzt“ geführten
Funktionen im umgesetzten Teil wirklich leisten. Methode: Durchgang im echten Browser gegen einen lokalen Prüfserver
(`scripts/serve-deepcheck.ts`: frische Test-Datenbank, simulierte Zahlung, Autopilot-Takt alle 2 Sekunden), ergänzt
durch die vorhandenen automatischen Tests. Keine Funktion wird dadurch „produktionsreif“; der Status in der
Funktionsmatrix ändert sich nur, wenn der offene Rest einer Funktion wegfällt.

## Stand

| Bereich | Funktionen | Stand |
|---|---|---|
| M1 Kunde, Auftrag, Abrechnung | 18 | **Durchgang 1 erledigt (16.11.2026)** – 7 im Browser begangen, 11 nur über automatische Tests |
| M0 Grundlagen | 2 | **Durchgang 3 erledigt (16.11.2026)** – 1 im Browser begangen, 1 nur über automatische Tests |
| M2 Produktherstellung | 9 | **Durchgang 2 erledigt (16.11.2026)** – 3 an echten Dateien geprüft, 6 nur über automatische Tests |
| M3 Recht und Freigaben | 6 | **Durchgang 3 erledigt (16.11.2026)** – 5 mit Grenzfällen und im Browser geprüft, 1 nur über automatische Tests |
| M4 Steuerung, Markt, Marketing | 19 | **Durchgang 4 erledigt (16.11.2026)** – 5 mit Grenzfällen und im Browser geprüft, 14 nur über automatische Tests |
| M5 Sichtbarkeit, Vertrauen, Bedienbarkeit | 9 | **Durchgang 5 erledigt (16.11.2026)** – 6 an echten Ausgaben und im Browser geprüft, 3 nur über automatische Tests |
| M6 Dateien, Aufträge, Programme, Reichweite | 23 | **Durchgang 6 erledigt (30.11.2026)** – 9 mit Grenzfällen geprüft (teils in früheren Durchgängen), 14 nur über automatische Tests |

## Durchgang 1 – M1 (16.11.2026)

**Begangener Weg im Browser:** Anfrage mit Excel-Format → Angebot → Annahme mit Rechnungsangaben → Testzahlung →
Herstellung und Lieferung (nach etwa 6 Sekunden im Portal) → Reklamation gesendet → Abnahme bestätigt →
Eigentümer-Anmeldung → Übersicht, Kunden, Aufträge, Produkte, Finanzen, Berichte, Einstellungen, Aktivitäten.

| Nr. | Funktion | Im Browser begangen | Ergebnis |
|---|---|---|---|
| 12 | Kundenservice und Rückgaben | Reklamation über das Portal, erscheint in Übersicht und Kunden | bestanden; Widerruf und Erstattungsfreigabe nicht begangen |
| 16 | Belege und Steuer | Beleg TEST-2026-000001 im Portal und unter Finanzen sichtbar | Link vorhanden; PDF nicht geöffnet, FatturaPA nicht begangen |
| 68 | Lieferplanung | Lieferfrist im Angebot („2 Tage nach Zahlungseingang“), Lieferung über Warteschlange | bestanden |
| 73 | Vorkasse | Herstellung erst nach bestätigter Testzahlung | bestanden |
| 75 | Lizenzen und Zugänge | Signierter Download-Link im Portal | Link vorhanden; Datei nicht heruntergeladen |
| 103 | Machbarkeit vor dem Verkauf | Nur freigegebene Formate wählbar | bestanden |
| 133 | Käufer prüfen | Anfrage führt automatisch zum Angebot | bestanden |
| 35, 38, 39, 40, 59, 60, 79, 80, 122, 123, 137 | Betrugsschutz, Wiederanlauf, Belegarchiv, Gewinnübersicht, Kapazität, Prüfspur, Gewinnschutz, Bankeingang, Kontingente, regulierte Tätigkeiten, Kontaktregeln | nein | nur durch automatische Tests belegt |

### Funde und Reparaturen

| Fund | Schwere | Stand |
|---|---|---|
| Alle Formulare wurden in echten Browsern abgewiesen (Referrer-Policy + Fremdseiten-Schutz) | P1 | behoben (Commit 4a63984), siehe Reparaturprotokoll |
| Angebot zeigte technische Kürzel („xlsx_formulas, formula_injection“) als Lieferkriterien | P3 | behoben – verständliche Namen in DE/IT/EN, auch in der Vertragsbestätigung |
| Angebot zeigte „Gültig gültig bis …“ | P4 | behoben |
| Portal nannte die Excel-Datei „Ihre Kalkulation (CSV)“ | P3 | behoben |
| Feld „Nachricht“ im Anfrageformular ist Pflicht, obwohl die Kalkulation schon alle Angaben enthält | P4 | **offen** – Entscheidung des Eigentümers, ob Pflicht bleiben soll |
| Datumsangaben für Kunden im Format 2026-11-26 statt 26.11.2026 | P4 | **offen** |

Regressionstests: `tests/integration/deepcheck-customer.test.ts`, `tests/security/tenant-isolation.test.ts`.

### Nicht geprüft in diesem Durchgang

- Herunterladen und Öffnen der gelieferten Datei, des Belegs und der Vertragsbestätigung im Browser.
- Fehlgeschlagene und ausstehende Zahlung, Widerruf, Nachtrag, Datenexport.
- Italienische und englische Fassung des ganzen Wegs (nur die Angebotsseite auf Englisch per Test).
- Verwaltungsformulare (Freigaben, Stopps, Entscheidungen) im Browser.
- Staging: dort wurde nur das Berater-Formular im Browser abgeschickt; Zahlungen löse ich auf Staging nicht aus.

## Durchgang 2 – M2 Produktherstellung (16.11.2026)

**Methode:** Alle vier Kalkulationsformate (CSV, Excel, PDF, Paket) mit schwierigen Eingaben hergestellt – Umlaute,
Anführungszeichen, Semikolon, Formel-Anfänge (=, +, -, @), Zeilenumbruch und Tabulator in der Bezeichnung, Höchstbetrag,
griechische und japanische Zeichen, Emoji, 95 Positionen über zwei Seiten – und die Dateien angesehen (PDF als Bild).

| Nr. | Funktion | Geprüft | Ergebnis |
|---|---|---|---|
| 6 | Produktherstellung | alle vier Formate mit harten Eingaben | bestanden nach Reparatur (siehe Funde) |
| 115 | Bearbeitbare Lieferergebnisse | CSV-Inhalt Zeile für Zeile, Excel-Formeln | bestanden; neben CSV gibt es jetzt die Excel-Datei |
| 57 | Liefergarantie | Lieferkriterien im Angebot (jetzt verständlich benannt) | bestanden; Gewährleistungsablauf nicht begangen |
| 36, 44, 46, 55, 77, 154 | Erstattungen/Disputes, Produktionsplanung, Rechtenachweis, Fähigkeitsmatrix, Streitfälle, Stripe-Sandbox | nein | nur durch automatische Tests belegt |

### Funde und Reparaturen

| Fund | Schwere | Stand |
|---|---|---|
| PDF ersetzte nicht darstellbare Zeichen (Griechisch, Japanisch, Emoji) stillschweigend durch „?“; die Abnahme meldete „bestanden“ | P2 | behoben – solche Eingaben werden vor dem Angebot als offener Punkt gemeldet, PDF und Paket lehnen sie ab; Excel und CSV liefern sie unverändert |
| Beträge im deutschen und italienischen PDF mit Punkt statt Komma (45.00 statt 45,00), ohne Tausendertrennung | P3 | behoben – Schreibweise folgt der Dokumentsprache |
| Seitenangabe im italienischen und englischen PDF auf Deutsch („Seite 1 von 2“) | P3 | behoben |
| Bezeichnung mit Zeilenumbruch wurde im PDF mitten in der Position umbrochen | P4 | behoben |
| PDF ist eine einfache Zeilenliste, keine Tabelle mit Spalten | P3 | **offen** – Gestaltung, kein Fehler |
| CSV öffnet sich in deutschem Excel per Doppelklick nicht in Spalten (Komma als Trennzeichen) | P3 | **offen** – in der Anleitung beschrieben; die Excel-Datei ist die Antwort darauf |

PDF und Paket tragen wegen der geänderten Ausgabe die Version 2. Regressionstests: `tests/products/deepcheck-production.test.ts`.

### Nicht geprüft in diesem Durchgang

- Dateien in den echten Programmen geöffnet (Excel, Adobe Reader, LibreOffice) – das PDF wurde nur als Bild angesehen.
- Warenwirtschaft, Windows-Programm und KI-Texte (eigene Produktarten mit eigenen Prüfungen).
- Erstattung, Dispute und Stripe-Sandbox im Browser.

## Durchgang 3 – M3 Recht und Freigaben, M0 Grundlagen (16.11.2026)

**Methode:** Annahme eines Angebots mit 17 Grenzfällen angegriffen (Länder außerhalb der EU, falsche Ländercodes,
Verbraucher ohne Zustimmungen, unbekannter Käufertyp, fehlende Angaben, falscher Link, unsinnige USt-ID, doppelte
Annahme). Im Browser: Annahme als Verbraucher ohne Zustimmung, Rückweg zum Angebot, Demo der Warenwirtschaft,
Live-Freigabe ohne Nachweis in der Verwaltung.

| Nr. | Funktion | Geprüft | Ergebnis |
|---|---|---|---|
| 17 | Rechtliche Absicherung | Verbraucherverzicht, Käufertyp, Live-Freigaben | bestanden nach Reparatur (Käufertyp) |
| 30 | Verkauf in mehreren Ländern | US, CH, GB abgelehnt; DE, IT angenommen; Kleinschreibung und Leerzeichen toleriert | bestanden |
| 42 | Vertragsabschluss | Annahme nur mit Link und Zustimmung; doppelte Annahme erzeugt keinen zweiten Auftrag | bestanden; Vertrags-PDF nicht geöffnet |
| 100 | Meilensteine | Freigabe LA-07 ohne Nachweis im Browser versucht: abgelehnt, weiter 0 von 12 | bestanden |
| 152 | Produkt ausprobieren | Demo der Warenwirtschaft im Browser geladen, keine Skriptfehler | geladen; Funktionen der Demo nicht einzeln bedient |
| 85 | Ehrliche Werbeaussagen | Ansicht „Echte Daten“ in Durchgang 1 ohne Testzahlen | bestanden |
| 69, 96 | Steuer- und Länderprüfung, Barrierefreiheit | nein | nur durch automatische Tests belegt |

### Funde und Reparaturen

| Fund | Schwere | Stand |
|---|---|---|
| Ein fehlender oder unbekannter Käufertyp galt stillschweigend als „Unternehmen“ – der Verbraucherverzicht wurde dann nicht verlangt | P2 | behoben – solche Annahmen werden abgelehnt |
| USt-ID wurde ungeprüft gespeichert (auch „<script>“) und wäre so auf Vertragsbestätigung und Beleg gelandet | P3 | behoben – Formatprüfung; die Gültigkeit bei der Behörde wird weiterhin nicht geprüft |
| Abgelehnte Annahme zeigte dem Kunden interne Kürzel („BUYER_DATA_INVALID“, „MARKET_NOT_ALLOWED“) ohne Rückweg | P3 | behoben – verständliche Meldungen in DE/IT/EN mit Link zurück zum Angebot |
| Verwaltung zeigt bei Fehlern das Kürzel vor der Meldung („EVIDENCE_REQUIRED: …“) | P4 | **offen** – nur für den Eigentümer sichtbar |
| Wer als Verbraucher „Unternehmen“ auswählt, umgeht den Verzicht | – | **kein Softwarefehler** – nur rechtlich zu lösen (Bedingungen, LA-07) |

Regressionstests: `tests/integration/deepcheck-legal.test.ts`.

### Nicht geprüft in diesem Durchgang

- Steuervorschläge für den Sitz Italien und die FatturaPA im Browser.
- Barrierefreiheit mit Tastatur und Screenreader.
- Die Bedienung der Warenwirtschafts-Demo im Einzelnen.

## Durchgang 4 – M4 Steuerung, Markt, Marketing (16.11.2026)

**Methode:** Produktberater mit 18 frei formulierten Wünschen in drei Sprachen befragt (mehrere Positionen in einem
Satz, Tausenderpunkte, negative Mengen, Rabatte, Rechts- und Steuerwünsche, Unsinn, eingeschleuste Anweisungen).
Bewertungen mit 9 Grenzfällen angegriffen (vor Zahlung, vor Lieferung, ungültige Sterne, fremder Auftrag, zweite
Bewertung, Veröffentlichung ohne Freigabe). Tagesbericht ohne Anmeldung abgerufen. Berater im Browser bedient.

| Nr. | Funktion | Geprüft | Ergebnis |
|---|---|---|---|
| 5 | Angebot und Verhandlung | Berater mit 18 Wünschen | bestanden nach Reparatur (siehe Funde) |
| 136 | Lösung sofort zeigen | Berater im Browser, ehrliche Ablehnung | bestanden nach Reparatur |
| 34 | Vertrauen und echte Bewertungen | 9 Grenzfälle | bestanden – keine Bewertung vor Lieferung, eine je Auftrag, nichts öffentlich ohne Freigabe |
| 47 | Kundenerfolg | Abnahme und Reklamation im Browser (Durchgang 1) | bestanden; Nachbesserung und Erstattung nicht begangen |
| 1 | Tagessteuerung | Tagesbericht nur mit Anmeldung; Takt im Prüfserver; Stopp-Schalter per Test | bestanden; Stopp-Schalter nicht im Browser betätigt |
| 2, 4, 13, 14, 21, 33, 51, 58, 61, 62, 95, 101, 131, 134 | Marktbeobachtung, Kundengewinnung, Auswertungen, Ausschreibungen, Folgeaufträge | nein | nur durch automatische Tests belegt; die Auswertungsseiten wurden in Durchgang 1 mit einem einzigen Auftrag ohne Darstellungsfehler geöffnet |

### Funde und Reparaturen

| Fund | Schwere | Stand |
|---|---|---|
| Berater kombinierte bei mehreren Positionen in einem Satz falsche Zahlen („10 Std Montage zu 45,- und 3 Rollen Kabel für je 12.50“ wurde zu 10 × 12,50) oder ließ Positionen weg | P2 | behoben – Positionen werden getrennt; eine Position entsteht nur bei genau einer Menge und einem Preis |
| Mehrdeutige Angaben wurden geraten oder stillschweigend verworfen | P3 | behoben – sie werden dem Kunden wörtlich zur Prüfung genannt |
| Rechts- und Steuerwünsche („Vertrag“, „Steuererklärung“) wurden nicht abgelehnt | P2 | behoben – ehrliche Ablehnung mit Verweis auf Kanzlei, in drei Sprachen |
| „Excel“ führte zur CSV-Datei, obwohl es die Excel-Datei mit Formeln gibt | P3 | behoben |
| Tausenderpunkte („1.234,56“), englische Schreibweise („1,250.50“) und Einzahl-Einheiten („1 Stunde“) wurden nicht verstanden | P3 | behoben |
| Einleitungen landeten in der Bezeichnung („Kalkulation für Montage,“) | P4 | behoben |

Der Berater bleibt regelbasiert: Er versteht Mengen, Preise, Aufschlag und Format in üblichen Formulierungen, keine
beliebige freie Sprache. Regressionstests: `tests/integration/deepcheck-advisor.test.ts`.

### Nicht geprüft in diesem Durchgang

- Abruf echter Ausschreibungen von TED (läuft nur gegen Testdaten; kein Zugriff auf den echten Dienst in dieser Prüfung).
- Auswertungen mit vielen Aufträgen (Trichter, Preisspannen, Herkunft) – nur mit einem Auftrag angesehen.
- Postausgang: Es wird ohnehin nichts versendet, weil kein E-Mail-Dienst eingerichtet ist.
- Stopp-Schalter und Folgeangebote im Browser.

## Durchgang 5 – M5 Sichtbarkeit, Vertrauen, Bedienbarkeit (16.11.2026)

**Methode:** robots.txt, Sitemap, maschinenlesbaren Katalog und Vertrauenspass des laufenden Prüfservers gelesen und
auf Stimmigkeit geprüft. Acht öffentliche Seiten im Browser bei 320 px Breite auf Überlauf und zu kleine Schaltflächen
untersucht. Seite „Vertrauen & Fakten“ gelesen. Echtheitsprüfung mit unbekannten und unsinnigen Prüfsummen aufgerufen.

| Nr. | Funktion | Geprüft | Ergebnis |
|---|---|---|---|
| 146 | Google-Sichtbarkeit | robots.txt, Sitemap, jede Sitemap-Adresse abgerufen | bestanden nach Reparatur (robots.txt) |
| 150 | Auffindbar für Suche und KI | Katalog und Vertrauenspass gelesen | bestanden nach Reparatur (nur Bestellbares, Namen) |
| 118, 153 | Vertrauensbereich, Vertrauenszentrum | Seite gelesen: Anbieter „nicht verifiziert“, 0 von 12, keine Testbewertungen | bestanden nach Reparatur (Produktliste) |
| 83 | Bedienbarkeit testen | 8 Seiten bei 320 px im Browser | kein Überlauf, keine zu kleinen Schaltflächen; siehe offenen Punkt |
| 93 | Produktpakete | Paket in Durchgang 2 hergestellt und geöffnet | bestanden |
| 82, 87, 106 | Wiederverwendbare Bausteine, Produktlebenszyklus, Risikohinweise | nein | nur durch automatische Tests belegt |

### Funde und Reparaturen

| Fund | Schwere | Stand |
|---|---|---|
| Katalog, Vertrauenspass und Vertrauensseite nannten eine erlaubte, aber noch nicht mit Preis freigegebene Produktart als Produkt | P2 | behoben – gelistet wird nur, was wirklich bestellbar ist. Auf Staging trat der Fall nicht auf, weil die Warenwirtschaft dort in der Eigentümer-Policy fehlt |
| Solche Produktarten erschienen nur mit ihrer Kennung („mini-ww“) statt mit Namen | P3 | behoben |
| robots.txt sperrte `/api/` vollständig und damit den Katalog, der gefunden werden soll | P3 | behoben – Katalog erlaubt; zusätzlich Zahlungsseiten, Downloads und Statuslinks gesperrt |
| Auf der Startseite liegt der Sprachumschalter am Handy weit rechts im wischbaren Menü | P4 | **offen** – erreichbar, aber leicht zu übersehen |

Regressionstests: `tests/integration/deepcheck-visibility.test.ts`.

### Nicht geprüft in diesem Durchgang

- Ob Suchmaschinen die Seiten tatsächlich aufnehmen – im Testbetrieb sind sie bewusst gesperrt (noindex).
- Bedienung nur mit Tastatur und mit Screenreader; Breiten zwischen 320 und 1440 px nur an den Rändern.
- Verwaltungsseiten bei schmaler Breite.

## Durchgang 6 – M6 Dateien, Aufträge, Programme, Reichweite (30.11.2026)

**Methode:** Upload-Prüfung für Kundendateien mit 24 getarnten und riskanten Dateien angegriffen. Auftragsanalyse mit
zehn Kundentexten befragt, darunter unzulässige Wünsche. Download-Berechtigung im Quelltext nachvollzogen. Mehrere
Funktionen dieses Bereichs waren schon in früheren Durchgängen geprüft und sind hier nur zugeordnet.

| Nr. | Funktion | Geprüft | Ergebnis |
|---|---|---|---|
| 161 | Kundendateien und Zugänge | 24 Dateien gegen die Upload-Prüfung | bestanden nach Reparatur (siehe Funde) |
| 156 | Auftragsanforderung verstehen | zehn Kundentexte | bestanden nach Reparatur (siehe Funde) |
| 165 | Übergabe und Rechte | Download nur mit Schlüssel des Kunden, bestätigter Zahlung und stimmiger Prüfsumme (Quelltext und vorhandene Tests) | bestanden; Datei nicht im Browser heruntergeladen |
| 29, 105, 159 | Produktkombinationen, konfigurierbare Produkte, Office-Produktion | in Durchgang 2 an echten Dateien | bestanden nach Reparatur dort |
| 71, 125 | Katalog, Vertrauenspass | in Durchgang 5 | bestanden nach Reparatur dort |
| 157 | Programme mit Installer | Installationstest lokal dreimal und in der CI; Wiederholung beim Schreiben ergänzt (16.11.) | bestanden |
| 50, 128, 132, 135, 138, 139, 140, 147, 148, 149, 151, 155, 158, 164 | Portfolio, Altlasten-Bericht, Zeitpunkt, Bedarfsseiten, Antwort-Warteschlange, Partner, erste Kunden, Suchabsicht, Ratgeber, Verbreitung, Landingpage, Funnel, Testlabor, Abnahme | nein | nur durch automatische Tests belegt |

### Funde und Reparaturen

| Fund | Schwere | Stand |
|---|---|---|
| Upload nahm PDFs mit getarnten Skript-Befehlen an („/J#61vaScript“, „/L#61unch“) | P2 | behoben – die #xx-Schreibweise wird vor der Prüfung aufgelöst |
| Upload nahm PDFs mit Formularversand, XFA-Formularen, Datenimport und eingebetteten Medien an | P3 | behoben |
| Upload nahm Office-Dateien mit eingebetteten Objekten, Steuerelementen und Verknüpfungen zu fremden Dateien an | P2 | behoben |
| Auftragsanalyse meldete bei Excel-Wünschen „nur CSV/PDF“, obwohl es die Excel-Datei gibt | P3 | behoben – ordnet der Excel-Kalkulation zu |
| Unzulässige Wünsche (Zugangsdaten ausspähen, heimliche Überwachung, gefälschte Bewertungen, Kopierschutz umgehen, Steuererklärung, Nachbau fremder Markenprodukte) landeten ohne Warnhinweis in der Prüfliste | P2 | behoben – gesperrt, mit Grund für den Eigentümer |
| Texte für den Webshop werden keiner Produktart zugeordnet, obwohl es „KI-Texte“ gibt | P4 | **offen** – die Produktart ist ohnehin nicht bestellbar (Abo-Token fehlt) |
| Eine Artikelnummer aus 32 Hex-Zeichen in einer CSV-Datei wird als Zugangsdaten abgelehnt | P4 | **offen** – bewusst streng; Fehlalarm möglich |

Regressionstests: `tests/integration/deepcheck-intake.test.ts`.

### Grenzen der Upload-Prüfung

- PDFs können Inhalte in komprimierten Objektströmen verbergen; die Prüfung liest nur den unkomprimierten Teil.
- Die Wortlisten für unzulässige Wünsche erkennen übliche Formulierungen, keine beliebige Umschreibung. Die Sperre
  ersetzt nicht die Prüfung durch den Eigentümer – unklare Anfragen bleiben in seiner Prüfliste.

### Nicht geprüft in diesem Durchgang

- Hochladen einer Datei über das Portal im Browser (nur die Prüfung selbst).
- Partner- und Empfehlungsprovisionen, Funnel und Auswertungen mit vielen Aufträgen.
- Windows 10.

## Gesamtstand der Tiefenprüfung (30.11.2026)

Alle sieben Bereiche sind einmal durchlaufen. Von 86 teilweise umgesetzten Funktionen wurden 36 mit Grenzfällen,
an echten Dateien oder im Browser geprüft; 50 sind weiterhin nur durch automatische Tests belegt. Keine Funktion ist
dadurch „produktionsreif“ geworden: Dafür fehlen die zwölf Live-Freigaben und die jeweils offenen Reste.
