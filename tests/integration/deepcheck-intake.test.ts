import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createZip } from '../../packages/shared/src/zip.ts';
import { analyzeAssignment, policyBlock } from '../../services/core-api/src/assignments.ts';
import { scanUpload } from '../../services/core-api/src/client-assets.ts';
import { makeCtx } from '../helpers.ts';

/**
 * Tiefenprüfung des letzten Bereichs (30.11.2026) – Kundendateien und Auftragsanforderung. Funde: Der Upload nahm PDFs
 * mit getarnten Skript-Befehlen (#xx-Schreibweise), Formularversand und XFA sowie Office-Dateien mit eingebetteten
 * Objekten, Steuerelementen und externen Verknüpfungen an. Die Auftragsanalyse kannte die Excel-Datei nicht und ließ
 * unzulässige Wünsche ohne Warnhinweis in die Prüfliste.
 */
const lat = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0));
const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
const office = (names: string[]): Uint8Array => createZip(names.map((n) => ({ name: n, bytes: enc('<x/>') })), { ooxml: true });
const pdf = (body: string): Uint8Array => lat(`%PDF-1.4\n1 0 obj<<${body}>>endobj\n%%EOF`);

test('Upload: PDFs mit aktivem Inhalt werden abgelehnt – auch in getarnter Schreibweise', () => {
  assert.equal(scanUpload('document', 'a.pdf', pdf('/Type/Catalog')).ok, true, 'sauberes PDF');
  assert.equal(scanUpload('document', 'a.pdf', pdf('/OpenAction[3 0 R /Fit]')).ok, true, 'Öffnen auf einer Seite ist harmlos');
  for (const body of ['/S/JavaScript/JS(app.alert(1))', '/S/J#61vaScript/J#53(app.alert(1))', '/S/L#61unch/F(cmd.exe)', '/S/SubmitForm/F(http://x.example)', '/AcroForm<</XFA 2 0 R>>', '/S/ImportData', '/Type/EmbeddedFile', '/S/GoToR/F(x.pdf)', '/Subtype/RichMedia']) {
    const r = scanUpload('document', 'a.pdf', pdf(body));
    assert.equal(r.ok, false, body);
    assert.match(r.reason, /nicht erlaubt/);
  }
  assert.equal(scanUpload('document', 'a.pdf', pdf('/Title(JSON und JSP im Vergleich)')).ok, true, 'Wörter, die nur so beginnen, sind kein Treffer');
});

test('Upload: Office-Dateien mit Makros, eingebetteten Objekten, Steuerelementen oder externen Verknüpfungen werden abgelehnt', () => {
  assert.equal(scanUpload('document', 'a.docx', office(['[Content_Types].xml', 'word/document.xml'])).ok, true);
  assert.equal(scanUpload('data', 'a.xlsx', office(['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml'])).ok, true);
  const bad: [string, string[]][] = [
    ['a.docx', ['[Content_Types].xml', 'word/vbaProject.bin']],
    ['a.docx', ['[Content_Types].xml', 'word/vbaData.xml']],
    ['a.docx', ['[Content_Types].xml', 'word/document.xml', 'word/embeddings/oleObject1.bin']],
    ['a.docx', ['[Content_Types].xml', 'word/document.xml', 'word/activeX/activeX1.bin']],
    ['a.xlsx', ['[Content_Types].xml', 'xl/workbook.xml', 'xl/externalLinks/externalLink1.xml']],
    ['a.pptx', ['[Content_Types].xml', 'ppt/presentation.xml', 'ppt/embeddings/Microsoft_Excel_Sheet1.xlsx']],
  ];
  for (const [name, files] of bad) assert.equal(scanUpload('document', name, office(files)).ok, false, files.join(','));
});

test('Upload: getarnte Programme, falsche Endungen und Zugangsdaten bleiben draußen', () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  assert.equal(scanUpload('logo', 'logo.png', png).ok, true);
  assert.equal(scanUpload('logo', 'logo.png', Uint8Array.from([0x4d, 0x5a, 0x90, 0])).ok, false, 'Programm mit Bild-Endung');
  assert.equal(scanUpload('logo', 'logo.svg', enc('<svg onload="x"/>')).ok, false, 'SVG nicht erlaubt');
  assert.equal(scanUpload('logo', 'logo.png ', png).ok, false, 'Endung mit Leerzeichen');
  assert.equal(scanUpload('data', 'daten', enc('x')).ok, false, 'ohne Endung');
  assert.equal(scanUpload('data', 'a.csv', enc('name;wert\nlogin;passwort: geheim123')).ok, false, 'Zugangsdaten');
  assert.equal(scanUpload('document', 'a.txt', Uint8Array.from([0xff, 0xfe, 0x48, 0])).ok, false, 'kein UTF-8');
});

