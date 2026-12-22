import { describe, expect, it } from 'vitest';
import { filterMachines, fold, techOf, techOptions } from '../src/core/menuFilter';

const mk = (id, name, model, desc = '') => ({ id, t: () => ({ meta: '', name, model, desc, specs: ['12 otáčok'] }) });
const LIST = [
  mk('sustruh', 'Konvenčný hrotový sústruh', 'TOS SN / VDF'),
  mk('freza', 'Univerzálna konzolová fréza', 'TOS FA 3 B', 'Frézovanie hranola'),
  mk('bruska', 'Rovinná brúska', 'BPH 20'),
  mk('bn', 'Nástrojárska brúska', 'BN 102 B'),
];
const ids = (o) => filterMachines(LIST, o).map((m) => m.id);

describe('hľadanie v menu strojov', () => {
  it('nezáleží na diakritike a veľkosti písmen', () => {
    expect(fold('Sústruh ŽĽAB')).toBe('sustruh zlab');
    expect(ids({ q: 'SUSTRUH' })).toEqual(['sustruh']);
  });
  it('musia sedieť všetky slová, aj model a popis', () => {
    expect(ids({ q: 'tos 3' })).toEqual(['freza']);
    expect(ids({ q: 'hranola' })).toEqual(['freza']);
    expect(ids({ q: 'tos bruska' })).toEqual([]);
  });
  it('filter technológie sa spája s hľadaním', () => {
    expect(ids({ tech: 'grind' })).toEqual(['bruska', 'bn']);
    expect(ids({ tech: 'grind', q: '102' })).toEqual(['bn']);
    expect(ids({})).toHaveLength(4);
  });
  it('ponúkne len technológie zo zoznamu s počtom strojov', () => {
    expect(techOptions(LIST).map(([k, , n]) => [k, n])).toEqual([
      ['turn', 1],
      ['mill', 1],
      ['grind', 2],
    ]);
  });
  it('každý druh stroja má svoju technológiu', () => {
    for (const id of 'karusel hermle radialka zobrazacka pasovka buchar mag agie amada prismo navarovacka kuka mcv'.split(
      ' ',
    ))
      expect(techOf(id), id).toBeTruthy();
  });
});
