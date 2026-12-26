import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { fixSource, french, sources } from '../outils/typographie.mts';

const show = (text: string) => text.replace(/\u00a0/g, '~');

it('keeps French punctuation and numbers on the same line', () => {
  expect(show(french('Déjà la boîte ?'))).toBe('Déjà la boîte~?');
  expect(show(french('Un thème : « Zellige » !'))).toBe('Un thème~: «~Zellige~»~!');
  expect(show(french('en 2 à 4 jours'))).toBe('en 2~à~4~jours');
  expect(show(french('2 500 briques, 40 × 40 cm, dès 14 ans'))).toBe('2~500~briques, 40~×~40~cm, dès 14~ans');
});
it('leaves code alone', () => {
  for (const text of ['UPDATE kits SET stock = ? WHERE id = ?', '(max-width: 760px) 190vw', 'M0 0h11v11H0z', 'https://api.konnect.network']) {
    expect(french(text)).toBe(text);
  }
});
it('is applied everywhere (otherwise, run: npm run typo)', () => {
  const late = [...sources('src')].filter((path) => {
    const text = readFileSync(path, 'utf8');
    return fixSource(path, text) !== text;
  });
  expect(late).toEqual([]);
});
