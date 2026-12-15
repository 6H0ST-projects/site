/* Calm, minimal, interactive 3D vector-SVG crystal explorers for Quantum-VYVANSE.
 * Zero autonomous animation: renders static crisp vector geometry on load and updates
 * strictly on user interaction (slider, site buttons, chart drag, or 3D crystal orbit).
 * Uses exact DFT cell coordinates & H100 CI data exported from qe_verifier.py.
 */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const PINK = '#ff0860';
  const PINK_MED = '#ff7aa8';
  const INK = '#252830';
  const SLATE = '#68717b';
  const SLATE_DARK = '#334155';
  const LINE = '#cbd5e1';
  const GRID = '#e5e8ed';

  const dataNode = document.getElementById('vyv-crystals-data');
  if (!dataNode) return;
  let DATA;
  try {
    DATA = JSON.parse(dataNode.textContent);
  } catch (e) {
    return;
  }

  function el(tag, attrs, text) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const k in attrs) node.setAttribute(k, String(attrs[k]));
    }
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function clear(svg) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
  }

  function rotY(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]];
  }
  function rotX(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]];
  }
  function rotTiltY(v, theta) {
    const c = Math.cos(theta), s = Math.sin(theta);
    return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
  }

  // Orthographic-leaning 3D projection: crystal (x, y, z_up) -> SVG (sx, sy, depth)
  function project(pt, yaw, pitch, scale, cx, cy) {
    const p0 = [pt[0], -pt[2], pt[1]];
    const p1 = rotY(p0, yaw);
    const p2 = rotX(p1, pitch);
    const persp = 26 / (26 - p2[2]);
    return [cx + p2[0] * scale * persp, cy + p2[1] * scale * persp, p2[2], persp];
  }

  function appendArrow(parent, x0, y0, x1, y1, color, strokeW, headLen, opacity) {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1.5) return;
    const ux = dx / len, uy = dy / len;
    const g = el('g', { opacity: opacity.toFixed(3) });
    g.appendChild(el('line', {
      x1: x0.toFixed(1), y1: y0.toFixed(1),
      x2: (x1 - ux * headLen * 0.6).toFixed(1), y2: (y1 - uy * headLen * 0.6).toFixed(1),
      stroke: color, 'stroke-width': strokeW, 'stroke-linecap': 'round'
    }));
    const p1x = (x1 - ux * headLen - uy * headLen * 0.38).toFixed(1);
    const p1y = (y1 - uy * headLen + ux * headLen * 0.38).toFixed(1);
    const p2x = (x1 - ux * headLen + uy * headLen * 0.38).toFixed(1);
    const p2y = (y1 - uy * headLen - ux * headLen * 0.38).toFixed(1);
    g.appendChild(el('polygon', {
      points: `${x1.toFixed(1)},${y1.toFixed(1)} ${p1x},${p1y} ${p2x},${p2y}`,
      fill: color
    }));
    parent.appendChild(g);
  }

  function attachSvgOrbit(svg, state, onChange) {
    let dragging = false, lx = 0, ly = 0;
    svg.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
      svg.setPointerCapture(e.pointerId);
      svg.classList.add('is-dragging');
    });
    svg.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      state.yaw += (e.clientX - lx) * 0.012;
      state.pitch = Math.max(-1.05, Math.min(1.05, state.pitch + (e.clientY - ly) * 0.01));
      lx = e.clientX;
      ly = e.clientY;
      onChange();
    });
    const end = () => {
      dragging = false;
      svg.classList.remove('is-dragging');
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  // =========================================================================
  // FIGURE 2: Exact YCo5 P6/mmm Unit Cell + Interactive K1 Curvature & Sites
  // =========================================================================
  function initK1Widget() {
    const svgCrys = document.getElementById('vyv-k1-crystal');
    const svgPlot = document.getElementById('vyv-k1-plot');
    const slider = document.getElementById('vyv-k1-theta');
    const out = document.getElementById('vyv-k1-theta-out');
    const readout = document.getElementById('vyv-k1-readout');
    const root = document.getElementById('figure-k1');
    if (!svgCrys || !svgPlot || !slider || !DATA.yco5) return;

    const Y = DATA.yco5;
    const state = {
      yaw: 0.56,
      pitch: 0.30,
      thetaDeg: Number(slider.value),
      site: 'all',
    };

    function renderCrystal() {
      clear(svgCrys);
      const cx = 150, cy = 150, sc = 27.5;
      svgCrys.appendChild(el('rect', { x: 0.5, y: 0.5, width: 299, height: 299, fill: '#ffffff', stroke: GRID }));
      svgCrys.appendChild(el('text', { x: 12, y: 20, 'font-size': 10, 'font-weight': 700, fill: SLATE }, `YCo₅ · ${Y.spacegroup} · a = ${Y.a_ang.toFixed(2)} Å · c = ${Y.c_ang.toFixed(2)} Å`));
      svgCrys.appendChild(el('text', { x: 12, y: 288, 'font-size': 9.5, fill: '#9aa3ad' }, 'Drag to rotate'));

      // Project cell vertices & draw clean wireframe
      const pVerts = Y.cell_verts.map((v) => project(v, state.yaw, state.pitch, sc, cx, cy));
      const wireGroup = el('g');
      Y.cell_edges.forEach(([i, j]) => {
        const a = pVerts[i], b = pVerts[j];
        const zAvg = 0.5 * (a[2] + b[2]);
        wireGroup.appendChild(el('line', {
          x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1),
          stroke: zAvg > 0 ? '#94a3b8' : '#dde2e8',
          'stroke-width': zAvg > 0 ? 0.95 : 0.7,
          'stroke-dasharray': zAvg > 0 ? 'none' : '2.5,2.5'
        }));
      });
      svgCrys.appendChild(wireGroup);

      // Reference c axis through origin
      const pZ0 = project([0, 0, -2.35], state.yaw, state.pitch, sc, cx, cy);
      const pZ1 = project([0, 0, 2.55], state.yaw, state.pitch, sc, cx, cy);
      svgCrys.appendChild(el('line', {
        x1: pZ0[0].toFixed(1), y1: pZ0[1].toFixed(1), x2: pZ1[0].toFixed(1), y2: pZ1[1].toFixed(1),
        stroke: '#9aa3ad', 'stroke-width': 0.9, 'stroke-dasharray': '3,3'
      }));
      svgCrys.appendChild(el('text', {
        x: pZ1[0].toFixed(1), y: (pZ1[1] - 5).toFixed(1),
        'font-size': 10.5, 'font-weight': 700, fill: SLATE, 'text-anchor': 'middle'
      }, 'c'));

      // Project exact atoms & Co-Co bonds
      const pAtoms = Y.atoms.map((a) => project(a.pos, state.yaw, state.pitch, sc, cx, cy));
      const bondGroup = el('g');
      Y.bonds.forEach(([i, j]) => {
        const ai = Y.atoms[i], aj = Y.atoms[j];
        const active = state.site === 'all' || ai.site === state.site || aj.site === state.site;
        const a = pAtoms[i], b = pAtoms[j];
        bondGroup.appendChild(el('line', {
          x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1),
          stroke: active ? '#cbd5e1' : '#eef1f5',
          'stroke-width': active ? 0.85 : 0.55
        }));
      });
      svgCrys.appendChild(bondGroup);

      // Depth-sort atoms + spin vectors
      const thetaRad = (state.thetaDeg * Math.PI) / 180;
      const spinDir = rotTiltY([0, 0, 1.05], thetaRad);
      const order = Y.atoms.map((a, idx) => ({ a, p: pAtoms[idx], idx }));
      order.sort((u, v) => u.p[2] - v.p[2]);

      const atomGroup = el('g');
      order.forEach(({ a, p }) => {
        const selected = state.site === 'all' || a.site === state.site;
        const dN = Math.max(0, Math.min(1, (p[2] + 4.5) / 9.0));
        const baseOp = selected ? (0.62 + 0.38 * dN) : 0.16;

        let fill = SLATE_DARK, hi = '#94a3b8', r = 6.2;
        if (a.site === 'Co3g') { fill = PINK; hi = '#ff9bc0'; r = 5.2; }
        else if (a.site === 'Co2c') { fill = PINK_MED; hi = '#ffd2e3'; r = 4.8; }
        const rad = r * (0.88 + 0.20 * dN);

        atomGroup.appendChild(el('circle', {
          cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: rad.toFixed(2),
          fill, 'fill-opacity': baseOp.toFixed(3),
          stroke: '#ffffff', 'stroke-width': selected ? 0.9 : 0.4
        }));
        if (selected) {
          atomGroup.appendChild(el('circle', {
            cx: (p[0] - rad * 0.3).toFixed(1), cy: (p[1] - rad * 0.3).toFixed(1),
            r: (rad * 0.28).toFixed(2), fill: hi, 'fill-opacity': (baseOp * 0.75).toFixed(3)
          }));
        }

        // Draw clean spin moment arrow on magnetic Co sites
        if (a.sym === 'Co' && selected) {
          const tip = project([a.pos[0] + spinDir[0], a.pos[1] + spinDir[1], a.pos[2] + spinDir[2]], state.yaw, state.pitch, sc, cx, cy);
          appendArrow(atomGroup, p[0], p[1], tip[0], tip[1], a.site === 'Co3g' ? PINK : '#d65c87', a.site === 'Co3g' ? 1.55 : 1.25, 5.0, baseOp);
        }
      });
      svgCrys.appendChild(atomGroup);

      // Minimal bottom-right atom key
      const keyItems = [
        { x: 146, col: PINK, lbl: 'Co 3g' },
        { x: 196, col: PINK_MED, lbl: 'Co 2c' },
        { x: 246, col: SLATE_DARK, lbl: 'Y 1a' },
      ];
      keyItems.forEach((k) => {
        svgCrys.appendChild(el('circle', { cx: k.x, cy: 284.5, r: 3.2, fill: k.col }));
        svgCrys.appendChild(el('text', { x: k.x + 6, y: 288, 'font-size': 9.5, fill: SLATE }, k.lbl));
      });
    }

    // Plot bounds for click/drag scrubbing on right SVG
    const pL = 38, pR = 320, pT = 36, pB = 136;

    function renderPlot() {
      clear(svgPlot);
      svgPlot.appendChild(el('rect', { x: 0.5, y: 0.5, width: 339, height: 299, fill: '#ffffff', stroke: GRID }));
      svgPlot.appendChild(el('text', { x: 14, y: 20, 'font-size': 10, 'font-weight': 700, fill: SLATE }, 'ANISOTROPY CURVATURE · E(θ) − E(0)'));

      const midX = (pL + pR) / 2;
      const maxDeg = 30;
      const maxE = Y.K1_meV * Math.pow(Math.sin((maxDeg * Math.PI) / 180), 2); // ~0.360 meV
      const mapX = (deg) => midX + (deg / maxDeg) * ((pR - pL) / 2);
      const mapY = (mev) => pB - (mev / (maxE * 1.12)) * (pB - pT);

      // Axes
      svgPlot.appendChild(el('line', { x1: pL, y1: pB, x2: pR, y2: pB, stroke: LINE, 'stroke-width': 1 }));
      svgPlot.appendChild(el('line', { x1: midX, y1: pT, x2: midX, y2: pB, stroke: GRID, 'stroke-width': 1, 'stroke-dasharray': '3,3' }));

      // Curve points
      const pts = [];
      for (let d = -30; d <= 30; d += 1) {
        const e = Y.K1_meV * Math.pow(Math.sin((d * Math.PI) / 180), 2);
        pts.push(`${mapX(d).toFixed(1)},${mapY(e).toFixed(1)}`);
      }
      svgPlot.appendChild(el('polyline', { points: pts.join(' '), fill: 'none', stroke: SLATE, 'stroke-width': 1.4 }));

      // Highlight local DFPT curvature arc near 0 deg
      const cupPts = [];
      for (let d = -10; d <= 10; d += 1) {
        const e = Y.K1_meV * Math.pow(Math.sin((d * Math.PI) / 180), 2);
        cupPts.push(`${mapX(d).toFixed(1)},${mapY(e).toFixed(1)}`);
      }
      svgPlot.appendChild(el('polyline', { points: cupPts.join(' '), fill: 'none', stroke: PINK, 'stroke-width': 2.4 }));

      // Selected theta marker
      const curE = Y.K1_meV * Math.pow(Math.sin((state.thetaDeg * Math.PI) / 180), 2);
      const mx = mapX(state.thetaDeg), my = mapY(curE);
      svgPlot.appendChild(el('line', { x1: mx.toFixed(1), y1: pB, x2: mx.toFixed(1), y2: my.toFixed(1), stroke: PINK, 'stroke-width': 1, 'stroke-dasharray': '2,2', opacity: 0.6 }));
      svgPlot.appendChild(el('circle', { cx: mx.toFixed(1), cy: my.toFixed(1), r: 4.4, fill: PINK, stroke: '#ffffff', 'stroke-width': 1.2 }));

      // Axis ticks
      [-30, 0, 30].forEach((d) => {
        const tx = mapX(d);
        svgPlot.appendChild(el('text', { x: tx.toFixed(1), y: pB + 14, 'font-size': 9.5, fill: SLATE, 'text-anchor': 'middle' }, `${d > 0 ? '+' : ''}${d}°`));
      });
      svgPlot.appendChild(el('text', { x: pL - 5, y: pB + 3, 'font-size': 9, fill: SLATE, 'text-anchor': 'end' }, '0'));
      svgPlot.appendChild(el('text', { x: pL - 5, y: pT + 8, 'font-size': 9, fill: SLATE, 'text-anchor': 'end' }, '0.4'));
      svgPlot.appendChild(el('text', { x: pL + 4, y: pT + 8, 'font-size': 9, fill: '#9aa3ad' }, 'meV/f.u.'));

      // Divider
      svgPlot.appendChild(el('line', { x1: 14, y1: 164, x2: 326, y2: 164, stroke: GRID, 'stroke-width': 1 }));

      // Exact site share bars
      svgPlot.appendChild(el('text', { x: 14, y: 184, 'font-size': 10, 'font-weight': 700, fill: SLATE }, 'SITE DECOMPOSITION (K₁ = +1.441 meV/f.u.)'));
      const barX = 14, barW = 312;
      const colors = { Co3g: PINK, Co2c: PINK_MED, Y1a: SLATE_DARK };
      Y.sites.forEach((s, idx) => {
        const y = 205 + idx * 31;
        const active = state.site === 'all' || state.site === s.id;
        const op = active ? 1 : 0.25;
        const g = el('g', { opacity: op });
        g.appendChild(el('text', { x: barX, y, 'font-size': 10.5, 'font-weight': active ? 700 : 400, fill: INK }, `${s.label} (${s.count} ${s.count === 1 ? 'atom' : 'atoms'})`));
        g.appendChild(el('text', { x: barX + barW, y, 'font-size': 10.5, 'font-weight': 700, fill: s.id === 'Co3g' ? PINK : SLATE, 'text-anchor': 'end' }, `+${s.meV.toFixed(3)} meV · ${s.pct.toFixed(1)}%`));
        g.appendChild(el('rect', { x: barX, y: y + 6, width: barW, height: 6, fill: '#f1f3f6' }));
        g.appendChild(el('rect', { x: barX, y: y + 6, width: Math.max(3, (barW * s.pct) / 100).toFixed(1), height: 6, fill: colors[s.id] }));
        svgPlot.appendChild(g);
      });
    }

    function updateReadout() {
      const s = state.thetaDeg;
      out.textContent = `${s > 0 ? '+' : ''}${s}°`;
      const sin2 = Math.pow(Math.sin((s * Math.PI) / 180), 2);
      const dE = Y.K1_meV * sin2;
      const e3g = Y.sites[0].meV * sin2;
      const e2c = Y.sites[1].meV * sin2;
      const eY = Y.sites[2].meV * sin2;
      if (s === 0) {
        readout.textContent = `At θ = 0° (c axis), single-orientation DFPT gives K₁ = +1.441 meV/f.u., split across Co 3g (+0.877 meV), Co 2c (+0.524 meV), and Y 1a (+0.041 meV).`;
      } else {
        readout.textContent = `At θ = ${s > 0 ? '+' : ''}${s}°, the quadratic anisotropy energy rises by +${dE.toFixed(3)} meV/f.u. (Co 3g +${e3g.toFixed(3)}, Co 2c +${e2c.toFixed(3)}, and Y 1a +${eY.toFixed(3)} meV).`;
      }
    }

    function renderAll() {
      renderCrystal();
      renderPlot();
      updateReadout();
    }

    attachSvgOrbit(svgCrys, state, renderCrystal);

    slider.addEventListener('input', () => {
      state.thetaDeg = Number(slider.value);
      renderAll();
    });

    // Click/drag on curvature plot to set theta directly
    let scrubbing = false;
    function setThetaFromPointer(e) {
      const rect = svgPlot.getBoundingClientRect();
      const xSvg = ((e.clientX - rect.left) / rect.width) * 340;
      const frac = Math.max(-1, Math.min(1, (xSvg - (pL + pR) / 2) / ((pR - pL) / 2)));
      state.thetaDeg = Math.round(frac * 30);
      slider.value = String(state.thetaDeg);
      renderAll();
    }
    svgPlot.addEventListener('pointerdown', (e) => {
      const rect = svgPlot.getBoundingClientRect();
      const ySvg = ((e.clientY - rect.top) / rect.height) * 300;
      if (ySvg > 160) return;
      e.preventDefault();
      scrubbing = true;
      svgPlot.setPointerCapture(e.pointerId);
      setThetaFromPointer(e);
    });
    svgPlot.addEventListener('pointermove', (e) => { if (scrubbing) setThetaFromPointer(e); });
    svgPlot.addEventListener('pointerup', () => { scrubbing = false; });
    svgPlot.addEventListener('pointercancel', () => { scrubbing = false; });

    root.querySelectorAll('[data-k1-site]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.site = btn.dataset.k1Site;
        root.querySelectorAll('[data-k1-site]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderAll();
      });
    });

    renderAll();
  }

  // =========================================================================
  // FIGURE 3: Exact Rare-Earth Coordination Cages + Real H100 K1(T) CI Curves
  // =========================================================================
  function initOpenCoreWidget() {
    const svgCrys = document.getElementById('vyv-oc-crystal');
    const svgPlot = document.getElementById('vyv-oc-plot');
    const slider = document.getElementById('vyv-oc-temp');
    const out = document.getElementById('vyv-oc-temp-out');
    const readout = document.getElementById('vyv-oc-readout');
    const root = document.getElementById('figure-opencore');
    if (!svgCrys || !svgPlot || !slider || !DATA.opencore) return;

    const state = {
      yaw: 0.52,
      pitch: 0.28,
      siteKey: 'nd4f',
      tempK: Number(slider.value),
    };

    function interpCurve(curve, T) {
      if (T <= curve[0].T) return curve[0];
      if (T >= curve[curve.length - 1].T) return curve[curve.length - 1];
      for (let i = 0; i < curve.length - 1; i++) {
        const a = curve[i], b = curve[i + 1];
        if (T >= a.T && T <= b.T) {
          const f = (T - a.T) / (b.T - a.T);
          return {
            T,
            K1: a.K1 + (b.K1 - a.K1) * f,
            K1_meV: a.K1_meV + (b.K1_meV - a.K1_meV) * f,
            theta: a.theta + (b.theta - a.theta) * f,
          };
        }
      }
      return curve[0];
    }

    function renderCrystal() {
      clear(svgCrys);
      const M = DATA.opencore[state.siteKey];
      const cur = interpCurve(M.curve, state.tempK);
      const thetaRad = (cur.theta * Math.PI) / 180;
      const cx = 150, cy = 152, sc = 33.5;

      svgCrys.appendChild(el('rect', { x: 0.5, y: 0.5, width: 299, height: 299, fill: '#ffffff', stroke: GRID }));
      svgCrys.appendChild(el('text', { x: 12, y: 20, 'font-size': 10, 'font-weight': 700, fill: SLATE }, `${M.label} · ${M.spacegroup}`));
      svgCrys.appendChild(el('text', { x: 12, y: 288, 'font-size': 9.5, fill: '#9aa3ad' }, 'Drag to rotate'));

      // Reference c axis
      const pZ0 = project([0, 0, -3.5], state.yaw, state.pitch, sc, cx, cy);
      const pZ1 = project([0, 0, 3.65], state.yaw, state.pitch, sc, cx, cy);
      svgCrys.appendChild(el('line', {
        x1: pZ0[0].toFixed(1), y1: pZ0[1].toFixed(1), x2: pZ1[0].toFixed(1), y2: pZ1[1].toFixed(1),
        stroke: '#9aa3ad', 'stroke-width': 0.9, 'stroke-dasharray': '3,3'
      }));
      svgCrys.appendChild(el('text', {
        x: pZ1[0].toFixed(1), y: (pZ1[1] - 5).toFixed(1),
        'font-size': 10.5, 'font-weight': 700, fill: SLATE, 'text-anchor': 'middle'
      }, 'c'));

      // Project real neighbor cage
      const pAtoms = M.atoms.map((a) => project(a.pos, state.yaw, state.pitch, sc, cx, cy));
      const p0 = pAtoms[0];

      // Cage polyhedron edges
      const edgeGroup = el('g');
      M.edges.forEach(([i, j]) => {
        const a = pAtoms[i], b = pAtoms[j];
        const zAvg = 0.5 * (a[2] + b[2]);
        edgeGroup.appendChild(el('line', {
          x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1),
          stroke: zAvg > 0 ? '#cbd5e1' : '#e6ebf0',
          'stroke-width': zAvg > 0 ? 0.85 : 0.6
        }));
      });
      svgCrys.appendChild(edgeGroup);

      // Split neighbor atoms behind vs in front of the central 4f core
      const neighbors = M.atoms.slice(1).map((a, idx) => ({ a, p: pAtoms[idx + 1] }));
      neighbors.sort((u, v) => u.p[2] - v.p[2]);

      const drawNeighbor = (parent, item) => {
        const { a, p } = item;
        const dN = Math.max(0, Math.min(1, (p[2] + 3.6) / 7.2));
        const op = 0.45 + 0.52 * dN;
        const isB = a.sym === 'B';
        const r = (isB ? 3.8 : 5.2) * (0.86 + 0.22 * dN);
        parent.appendChild(el('circle', {
          cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: r.toFixed(2),
          fill: isB ? '#94a3b8' : SLATE_DARK, 'fill-opacity': op.toFixed(3),
          stroke: '#ffffff', 'stroke-width': 0.8
        }));
      };

      const backGroup = el('g');
      neighbors.filter((n) => n.p[2] < 0).forEach((n) => drawNeighbor(backGroup, n));
      svgCrys.appendChild(backGroup);

      // Crisp wireframe Pauli orthogonalization sphere (r = 1.55 A, 3 great circles)
      const pauliGroup = el('g');
      const rPauli = 1.55;
      for (let g = 0; g < 3; g++) {
        const pts = [];
        for (let s = 0; s <= 40; s++) {
          const ang = (s / 40) * Math.PI * 2;
          let p3;
          if (g === 0) p3 = [rPauli * Math.cos(ang), rPauli * Math.sin(ang), 0];
          else if (g === 1) p3 = [rPauli * Math.cos(ang), 0, rPauli * Math.sin(ang)];
          else p3 = [0, rPauli * Math.cos(ang), rPauli * Math.sin(ang)];
          const pr = project(p3, state.yaw, state.pitch, sc, cx, cy);
          pts.push(`${pr[0].toFixed(1)},${pr[1].toFixed(1)}`);
        }
        pauliGroup.appendChild(el('polyline', {
          points: pts.join(' '), fill: 'none',
          stroke: PINK, 'stroke-width': 0.85, 'stroke-dasharray': '3,3', opacity: 0.48
        }));
      }
      svgCrys.appendChild(pauliGroup);

      // Crisp 3D angular 4f charge cloud wireframe (oblate Nd3+ vs prolate Sm3+) tilted to theta_eq(T)
      const cloudGroup = el('g');
      for (let m = 0; m < 8; m++) {
        const phi = (m / 8) * Math.PI;
        const pts = [];
        for (let s = 0; s <= 32; s++) {
          const alpha = (s / 32) * Math.PI * 2;
          const ca = Math.cos(alpha), sa = Math.sin(alpha);
          const rad = M.shape === 'oblate' ? 0.56 + 0.62 * sa * sa : 0.44 + 0.78 * ca * ca;
          const tilted = rotTiltY([rad * sa * Math.cos(phi), rad * sa * Math.sin(phi), rad * ca], thetaRad);
          const pr = project(tilted, state.yaw, state.pitch, sc, cx, cy);
          pts.push(`${pr[0].toFixed(1)},${pr[1].toFixed(1)}`);
        }
        cloudGroup.appendChild(el('polygon', {
          points: pts.join(' '),
          fill: PINK, 'fill-opacity': 0.05,
          stroke: PINK, 'stroke-width': 0.85, 'stroke-opacity': 0.65
        }));
      }
      svgCrys.appendChild(cloudGroup);

      // Central rare-earth nucleus + equilibrium J vector tilted by theta_eq(T)
      svgCrys.appendChild(el('circle', { cx: p0[0].toFixed(1), cy: p0[1].toFixed(1), r: 4.5, fill: PINK, stroke: '#ffffff', 'stroke-width': 1 }));
      const jTip = project(rotTiltY([0, 0, 2.55], thetaRad), state.yaw, state.pitch, sc, cx, cy);
      appendArrow(svgCrys, p0[0], p0[1], jTip[0], jTip[1], INK, 2.0, 6.5, 0.95);
      svgCrys.appendChild(el('text', {
        x: (jTip[0] + 6).toFixed(1), y: (jTip[1] + 2).toFixed(1),
        'font-size': 10.5, 'font-weight': 700, fill: INK
      }, 'J'));

      const frontGroup = el('g');
      neighbors.filter((n) => n.p[2] >= 0).forEach((n) => drawNeighbor(frontGroup, n));
      svgCrys.appendChild(frontGroup);

      // Minimal bottom-right key
      const metalLbl = state.siteKey === 'smco5' ? '18 Co' : (state.siteKey === 'nd4f' ? '16 Fe · 2 B' : '16 Fe · 1 B');
      svgCrys.appendChild(el('text', { x: 288, y: 288, 'font-size': 9.5, fill: SLATE, 'text-anchor': 'end' }, metalLbl));
    }

    const pL = 44, pR = 320, pT = 40, pB = 212;

    function renderPlot() {
      clear(svgPlot);
      const M = DATA.opencore[state.siteKey];
      const cur = interpCurve(M.curve, state.tempK);

      svgPlot.appendChild(el('rect', { x: 0.5, y: 0.5, width: 339, height: 299, fill: '#ffffff', stroke: GRID }));
      svgPlot.appendChild(el('text', { x: 14, y: 20, 'font-size': 10, 'font-weight': 700, fill: SLATE }, '14-ORBITAL CI · K₁(T) IN MJ/m³'));

      const isNd = state.siteKey !== 'smco5';
      const yMin = isNd ? -18 : 0;
      const yMax = isNd ? 10 : 44;
      const mapX = (T) => pL + ((T - 10) / 290) * (pR - pL);
      const mapY = (v) => pB - ((v - yMin) / (yMax - yMin)) * (pB - pT);

      // Subtle plot frame & gridlines
      svgPlot.appendChild(el('rect', { x: pL, y: pT, width: pR - pL, height: pB - pT, fill: 'none', stroke: GRID }));
      const yTicks = isNd ? [-15, -10, -5, 0, 5] : [0, 10, 20, 30, 40];
      yTicks.forEach((v) => {
        const y = mapY(v);
        svgPlot.appendChild(el('line', {
          x1: pL, y1: y.toFixed(1), x2: pR, y2: y.toFixed(1),
          stroke: v === 0 ? '#9aa3ad' : '#f1f3f6',
          'stroke-width': v === 0 ? 1 : 0.8,
          'stroke-dasharray': v === 0 ? '3,3' : 'none'
        }));
        svgPlot.appendChild(el('text', { x: pL - 6, y: (y + 3).toFixed(1), 'font-size': 9, fill: SLATE, 'text-anchor': 'end' }, String(v)));
      });

      // T_SR vertical guide for Nd2Fe14B
      if (M.T_SR_K) {
        const xSr = mapX(M.T_SR_K);
        svgPlot.appendChild(el('line', {
          x1: xSr.toFixed(1), y1: pT, x2: xSr.toFixed(1), y2: pB,
          stroke: PINK, 'stroke-width': 1, 'stroke-dasharray': '2.5,2.5', opacity: 0.65
        }));
        const lbl = el('text', { x: (xSr + 5).toFixed(1), y: pT + 14, 'font-size': 9.5, 'font-weight': 700, fill: PINK });
        lbl.appendChild(el('tspan', {}, 'T'));
        lbl.appendChild(el('tspan', { dy: 2.5, 'font-size': 7 }, 'SR'));
        lbl.appendChild(el('tspan', { dy: -2.5 }, ' 124.9 K'));
        svgPlot.appendChild(lbl);
      }

      // Exact CI polyline + computed data points (10 K to 300 K)
      const plotPts = M.curve.filter((pt) => pt.T <= 300);
      const pts = plotPts.map((pt) => `${mapX(pt.T).toFixed(1)},${mapY(pt.K1).toFixed(1)}`).join(' ');
      svgPlot.appendChild(el('polyline', { points: pts, fill: 'none', stroke: PINK, 'stroke-width': 1.8 }));
      plotPts.forEach((pt) => {
        svgPlot.appendChild(el('circle', {
          cx: mapX(pt.T).toFixed(1), cy: mapY(pt.K1).toFixed(1), r: 2.2, fill: PINK, opacity: 0.45
        }));
      });

      // Active temperature crosshair & dot
      const mx = mapX(state.tempK), my = mapY(cur.K1);
      svgPlot.appendChild(el('line', { x1: mx.toFixed(1), y1: pB, x2: mx.toFixed(1), y2: my.toFixed(1), stroke: PINK, 'stroke-width': 1, 'stroke-dasharray': '2,2', opacity: 0.55 }));
      svgPlot.appendChild(el('circle', { cx: mx.toFixed(1), cy: my.toFixed(1), r: 4.5, fill: PINK, stroke: '#ffffff', 'stroke-width': 1.3 }));

      // X ticks
      [10, 100, 200, 300].forEach((tk) => {
        svgPlot.appendChild(el('text', { x: mapX(tk).toFixed(1), y: pB + 14, 'font-size': 9.5, fill: SLATE, 'text-anchor': 'middle' }, `${tk} K`));
      });

      // Clean summary metadata rows below chart
      svgPlot.appendChild(el('line', { x1: 14, y1: 238, x2: 326, y2: 238, stroke: GRID }));
      const row1Y = 258, row2Y = 278;
      svgPlot.appendChild(el('text', { x: 14, y: row1Y, 'font-size': 10.5, fill: SLATE }, `Wybourne B₂₀ ${M.B20_meV > 0 ? '+' : ''}${M.B20_meV.toFixed(2)} meV · B_ex ${M.Bex_T.toFixed(1)} T`.replace('B_ex', 'Bₑₓ')));
      svgPlot.appendChild(el('text', { x: 326, y: row1Y, 'font-size': 10.5, 'font-weight': 700, fill: PINK, 'text-anchor': 'end' }, `K₁ = ${cur.K1 >= 0 ? '+' : ''}${cur.K1.toFixed(2)} MJ/m³`));
      svgPlot.appendChild(el('text', { x: 14, y: row2Y, 'font-size': 10.5, fill: SLATE }, M.ion));
      svgPlot.appendChild(el('text', { x: 326, y: row2Y, 'font-size': 10.5, 'font-weight': 700, fill: INK, 'text-anchor': 'end' }, `θ_eq = ${cur.theta.toFixed(1)}°`.replace('θ_eq', 'θ')));
    }

    function updateReadout() {
      const M = DATA.opencore[state.siteKey];
      const cur = interpCurve(M.curve, state.tempK);
      out.textContent = `${Math.round(state.tempK)} K`;
      if (M.T_SR_K) {
        const phase = cur.theta > 0.5 ? `canted easy-cone phase (θ = ${cur.theta.toFixed(1)}°)` : 'uniaxial c-axis phase (θ = 0.0°)';
        readout.textContent = `${M.label} at ${Math.round(state.tempK)} K sits in the ${phase} with total K₁ = ${cur.K1 >= 0 ? '+' : ''}${cur.K1.toFixed(2)} MJ/m³ (${cur.K1_meV >= 0 ? '+' : ''}${cur.K1_meV.toFixed(2)} meV/f.u.).`;
      } else {
        readout.textContent = `${M.label} at ${Math.round(state.tempK)} K remains locked along the c axis (θ = 0.0°) with total K₁ = +${cur.K1.toFixed(2)} MJ/m³ (+${cur.K1_meV.toFixed(2)} meV/f.u.).`;
      }
    }

    function renderAll() {
      renderCrystal();
      renderPlot();
      updateReadout();
    }

    attachSvgOrbit(svgCrys, state, renderCrystal);

    slider.addEventListener('input', () => {
      state.tempK = Number(slider.value);
      renderAll();
    });

    // Click/drag on K1(T) plot to scrub temperature
    let scrubbing = false;
    function setTempFromPointer(e) {
      const rect = svgPlot.getBoundingClientRect();
      const xSvg = ((e.clientX - rect.left) / rect.width) * 340;
      const frac = Math.max(0, Math.min(1, (xSvg - pL) / (pR - pL)));
      state.tempK = Math.round((10 + frac * 290) / 5) * 5;
      slider.value = String(state.tempK);
      renderAll();
    }
    svgPlot.addEventListener('pointerdown', (e) => {
      const rect = svgPlot.getBoundingClientRect();
      const ySvg = ((e.clientY - rect.top) / rect.height) * 300;
      if (ySvg > pB + 15) return;
      e.preventDefault();
      scrubbing = true;
      svgPlot.setPointerCapture(e.pointerId);
      setTempFromPointer(e);
    });
    svgPlot.addEventListener('pointermove', (e) => { if (scrubbing) setTempFromPointer(e); });
    svgPlot.addEventListener('pointerup', () => { scrubbing = false; });
    svgPlot.addEventListener('pointercancel', () => { scrubbing = false; });

    root.querySelectorAll('[data-oc-site]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.siteKey = btn.dataset.ocSite;
        root.querySelectorAll('[data-oc-site]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderAll();
      });
    });

    renderAll();
  }

  initK1Widget();
  initOpenCoreWidget();
})();
