// Druh stroja podľa id – spoločné moduly dielne (technologický postup, upnutie, údržba, poruchy, meradlá)
// sa podľa neho prispôsobia. Bez three.js.
const KINDS = {
  turn: ['sustruh', 'sv', 'karusel', 'integrex'],
  mill: ['freza', 'fgu', 'fnk', 'horizontalka', 'odvalovacka'],
  cncmill: ['hermle', 'roeders'],
  drill: ['vrtacka', 'radialka', 'shuangli'],
  shape: ['hov', 'obrazacka', 'zobrazacka'],
  grind: ['bruska', 'bn', 'bezhrot', 'dvojkotuc', 'gulato'],
  saw: ['pila', 'pasovka'],
  form: ['ohybacka', 'noznice', 'lis', 'profilova', 'zakruzovacka', 'bystronic', 'buchar'],
  weld: ['zvaranie', 'mag'],
  edm: ['oscarmax', 'agie'],
  laser: ['amada'],
  cmm: ['prismo'],
};
export const KIND_IDS = Object.keys(KINDS);
export function machineKind(id) {
  for (const k of KIND_IDS) if (KINDS[k].includes(id)) return k;
  return 'mill';
}
export const machinesOfKind = (k) => KINDS[k] || [];
// stroje, ktoré odoberajú triesku (majú rezné podmienky, opotrebenie nástroja a triesky)
export const CUTTING = new Set(['turn', 'mill', 'cncmill', 'drill', 'shape', 'saw']);
// stroje s motorom vretena (poruchy ložísk, remeňa)
export const SPINDLE = new Set(['turn', 'mill', 'cncmill', 'drill', 'shape', 'grind', 'saw']);
