// Hľadanie a filter technológií v menu strojov (bez Reactu, testuje sa samostatne).
import { L } from './i18n';
import { machineKind } from './machineKinds';

// skupiny technológií: [id, názov, druhy strojov z machineKinds]
export const TECH = () => [
  ['turn', L('Sústruženie', 'Turning'), ['turn']],
  ['mill', L('Frézovanie', 'Milling'), ['mill', 'cncmill']],
  ['drill', L('Vŕtanie', 'Drilling'), ['drill']],
  ['grind', L('Brúsenie', 'Grinding'), ['grind']],
  ['shape', L('Obrážanie', 'Shaping'), ['shape']],
  ['saw', L('Pílenie', 'Sawing'), ['saw']],
  ['form', L('Tvárnenie a strihanie', 'Forming and shearing'), ['form']],
  ['weld', L('Zváranie', 'Welding'), ['weld']],
  ['edm', L('Elektroerózia a laser', 'EDM and laser'), ['edm', 'laser']],
  ['cmm', L('Meranie', 'Metrology'), ['cmm']],
];
// bez diakritiky a veľkých písmen: „sustruh“ nájde „Sústruh“
export const fold = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const techOf = (id) => TECH().find(([, , kinds]) => kinds.includes(machineKind(id)))?.[0];
// len technológie, ktoré sa v zozname naozaj vyskytujú, s počtom strojov
export const techOptions = (machines) =>
  TECH()
    .map(([k, name]) => [k, name, machines.filter((m) => techOf(m.id) === k).length])
    .filter(([, , n]) => n > 0);

// všetky slová hľadania sa musia nájsť v texte stroja (názov, druh, predloha, popis, parametre)
export function filterMachines(machines, { q = '', tech = '' } = {}) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return machines.filter((m) => {
    if (tech && techOf(m.id) !== tech) return false;
    if (!words.length) return true;
    const x = m.t(),
      hay = fold([m.id, x.meta, x.name, x.model, x.desc, ...(x.specs || [])].join(' '));
    return words.every((w) => hay.includes(w));
  });
}
