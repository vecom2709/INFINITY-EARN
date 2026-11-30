/**
 * Trägt die Anbieterangaben (Name, Anschrift, Partita IVA …) in .dev.vars ein – die Datei wird nie eingecheckt und
 * ihr Inhalt nie angezeigt. Das Repository ist öffentlich; deshalb stehen diese Angaben nicht im Quelltext.
 * Die Staging-Auslieferung überträgt sie anschließend als geschützte Einstellungen.
 *
 *   node scripts/seller-setup.ts SELLER_NAME="…" SELLER_ADDRESS="…" SELLER_TAX_ID=… SELLER_COUNTRY=IT \
 *        SELLER_POSTCODE=… SELLER_CITY=… SELLER_PROVINCE=..
 *
 * Bewusst NICHT gesetzt werden hier: OWNER_BUSINESS_STATUS (die Bestätigung „verifiziert“ ist Sache des Eigentümers,
 * Live-Freigabe LA-02), SELLER_REGIME (Steuerregime, LA-06) und SELLER_FISCAL_CODE.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export const SELLER_KEYS = ['SELLER_NAME', 'SELLER_ADDRESS', 'SELLER_TAX_ID', 'SELLER_COUNTRY', 'SELLER_POSTCODE', 'SELLER_CITY', 'SELLER_PROVINCE'] as const;

/** Prüfziffer der italienischen Partita IVA (11 Ziffern). */
export function partitaIvaValid(raw: string): boolean {
  if (!/^\d{11}$/.test(raw)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const d = Number(raw[i]);
    if (i % 2 === 0) sum += d;
    else sum += d * 2 > 9 ? d * 2 - 9 : d * 2;
  }
  return (10 - (sum % 10)) % 10 === Number(raw[10]);
}

/** Ersetzt vorhandene Zeilen der genannten Schlüssel und hängt neue an; alle übrigen Zeilen bleiben unverändert. */
export function upsertVars(content: string, values: Record<string, string>): string {
  const lines = content.split(/\r?\n/);
  const seen = new Set<string>();
  const out = lines.map((l) => {
    const key = l.includes('=') && !l.startsWith('#') ? l.slice(0, l.indexOf('=')) : null;
    if (key && key in values) {
      seen.add(key);
      return `${key}=${values[key]}`;
    }
    return l;
  });
  while (out.length && out[out.length - 1] === '') out.pop();
  for (const [k, v] of Object.entries(values)) if (!seen.has(k)) out.push(`${k}=${v}`);
  return `${out.join('\n')}\n`;
}

export function parseArgs(args: string[]): { values: Record<string, string>; errors: string[] } {
  const values: Record<string, string> = {};
  const errors: string[] = [];
  for (const a of args) {
    const i = a.indexOf('=');
    const key = i > 0 ? a.slice(0, i) : a;
    const value = i > 0 ? a.slice(i + 1).trim() : '';
    if (!(SELLER_KEYS as readonly string[]).includes(key)) errors.push(`Unbekannter Schlüssel: ${key}`);
    else if (!value || /[\r\n]/.test(value)) errors.push(`${key}: Wert fehlt oder enthält einen Zeilenumbruch`);
    else values[key] = value;
  }
  if (values.SELLER_COUNTRY === 'IT' && values.SELLER_TAX_ID && !partitaIvaValid(values.SELLER_TAX_ID)) errors.push('SELLER_TAX_ID: Prüfziffer der Partita IVA stimmt nicht (11 Ziffern erwartet)');
  if (values.SELLER_COUNTRY && !/^[A-Z]{2}$/.test(values.SELLER_COUNTRY)) errors.push('SELLER_COUNTRY: zweistelliger Ländercode erwartet');
  if (values.SELLER_PROVINCE && !/^[A-Z]{2}$/.test(values.SELLER_PROVINCE)) errors.push('SELLER_PROVINCE: zweistelliges Kürzel erwartet');
  return { values, errors };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/seller-setup.ts')) {
  const { values, errors } = parseArgs(process.argv.slice(2));
  if (errors.length || Object.keys(values).length === 0) {
    console.error(errors.length ? errors.join('\n') : 'Keine Angaben übergeben.');
    process.exit(1);
  }
  const before = existsSync('.dev.vars') ? readFileSync('.dev.vars', 'utf8') : '';
  writeFileSync('.dev.vars', upsertVars(before, values), { mode: 0o600 });
  console.log(`Anbieterangaben gespeichert (${Object.keys(values).join(', ')}) – Werte nicht angezeigt. Nicht gesetzt: OWNER_BUSINESS_STATUS, SELLER_REGIME, SELLER_FISCAL_CODE.`);
}
