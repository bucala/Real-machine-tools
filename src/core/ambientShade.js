// Zatienenie kútov, škár a styku dielov (ambient occlusion). Hotový obraz scény ostáva nedotknutý – z hĺbky
// nepriehľadných dielov (polovičné rozlíšenie) sa vypočíta tieň, vyhladí sa a obraz sa ním vynásobí.
// Sklo, častice, čiary a nálepky do hĺbky nevstupujú: nepriehľadné siete sa označia vlastnou vrstvou.
import * as THREE from 'three';
import { HIDDEN_LAYER } from './sceneOptimize';

export const SHADE_LAYER = 30;
const VERT = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const COMMON = `
varying vec2 vUv;
uniform sampler2D tDepth;
uniform vec2 px;
uniform vec2 clip;
uniform vec2 proj;
float viewZ(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  return clip.x * clip.y / ((clip.y - clip.x) * d - clip.y);
}
vec3 viewPos(vec2 uv) {
  float z = viewZ(uv);
  return vec3((uv * 2.0 - 1.0) * -z / proj, z);
}`;
const SHADE = `${COMMON}
uniform float radius;
void main() {
  vec3 p = viewPos(vUv);
  if (-p.z > clip.y * 0.97) { gl_FragColor = vec4(1.0); return; }
  vec3 l = p - viewPos(vUv - vec2(px.x, 0.0)), r = viewPos(vUv + vec2(px.x, 0.0)) - p;
  vec3 b = p - viewPos(vUv - vec2(0.0, px.y)), t = viewPos(vUv + vec2(0.0, px.y)) - p;
  vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
  float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float occ = 0.0;
  vec2 k = 0.5 * proj * radius / -p.z;
  k = min(k, vec2(0.16));
  for (int i = 0; i < 14; i++) {
    float f = (float(i) + 0.5) / 14.0, a = a0 + float(i) * 2.3999632;
    vec3 v = viewPos(vUv + vec2(cos(a), sin(a)) * k * f) - p;
    float d2 = dot(v, v), fall = max(0.0, 1.0 - d2 / (radius * radius));
    occ += max(0.0, dot(n, v) - 0.004 * -p.z * 0.25) / sqrt(d2 + 1e-4) * fall;
  }
  gl_FragColor = vec4(vec3(clamp(1.0 - occ / 14.0 * 2.3, 0.0, 1.0)), 1.0);
}`;
const MIX = `${COMMON}
uniform sampler2D tShade;
uniform float power;
void main() {
  float z = viewZ(vUv), s = 0.0, w = 0.0;
  for (int y = -2; y <= 2; y++)
    for (int x = -2; x <= 2; x++) {
      vec2 uv = vUv + vec2(float(x), float(y)) * px;
      float k = exp(-abs(viewZ(uv) - z) * 6.0);
      s += texture2D(tShade, uv).r * k;
      w += k;
    }
  float a = mix(1.0, s / w, power);
  gl_FragColor = vec4(vec3(a), 1.0);
}`;

const solid = (o) => {
  if (!o.isMesh || !o.material || Array.isArray(o.material) || o.userData.stageFloor) return false;
  const m = o.material;
  return !m.transparent && m.depthWrite && m.opacity >= 1 && m.side !== THREE.BackSide;
};

export function createAmbientShade(renderer, rawRender, scene, { radius = 0.8, power = 0.75 } = {}) {
  const depth = new THREE.DepthTexture(4, 4);
  depth.type = THREE.UnsignedIntType;
  const rtDepth = new THREE.WebGLRenderTarget(4, 4, { depthTexture: depth }),
    rtShade = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const flat = new THREE.MeshBasicMaterial({ colorWrite: false });
  const u = {
    tDepth: { value: depth },
    tShade: { value: rtShade.texture },
    px: { value: new THREE.Vector2() },
    clip: { value: new THREE.Vector2() },
    proj: { value: new THREE.Vector2() },
    radius: { value: radius },
    power: { value: power },
  };
  const pass = (fragmentShader, extra) =>
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: VERT,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      ...extra,
    });
  const shade = pass(SHADE, { blending: THREE.NoBlending }),
    mix = pass(MIX, {
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.SrcColorFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shade);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene().add(quad),
    quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new THREE.Vector2(),
    layers = new THREE.Layers();
  let marked = -1e9;
  // nové a zmenené diely sa označujú priebežne (raz za sekundu)
  const mark = (now) => {
    if (now - marked < 1000) return;
    marked = now;
    scene.traverse((o) => {
      if (!o.isMesh) return;
      if (o.layers.mask !== 1 << HIDDEN_LAYER && solid(o)) o.layers.enable(SHADE_LAYER);
      else o.layers.disable(SHADE_LAYER);
    });
  };
  const draw = (camera, now) => {
    mark(now);
    renderer.getDrawingBufferSize(size);
    const w = Math.max(2, Math.ceil(size.x / 2)),
      h = Math.max(2, Math.ceil(size.y / 2));
    if (rtDepth.width !== w || rtDepth.height !== h) {
      rtDepth.setSize(w, h);
      rtShade.setSize(w, h);
    }
    const e = camera.projectionMatrix.elements,
      bg = scene.background,
      auto = renderer.autoClear;
    u.px.value.set(1 / w, 1 / h);
    u.clip.value.set(camera.near, camera.far);
    u.proj.value.set(e[0], e[5]);
    layers.mask = camera.layers.mask;
    try {
      camera.layers.set(SHADE_LAYER);
      scene.background = null;
      scene.overrideMaterial = flat;
      renderer.setRenderTarget(rtDepth);
      rawRender(scene, camera);
      scene.overrideMaterial = null;
      quad.material = shade;
      renderer.setRenderTarget(rtShade);
      rawRender(quadScene, quadCam);
      quad.material = mix;
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      rawRender(quadScene, quadCam);
    } finally {
      renderer.autoClear = auto;
      renderer.setRenderTarget(null);
      scene.overrideMaterial = null;
      scene.background = bg;
      camera.layers.mask = layers.mask;
    }
  };
  const dispose = () => {
    [depth, rtDepth, rtShade, flat, shade, mix, quad.geometry].forEach((q) => q.dispose());
  };
  return { draw, dispose };
}
