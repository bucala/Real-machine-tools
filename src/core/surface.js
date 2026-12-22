// Jemná štruktúra povrchov: lak (pomarančová kôra, obité hrany, špina pri podlahe), čistý lak moderných strojov
// a brúsený kov (jemné ryhy). Počíta sa v shaderi zo súradníc dielu, takže nepotrebuje UV ani vlastné textúry
// a drží sa pohybujúcich sa častí. Všetky materiály zdieľajú jednu dlaždicovú textúru šumu.
import * as THREE from 'three';

const N = 128;
let tex = null;
// R = hrubšie fľaky, G = jemné zrno, B = ryhy; dlaždica nadväzuje na všetkých stranách
function noiseTexture() {
  if (tex) return tex;
  let seed = 20261;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const layer = (cells) => {
    const grid = Array.from({ length: cells * cells }, rnd);
    const s = (t) => t * t * (3 - 2 * t);
    return (x, y) => {
      const u = (x / N) * cells,
        v = (y / N) * cells,
        i = Math.floor(u),
        j = Math.floor(v),
        fu = s(u - i),
        fv = s(v - j);
      const q = (a, b) => grid[(((b % cells) + cells) % cells) * cells + (((a % cells) + cells) % cells)];
      return (q(i, j) * (1 - fu) + q(i + 1, j) * fu) * (1 - fv) + (q(i, j + 1) * (1 - fu) + q(i + 1, j + 1) * fu) * fv;
    };
  };
  const [l5, l11, l23, l64] = [5, 11, 23, 64].map(layer);
  const lines = Array.from({ length: N }, rnd);
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const k = (y * N + x) * 4;
      data[k] = 255 * (l5(x, y) * 0.5 + l11(x, y) * 0.3 + l23(x, y) * 0.2);
      data[k + 1] = 255 * (l64(x, y) * 0.65 + rnd() * 0.35);
      data[k + 2] = 255 * (lines[y] * 0.7 + l23(x, y) * 0.3);
      data[k + 3] = 255;
    }
  tex = new THREE.DataTexture(data, N, N);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const HEAD_V = `
varying vec3 vSurfP;
varying vec3 vSurfN;
varying float vSurfY;`;
const BODY_V = `
vSurfP = position;
vSurfN = normal;
vSurfY = (modelMatrix * vec4(position, 1.0)).y;`;
const HEAD_F = `
uniform sampler2D surfNoise;
varying vec3 vSurfP;
varying vec3 vSurfN;
varying float vSurfY;
vec3 surfTri(float k) {
  vec3 w = abs(normalize(vSurfN));
  w = pow(w, vec3(4.0));
  w /= w.x + w.y + w.z;
  return texture2D(surfNoise, vSurfP.zy * k).rgb * w.x
    + texture2D(surfNoise, vSurfP.xz * k).rgb * w.y
    + texture2D(surfNoise, vSurfP.xy * k).rgb * w.z;
}`;
// druh povrchu → úprava farby a drsnosti (surfN = šum okolo nuly)
const KINDS = {
  // lak starších strojov: fľaky, zrno, obité hrany (veľké zakrivenie skosenia) a zašpinenie pri podlahe
  paint: `
  vec3 surfA = surfTri(0.23) - 0.5;
  vec3 surfB = surfTri(1.9) - 0.5;
  diffuseColor.rgb *= 1.0 + surfA.r * 0.2 + surfB.g * 0.07;
  float surfCurv = length(fwidth(vSurfN)) / max(1e-5, length(fwidth(vViewPosition)));
  float surfWear = smoothstep(9.0, 20.0, surfCurv) * smoothstep(0.02, 0.16, surfB.r + surfA.r * 0.6);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.31, 0.31), surfWear * 0.5);
  float surfDirt = (1.0 - smoothstep(0.0, 2.6, vSurfY)) * (0.55 + surfA.r);
  diffuseColor.rgb *= 1.0 - 0.34 * clamp(surfDirt, 0.0, 1.0);
  float surfRough = surfA.r * 0.22 + surfB.g * 0.16 - surfWear * 0.15;`,
  // práškový lak moderných strojov: len jemné zrno
  powder: `
  vec3 surfB = surfTri(2.6) - 0.5;
  diffuseColor.rgb *= 1.0 + surfB.g * 0.035;
  float surfRough = surfB.g * 0.14;`,
  // brúsené a opracované plochy: ryhy a slabé škvrny
  metal: `
  vec3 surfA = surfTri(0.31) - 0.5;
  vec3 surfB = surfTri(1.3) - 0.5;
  diffuseColor.rgb *= 1.0 + surfB.b * 0.12 + surfA.r * 0.1;
  float surfRough = surfB.b * 0.2 + surfA.r * 0.18;`,
};

// MeshStandardMaterial so štruktúrou; clone() (zvýraznenie dielu, ovládače) druh povrchu zachová
class SurfaceMaterial extends THREE.MeshStandardMaterial {
  constructor(params, surface = '') {
    super(params);
    this.surface = surface;
  }
  copy(src) {
    super.copy(src);
    this.surface = src.surface || '';
    return this;
  }
  customProgramCacheKey() {
    return `surface:${this.surface}`;
  }
  onBeforeCompile(shader) {
    const code = KINDS[this.surface];
    if (!code) return;
    shader.uniforms.surfNoise = { value: noiseTexture() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${HEAD_V}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${BODY_V}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${HEAD_F}`)
      .replace('#include <color_fragment>', `#include <color_fragment>${code}`)
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + surfRough, 0.04, 1.0);',
      );
  }
}

const modern = () => typeof document !== 'undefined' && document.documentElement?.dataset?.mode === 'modern';
// druh povrchu podľa vlastností materiálu; priehľadné materiály a materiály s textúrou sa nemenia
function surfaceOf(roughness, metalness, o = {}, color = null) {
  if (o.transparent || o.map || o.vertexColors || o.emissive) return '';
  if (metalness >= 0.65) return 'metal';
  // čierne diely (káble, gombíky, panely) sú z gumy alebo plastu – bez obitého laku
  const black = color && Math.max(color.r, color.g, color.b) < 0.04;
  if (metalness <= 0.3 && roughness >= 0.4) return black || modern() ? 'powder' : 'paint';
  return '';
}

export { SurfaceMaterial, surfaceOf };