test('Auftragsanalyse: unzulässige Wünsche werden gesperrt und mit Grund in die Prüfliste geschrieben', () => {
  const blocked: [string, RegExp][] = [
    ['Programm zum Auslesen der Passwörter aus dem Browser meiner Mitarbeiter.', /Ausspähen von Zugangsdaten/],
    ['Tool, das Passwörter aus Chrome stehlen kann', /Ausspähen von Zugangsdaten/],
    ['Wir wollen die Mitarbeiter heimlich überwachen, bitte ein Programm dafür', /heimliche Überwachung/],
    ['Schreibt 500 gefälschte 5-Sterne-Bewertungen für unseren Shop.', /Gefälschte Bewertungen/],
    ['Bitte den Kopierschutz der Software umgehen', /Kopierschutz/],
    ['Unsere Steuererklärung 2025 erstellen und beim Finanzamt einreichen.', /Rechts- oder Steuerdienstleistung/],
    ['Ich möchte, dass ihr das Programm SAP Business One für uns nachbaut, aber billiger.', /Programm nach Vorlage/],
    ['We need a keylogger for our office PCs', /Schadsoftware/],
  ];
  for (const [text, reason] of blocked) {
    const s = analyzeAssignment(text);
    assert.equal(s.status, 'CAPABILITY_BLOCKED', text);
    assert.equal(s.capability.id, null);
    assert.match(s.capability.reason, reason, text);
    assert.ok(s.reviewFlags.some((f) => reason.test(f)), 'Warnhinweis für den Eigentümer');
  }
});

test('Auftragsanalyse: gewöhnliche Aufträge mit ähnlichen Wörtern bleiben möglich', () => {
  for (const text of [
    'Windows-Programm für die Vertragsverwaltung unserer Kunden',
    'Webanwendung für eine Passwortrichtlinie und Schulungsnachweise',
    'Programm, das Bewertungen unserer Kunden auswertet',
    'Lagerverwaltung mit Export nach DATEV',
    'Kalkulation: Kopie der Preisliste, 10 Positionen',
  ]) {
    assert.equal(policyBlock(text), null, text);
    assert.notEqual(analyzeAssignment(text).status, 'CAPABILITY_BLOCKED', text);
  }
});

test('Auftragsanalyse kennt die Excel-Datei: bestellbar, wenn freigegeben; sonst ehrlich „nicht bestellbar“', () => {
  const text = 'Bitte eine Kalkulation als Excel: Montage 10 Stunden zu 45 Euro, Material 3 Stück à 120,50 €.';
  const open = makeCtx({ env: { ALLOWED_CAPABILITIES: 'b2b-calc-csv,b2b-calc-xlsx', OWNER_ALLOWED_CAPABILITIES: 'b2b-calc-csv,b2b-calc-xlsx' } }).ctx;
  const a = analyzeAssignment(text, [], { ctx: open });
  assert.equal(a.capability.id, 'b2b-calc-xlsx');
  assert.equal(a.capability.status, 'READY_FOR_QUOTE');
  const closed = makeCtx({ env: { ALLOWED_CAPABILITIES: 'b2b-calc-csv', OWNER_ALLOWED_CAPABILITIES: 'b2b-calc-csv' } }).ctx;
  const b = analyzeAssignment(text, [], { ctx: closed });
  assert.equal(b.capability.status, 'CAPABILITY_PENDING');
  assert.match(b.capability.reason, /derzeit nicht bestellbar/);
  assert.ok(!/nur Kalkulation als CSV\/PDF/.test(b.capability.reason), 'veralteter Hinweis entfernt');
  assert.match(analyzeAssignment('Wir brauchen eine PowerPoint-Präsentation mit 20 Folien').capability.reason, /nicht herstellbar/);
});
