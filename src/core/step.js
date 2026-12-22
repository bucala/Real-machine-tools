// ISO 10303-21 / AP214 snapshot of the current workpiece in millimetres.
// Coplanar triangles are merged into one face with holes; bores, journals and chamfers become true
// cylindrical and conical faces (src/core/brep.js), so the part can be measured and edited in CAD.
import * as THREE from 'three';
import { buildBrep } from './brep';
import { buildSurfaceBrep, refDir } from './surfaceBrep';
import { addThreads } from './threadBrep';

const real = (n) => {
  const s = (Math.abs(n) < 1e-9 ? 0 : n).toPrecision(12).replace(/e/g, 'E');
  return s.includes('.') || s.includes('E') ? s : `${s}.`;
};
const refs = (ids) => ids.map((id) => `#${id}`).join(',');
const stepString = (text) =>
  String(text)
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/'/g, "''");

async function snapshot(obj) {
  obj.updateWorldMatrix(true, true);
  // Work close to the part origin so Float32 boolean geometry keeps micrometre
  // precision even when the machine stands many scene units from the origin.
  const origin = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
  const local = new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z);
  const positive = [],
    negative = [];
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.userData.excludeFromExport || o.userData.mergedStatic) return;
    for (let p = o; p && p !== obj; p = p.parent) if (!p.visible) return;
    const geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(local, o.matrixWorld));
    (o.userData.stepSubtract ? negative : positive).push(geo);
  });
  if (!negative.length) {
    if (!obj.userData.stepJoin || positive.length < 2) return positive;
    // Voxel chunks share boundary vertices: join their topology before deciding
    // whether the workpiece is a closed CAD solid.
    const count = positive.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count), 0);
    const positions = new Float32Array(count * 3);
    let offset = 0;
    for (const geo of positive) {
      const n = geo.index ? geo.index.count : geo.attributes.position.count,
        p = geo.attributes.position;
      for (let i = 0; i < n; i++) {
        const j = geo.index ? geo.index.getX(i) : i;
        positions[offset++] = p.getX(j);
        positions[offset++] = p.getY(j);
        positions[offset++] = p.getZ(j);
      }
      geo.dispose();
    }
    return [new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3))];
  }
  const { Brush, Evaluator, SUBTRACTION } = await import('three-bvh-csg');
  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal'];
  evaluator.useGroups = false;
  evaluator.useCDTClipping = true;
  const cutters = negative.map((geo) => new Brush(geo));
  const out = positive.map((geo) => {
    let brush = new Brush(geo);
    for (const cutter of cutters) {
      brush.updateMatrixWorld();
      cutter.updateMatrixWorld();
      const next = evaluator.evaluate(brush, cutter, SUBTRACTION);
      brush.geometry.dispose();
      brush = next;
    }
    return brush.geometry;
  });
  negative.forEach((g) => g.dispose());
  return out;
}

const SOLID = 'Current machined workpiece; solid geometry in mm';

// every straight edge of a closed body must be used once in each direction
function consistent({ faces, closed }) {
  const use = new Map();
  for (const f of faces) {
    if (f.kind !== 'plane' || !closed[f.body]) continue;
    for (const { vs } of f.loops) {
      if (!vs) continue;
      for (let i = 0; i < vs.length; i++) {
        const p = vs[i],
          q = vs[(i + 1) % vs.length];
        if (p === q) return false;
        const key = p < q ? `${p},${q}` : `${q},${p}`;
        use.set(key, (use.get(key) || 0) + (p < q ? 1 : -1));
      }
    }
  }
  for (const n of use.values()) if (n) return false;
  return true;
}

