import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseArgs, partitaIvaValid, upsertVars } from '../../scripts/seller-setup.ts';

/** Anbieterangaben: nur in der nicht eingecheckten Einstellungsdatei, mit Prüfziffer der Partita IVA. */
test('Partita IVA: Prüfziffer wird geprüft', () => {
  assert.equal(partitaIvaValid('12345678903'), true, 'bekanntes Beispiel mit gültiger Prüfziffer');
  assert.equal(partitaIvaValid('12345678901'), false);
  assert.equal(partitaIvaValid('1234567890'), false, 'zu kurz');
  assert.equal(partitaIvaValid('IT12345678903'), false, 'ohne Länderkürzel');
});

test('Vorhandene Zeilen werden ersetzt, neue angehängt, alles andere bleibt', () => {
  const out = upsertVars('A=1\n# Kommentar\nSELLER_NAME=alt\nB=2\n', { SELLER_NAME: 'Neu GmbH', SELLER_CITY: 'Rom' });
  assert.equal(out, 'A=1\n# Kommentar\nSELLER_NAME=Neu GmbH\nB=2\nSELLER_CITY=Rom\n');
  assert.equal(upsertVars('', { SELLER_COUNTRY: 'IT' }), 'SELLER_COUNTRY=IT\n');
  assert.equal(upsertVars('A=1\r\nSELLER_COUNTRY=DE\r\n', { SELLER_COUNTRY: 'IT' }), 'A=1\nSELLER_COUNTRY=IT\n');
});

test('Eingaben: nur bekannte Schlüssel, keine Zeilenumbrüche, gültige Kennungen; „verifiziert“ lässt sich hier nicht setzen', () => {
  assert.deepEqual(parseArgs(['SELLER_NAME=Muster Srl', 'SELLER_COUNTRY=IT', 'SELLER_TAX_ID=12345678903', 'SELLER_PROVINCE=AG']).errors, []);
  assert.match(parseArgs(['OWNER_BUSINESS_STATUS=VERIFIED']).errors.join(' '), /Unbekannter Schlüssel/);
  assert.match(parseArgs(['SELLER_REGIME=RF19']).errors.join(' '), /Unbekannter Schlüssel/);
  assert.match(parseArgs(['SELLER_COUNTRY=IT', 'SELLER_TAX_ID=12345678901']).errors.join(' '), /Prüfziffer/);
  assert.match(parseArgs(['SELLER_NAME=']).errors.join(' '), /Wert fehlt/);
  assert.match(parseArgs(['SELLER_NAME=a\nOWNER_BUSINESS_STATUS=VERIFIED']).errors.join(' '), /Zeilenumbruch/);
  assert.match(parseArgs(['SELLER_COUNTRY=Italien']).errors.join(' '), /Ländercode/);
});
