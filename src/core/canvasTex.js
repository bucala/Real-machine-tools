// Textúra nakreslená do plátna (štítky, stupnice, mechy, displeje). S kľúčom sa nakreslí raz a zdieľa
// (len deterministické kresby); bez DOM (testy) vráti null.
import * as THREE from 'three';

const cache = new Map();
export const canvasTex = (w, h, draw, { key = null, repeat = null, anisotropy = 8 } = {}) => {
  if (key && cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  if (!g) return null;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  if (key) cache.set(key, t);
  return t;
};