const minus = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const unit = (p) => {
  const l = Math.hypot(...p) || 1;
  return p.map((q) => q / l);
};
function writeBodies({ faces, closed, points }, add, label) {
  const point = (p) => add(`CARTESIAN_POINT('',(${p.map(real).join(',')}))`),
    direction = (d) => add(`DIRECTION('',(${d.map(real).join(',')}))`),
    placement = (pid, n, x) => add(`AXIS2_PLACEMENT_3D('',#${pid},#${direction(n)},#${direction(x)})`);
  const pointIds = [],
    pid = (i) => (pointIds[i] ||= point(points[i]));
  const bodies = new Map();
  for (const f of faces) {
    if (!bodies.has(f.body)) bodies.set(f.body, []);
    bodies.get(f.body).push(f);
  }
  const out = [];
  const firstEdge = (vs) => unit(minus(points[vs[1]], points[vs[0]]));
  const planeOf = (f) => {
    const vs = f.loops.find((l) => l.vs)?.vs;
    let x = refDir(f.n);
    if (vs) {
      const e = firstEdge(vs),
        d = dot(e, f.n);
      if (Math.abs(d) < 0.5) x = unit(e.map((q, i) => q - f.n[i] * d));
    }
    return add(`PLANE('',#${placement(vs ? pid(vs[0]) : point(f.o), f.n, x)})`);
  };
  for (const [body, list] of bodies) {
    const solid = closed[body],
      curved = list.some((f) => f.kind === 'band');
    const ids = [];
    if (!curved) {
      // polyhedron: compact faceted representation
      for (const f of list) {
        const bounds = f.loops.map(({ vs }, i) => {
          const loop = add(`POLY_LOOP('',(${refs(vs.map(pid))}))`);
          return add(`${i ? 'FACE_BOUND' : 'FACE_OUTER_BOUND'}('',#${loop},.T.)`);
        });
        ids.push(add(`FACE_SURFACE('',(${refs(bounds)}),#${planeOf(f)},.T.)`));
      }
    } else {
      const vertexIds = new Map(),
        vertex = (i) => {
          if (!vertexIds.has(i)) vertexIds.set(i, add(`VERTEX_POINT('',#${pid(i)})`));
          return vertexIds.get(i);
        };
      const line = (va, vb, pa, dir, l) =>
        add(
          `EDGE_CURVE('',#${va},#${vb},#${add(`LINE('',#${pa},#${add(`VECTOR('',#${direction(dir)},${real(l)})`)})`)},.T.)`,
        );
      const edgeIds = new Map(),
        straight = (p, q) => {
          const [lo, hi] = p < q ? [p, q] : [q, p],
            key = `${lo},${hi}`;
          if (!edgeIds.has(key)) {
            const d = minus(points[hi], points[lo]);
            edgeIds.set(key, line(vertex(lo), vertex(hi), pid(lo), unit(d), Math.hypot(...d)));
          }
          return oriented(edgeIds.get(key), p < q);
        };
      const oriented = (e, same) => add(`ORIENTED_EDGE('',*,*,#${e},.${same ? 'T' : 'F'}.)`);
      const circleEdge = (c) => {
        if (c.edgeId) return c;
        const x = refDir(c.n);
        c.start = c.c.map((q, i) => q + x[i] * c.r);
        c.startPoint = point(c.start);
        c.startId = add(`VERTEX_POINT('',#${c.startPoint})`);
        const curve = add(`CIRCLE('',#${placement(point(c.c), c.n, x)},${real(c.r)})`);
        c.edgeId = add(`EDGE_CURVE('',#${c.startId},#${c.startId},#${curve},.T.)`);
        return c;
      };
      const bound = (edges, outer) =>
        add(`${outer ? 'FACE_OUTER_BOUND' : 'FACE_BOUND'}('',#${add(`EDGE_LOOP('',(${refs(edges)}))`)},.T.)`);
      for (const f of list) {
        if (f.kind === 'plane') {
          const bounds = f.loops.map((l, i) => {
            if (l.vs)
              return bound(
                l.vs.map((p, k) => straight(p, l.vs[(k + 1) % l.vs.length])),
                !i,
              );
            const c = circleEdge(l.circle);
            // the material side of the face decides the direction of the loop
            const ccw = l.ccw === dot(l.axis, c.n) > 0;
            return bound([oriented(c.edgeId, ccw)], !i);
          });
          ids.push(add(`ADVANCED_FACE('',(${refs(bounds)}),#${planeOf(f)},.T.)`));
          continue;
        }
        // cylinder / cone: axis points towards the larger radius (cylinder: away from c1)
        const { c1, c2, apex } = f;
        const r2 = c2 ? c2.r : 0,
          p2 = c2 ? c2.c : apex,
          cylinder = Math.abs(r2 - c1.r) < 1e-6;
        const swap = cylinder ? false : r2 < c1.r,
          low = swap ? { c: p2, r: r2, circle: c2 } : { c: c1.c, r: c1.r, circle: c1 },
          high = swap ? { c: c1.c, r: c1.r, circle: c1 } : { c: p2, r: r2, circle: c2 };
        const d = minus(high.c, low.c),
          len = Math.hypot(...d),
          axis = unit(d),
          x = refDir(axis);
        const ends = [low, high].map((e) => {
          if (e.circle) {
            const c = circleEdge(e.circle);
            return { v: c.startId, p: c.start, pt: c.startPoint, edge: c.edgeId, same: dot(c.n, axis) > 0 };
          }
          const pt = point(e.c);
          return { v: add(`VERTEX_POINT('',#${pt})`), p: e.c, pt };
        });
        const sd = minus(ends[1].p, ends[0].p),
          seam = line(ends[0].v, ends[1].v, ends[0].pt, unit(sd), Math.hypot(...sd));
        const surface = cylinder
          ? add(`CYLINDRICAL_SURFACE('',#${placement(point(low.c), axis, x)},${real(c1.r)})`)
          : add(
              `CONICAL_SURFACE('',#${placement(point(high.c), axis, x)},${real(high.r)},${real(Math.atan((high.r - low.r) / len))})`,
            );
        const outwards = f.out > 0;
        // counter-clockwise around the outward surface normal, reversed for a bore
        let loop = [];
        if (ends[0].edge) loop.push([ends[0].edge, ends[0].same]);
        loop.push([seam, true]);
        if (ends[1].edge) loop.push([ends[1].edge, !ends[1].same]);
        loop.push([seam, false]);
        if (!outwards) loop = loop.reverse().map(([e, same]) => [e, !same]);
        ids.push(
          add(
            `ADVANCED_FACE('',(#${bound(
              loop.map(([e, same]) => oriented(e, same)),
              true,
            )}),#${surface},.${outwards ? 'T' : 'F'}.)`,
          ),
        );
      }
    }
    const shell = add(`${solid ? 'CLOSED' : 'OPEN'}_SHELL('',(${refs(ids)}))`);
    out.push(
      add(
        solid
          ? `${curved ? 'MANIFOLD_SOLID_BREP' : 'FACETED_BREP'}('${label}',#${shell})`
          : `SHELL_BASED_SURFACE_MODEL('${label}',(#${shell}))`,
      ),
    );
  }
  return out;
}

// body recognised from the exact stock surface: { faces, edges, verts } from surfaceBrep.js
function writeExact({ faces, edges, verts }, add, label) {
  const point = (p) => add(`CARTESIAN_POINT('',(${p.map(real).join(',')}))`),
    direction = (d) => add(`DIRECTION('',(${d.map(real).join(',')}))`),
    placement = (pid, n, x) => add(`AXIS2_PLACEMENT_3D('',#${pid},#${direction(n)},#${direction(x)})`);
  const pointIds = verts.map(point),
    vertexIds = [];
  const vertex = (i) => (vertexIds[i] ||= add(`VERTEX_POINT('',#${pointIds[i]})`));
  const edgeIds = [];
  const edge = (i) => {
    if (edgeIds[i]) return edgeIds[i];
    const e = edges[i];
    let curve;
    if (e.kind === 'ellipse') curve = add(`ELLIPSE('',#${placement(point(e.c), e.n, e.x)},${real(e.r)},${real(e.r2)})`);
    else if (e.kind === 'arc') curve = add(`CIRCLE('',#${placement(point(e.c), e.n, refDir(e.n))},${real(e.r)})`);
    else if (e.kind === 'spline') {
      // hladká krivka daná bodmi a dotyčnicami: kubický B-spline s dvojitými vnútornými uzlami
      const { p, t } = e,
        n = p.length - 1,
        ctl = [p[0]];
      for (let k = 0; k < n; k++)
        ctl.push(
          p[k].map((q, a) => q + t[k][a] / 3),
          p[k + 1].map((q, a) => q - t[k + 1][a] / 3),
        );
      ctl.push(p[n]);
      const pts = ctl.map((q, k) => (k ? (k === ctl.length - 1 ? pointIds[e.b] : point(q)) : pointIds[e.a]));
      curve = add(
        `B_SPLINE_CURVE_WITH_KNOTS('',3,(${refs(pts)}),.UNSPECIFIED.,.${e.a === e.b ? 'T' : 'F'}.,.F.,(${Array.from({ length: n + 1 }, (_, k) => (k % n ? 2 : 4)).join(',')}),(${Array.from({ length: n + 1 }, (_, k) => real(k)).join(',')}),.UNSPECIFIED.)`,
      );
    } else {
      const d = minus(verts[e.b], verts[e.a]);
      curve = add(`LINE('',#${pointIds[e.a]},#${add(`VECTOR('',#${direction(unit(d))},${real(Math.hypot(...d))})`)})`);
    }
    return (edgeIds[i] = add(`EDGE_CURVE('',#${vertex(e.a)},#${vertex(e.b)},#${curve},.T.)`));
  };
  const ids = faces.map((f) => {
    const bounds = f.loops.map((loop, i) => {
      const run = loop.map((q) => add(`ORIENTED_EDGE('',*,*,#${edge(q.e)},.${q.same ? 'T' : 'F'}.)`));
      return add(`${i ? 'FACE_BOUND' : 'FACE_OUTER_BOUND'}('',#${add(`EDGE_LOOP('',(${refs(run)}))`)},.T.)`);
    });
    let surface;
    if (f.type === 'plane')
      // vertex of a small facet already lies in its plane; the reference direction may stay implicit
      surface = `PLANE('',#${f.at === undefined ? placement(point(f.o), f.n, refDir(f.n)) : add(`AXIS2_PLACEMENT_3D('',#${pointIds[f.at]},#${direction(f.n)},$)`)})`;
    else if (f.type === 'sphere')
      surface = `SPHERICAL_SURFACE('',#${placement(point(f.c), f.axis, refDir(f.axis))},${real(f.r)})`;
    else if (f.type === 'cylinder')
      surface = `CYLINDRICAL_SURFACE('',#${placement(point(f.c), f.axis, refDir(f.axis))},${real(f.r)})`;
    else {
      // the axis of a STEP cone points towards the larger radius; the placement radius must be positive
      const axis = f.k > 0 ? f.axis : f.axis.map((q) => -q),
        h = Math.max(0, (1 - f.r) / Math.abs(f.k)),
        c = f.c.map((q, i) => q + axis[i] * h);
      surface = `CONICAL_SURFACE('',#${placement(point(c), axis, refDir(axis))},${real(f.r + Math.abs(f.k) * h)},${real(Math.atan(Math.abs(f.k)))})`;
    }
    return add(`ADVANCED_FACE('',(${refs(bounds)}),#${add(surface)},.${f.type === 'plane' || f.out > 0 ? 'T' : 'F'}.)`);
  });
  return add(`MANIFOLD_SOLID_BREP('${label}',#${add(`CLOSED_SHELL('',(${refs(ids)}))`)})`);
}

// file header, product structure and units; `write` adds the bodies and returns their entity numbers
function stepFile(name, description, write) {
  const lines = [],
    add = (value) => {
      lines.push(`#${lines.length + 1}=${value};`);
      return lines.length;
    };
  const app = add("APPLICATION_CONTEXT('automotive_design')");
  add(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${app})`);
  const pc = add(`PRODUCT_CONTEXT('',#${app},'mechanical')`),
    product = add(`PRODUCT('${stepString(name)}','${stepString(name)}','${stepString(description)}',(#${pc}))`);
  const form = add(`PRODUCT_DEFINITION_FORMATION('1','',#${product})`),
    dc = add(`PRODUCT_DEFINITION_CONTEXT('part definition',#${app},'design')`);
  const pd = add(`PRODUCT_DEFINITION('design','',#${form},#${dc})`),
    ps = add(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);
  const length = add('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'),
    angle = add('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))');
  const solidAngle = add('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())');
  const tolerance = add(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(5.E-3),#${length},'distance_accuracy_value','')`);
  const context = add(
    `(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${tolerance}))GLOBAL_UNIT_ASSIGNED_CONTEXT((#${length},#${angle},#${solidAngle}))REPRESENTATION_CONTEXT('','3D'))`,
  );
  const shapes = write(add);
  if (!shapes.length) return null;
  const rep = add(`SHAPE_REPRESENTATION('',(${refs(shapes)}),#${context})`);
  add(`SHAPE_DEFINITION_REPRESENTATION(#${ps},#${rep})`);
  return new Blob(
    [
      `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('${stepString(description)}'),'2;1');\nFILE_NAME('${stepString(name)}.stp','${new Date().toISOString()}',(''),(''),'Real machine tools','','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN'));\nENDSEC;\nDATA;\n`,
      lines.join('\n'),
      '\nENDSEC;\nEND-ISO-10303-21;\n',
    ],
    { type: 'application/step' },
  );
}

// CNC workpiece from its exact surface model (surfaceBrep.js); origin = programming zero, Z up
export function exportExactStep(model, { name = 'workpiece', description = SOLID } = {}) {
  return stepFile(name, description, (add) => [writeExact(model, add, '')]);
}

// Obrobok z presného poľa vzdialeností (src/machines/cnc/voxel.js): plochy majú presné polomery a osi,
// počiatok je v nulovom bode programu. Vráti null, keď sa povrch nedá zložiť do telesa.
export function exportStockStep(stock, origin = [0, 0, 0], opts) {
  const s = stock.untapped().surface(),
    model = buildSurfaceBrep({
      ...s,
      points: s.points.map((p) => p.map((v, i) => v - origin[i])),
      hp: s.hp.map((p) => p.map((v, i) => v - origin[i])),
    });
  if (!model) return null;
  addThreads(
    model,
    stock.threads.map((t) => ({ ...t, o: t.o.map((v, i) => v - origin[i]) })),
  );
  return exportExactStep(model, opts);
}

export async function exportStep(obj, { name = 'workpiece', description = SOLID } = {}) {
  if (!obj) return null;
  const geometries = await snapshot(obj),
    bounds = new THREE.Box3(),
    v = new THREE.Vector3();
  for (const geo of geometries) {
    geo.computeBoundingBox();
    bounds.union(geo.boundingBox);
  }
  if (bounds.isEmpty()) {
    geometries.forEach((g) => g.dispose());
    return null;
  }
  const center = bounds.getCenter(new THREE.Vector3()),
    shift = new THREE.Vector3(center.x, bounds.min.y, center.z);
  return stepFile(name, description, (add) => {
    const shapes = [];
    for (const geo of geometries) {
      const points = [],
        pointMap = new Map(),
        tris = [];
      const vertex = (index) => {
        v.fromBufferAttribute(geo.attributes.position, index).sub(shift).multiplyScalar(100);
        const xyz = v.toArray().map((n) => Math.round(n * 1e4) / 1e4),
          key = xyz.join(',');
        if (pointMap.has(key)) return pointMap.get(key);
        const i = points.length;
        points.push(xyz);
        pointMap.set(key, i);
        return i;
      };
      const count = geo.index ? geo.index.count : geo.attributes.position.count;
      for (let k = 0; k + 2 < count; k += 3) {
        const ids = [0, 1, 2].map((j) => vertex(geo.index ? geo.index.getX(k + j) : k + j));
        if (ids[0] !== ids[1] && ids[1] !== ids[2] && ids[2] !== ids[0]) tris.push(ids);
      }
      const label = stepString(geo.userData.exportName || '');
      geo.dispose();
      let model = buildBrep(points, tris);
      if (!consistent(model)) model = buildBrep(points, tris, { plain: true });
      shapes.push(...writeBodies(model, add, label));
    }
    return shapes;
  });
}
