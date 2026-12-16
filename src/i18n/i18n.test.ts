import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KNOWN_ERROR_CODES, KNOWN_FAILURE_CODES } from '@/api/errors';
import ar from './locales/ar.json';
import en from './locales/en.json';
import fr from './locales/fr.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else Object.assign(out, flatten(value, path));
  }
  return out;
}

const locales = { fr: flatten(fr), en: flatten(en), ar: flatten(ar) };
const variables = (s: string) => [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort();

describe('i18n completeness', () => {
  const reference = Object.keys(locales.fr).sort();

  it.each(['en', 'ar'] as const)('%s has exactly the same keys as fr', (lang) => {
    expect(Object.keys(locales[lang]).sort()).toEqual(reference);
  });

  it.each(['fr', 'en', 'ar'] as const)('%s has no empty strings', (lang) => {
    const empty = Object.entries(locales[lang]).filter(([, v]) => v.trim() === '');
    expect(empty).toEqual([]);
  });

  it.each(['en', 'ar'] as const)('%s uses the same interpolation variables as fr', (lang) => {
    for (const key of reference) {
      expect({ key, vars: variables(locales[lang][key] ?? '') }).toEqual({ key, vars: variables(locales.fr[key] ?? '') });
    }
  });

  it('has a message for every known API error and payment failure code', () => {
    for (const code of KNOWN_ERROR_CODES) expect(locales.fr).toHaveProperty([`errors.${code}`]);
    for (const code of KNOWN_FAILURE_CODES) expect(locales.fr).toHaveProperty([`payment.failure.${code}`]);
    expect(locales.fr).toHaveProperty(['errors.generic']);
    expect(locales.fr).toHaveProperty(['payment.failure.generic']);
  });

  it('defines every static key used in the source code', () => {
    const root = join(process.cwd(), 'src'); // vitest runs from the project root
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) files.push(full);
      }
    };
    walk(root);
    const missing: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) {
        const key = match[1] as string;
        if (!(key in locales.fr)) missing.push(`${key} (${file.slice(root.length)})`);
      }
    }
    expect(missing).toEqual([]);
  });
});
