/* GPAC visual white paper: crystal build animations (anime.js v3).
   Progressive enhancement: SVGs render final state without JS;
   animations rewind and replay on scroll.
   Respects prefers-reduced-motion. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasAnime = typeof anime !== 'undefined';
  var animate = hasAnime && !reduced;

  function once(el, cb, threshold) {
    if (!('IntersectionObserver' in window)) { cb(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.disconnect(); cb(); }
      });
    }, { threshold: threshold || 0.25 });
    io.observe(el);
  }

  var configs = [
    {
      svgId: 'gpac-anim-nacl',
      prefix: 'nacl',
      lines: ['nacl-line-hall','nacl-line-gram','nacl-line-orb1','nacl-line-orb2','nacl-line-end'],
      atomClasses: ['.ga-na','.ga-cl']
    },
    {
      svgId: 'gpac-anim-tio2',
      prefix: 'tio2',
      lines: ['tio2-line-hall','tio2-line-gram','tio2-line-orb1','tio2-line-orb2','tio2-line-end'],
      atomClasses: ['.ga-o','.ga-ti'],
      paramClass: '.ga-o',
      paramId: 'tio2-param'
    },
    {
      svgId: 'gpac-anim-heusler',
      prefix: 'heus',
      lines: ['heus-line-hall','heus-line-gram','heus-line-orb1','heus-line-orb2','heus-line-orb3','heus-line-end'],
      atomClasses: ['.ga-al','.ga-mn','.ga-cu']
    }
  ];

  function showFinal(svg, cfg) {
    svg.querySelectorAll('.ga-line').forEach(function (g) { g.setAttribute('opacity', '1'); });
    cfg.atomClasses.forEach(function (cls) {
      svg.querySelectorAll(cls).forEach(function (c) {
        var d = +(c.getAttribute('data-depth') || 1);
        c.setAttribute('opacity', String(d));
        var dcx = c.getAttribute('data-cx');
        var dcy = c.getAttribute('data-cy');
        if (dcx) c.setAttribute('cx', dcx);
        if (dcy) c.setAttribute('cy', dcy);
      });
    });
    var cell = svg.querySelector('#' + cfg.prefix + '-cell');
    if (cell) cell.setAttribute('opacity', '1');
    var sha = svg.querySelector('#' + cfg.prefix + '-sha');
    if (sha) sha.setAttribute('opacity', '1');
    var legend = svg.querySelector('#' + cfg.prefix + '-legend');
    if (legend) legend.setAttribute('opacity', '1');
    if (cfg.paramId) {
      var p = svg.querySelector('#' + cfg.paramId);
      if (p) p.setAttribute('opacity', '1');
    }
    svg.querySelectorAll('.ga-line rect').forEach(function (r) {
      r.setAttribute('fill-opacity', '0.03');
    });
  }

  function setupAnimation(cfg) {
    var svg = document.getElementById(cfg.svgId);
    if (!svg) return;
    if (!animate) { showFinal(svg, cfg); return; }

    function runBuild() {
      svg.querySelectorAll('.ga-line').forEach(function (g) {
        g.setAttribute('opacity', '0.35');
        var r = g.querySelector('rect');
        if (r) { r.setAttribute('fill', '#000'); r.setAttribute('fill-opacity', '0'); }
      });
      cfg.atomClasses.forEach(function (cls) {
        svg.querySelectorAll(cls).forEach(function (c) {
          c.setAttribute('opacity', '0');
          if (c.hasAttribute('data-start-cx')) {
            c.setAttribute('cx', c.getAttribute('data-start-cx'));
            c.setAttribute('cy', c.getAttribute('data-start-cy'));
          }
        });
      });
      anime.set('#' + cfg.prefix + '-cell', { opacity: 0 });
      anime.set('#' + cfg.prefix + '-sha', { opacity: 0 });
      anime.set('#' + cfg.prefix + '-legend', { opacity: 0 });
      if (cfg.paramId) anime.set('#' + cfg.paramId, { opacity: 0 });

      var tl = anime.timeline({ easing: 'easeOutQuad' });
      var t = 400;

      function hl(lineId) {
        var line = svg.querySelector('#' + lineId);
        if (!line) return;
        tl.add({ targets: line, opacity: 1, duration: 200 }, t);
        var rect = line.querySelector('rect');
        if (rect) tl.add({ targets: rect, fillOpacity: [0.08, 0.03], duration: 600, easing: 'easeOutCubic' }, t);
        line.querySelectorAll('text').forEach(function (tx) {
          if (tx.getAttribute('fill') === '#555')
            tl.add({ targets: tx, fill: ['#FF0860', '#333'], duration: 500 }, t);
        });
      }

      var li = cfg.lines;
      /* HALL -> cell */
      hl(li[0]);
      tl.add({ targets: '#' + cfg.prefix + '-cell', opacity: [0, 1], duration: 600, easing: 'easeOutCubic' }, t + 300);
      t += 1100;

      /* GRAM -> pulse */
      hl(li[1]);
      tl.add({ targets: '#' + cfg.prefix + '-cell', scale: [0.93, 1.0], duration: 500, easing: 'easeOutElastic(1, .6)' }, t + 300);
      t += 1300;

      /* ORB lines -> atom groups */
      var orbStart = 2, orbEnd = li.length - 2;
      for (var oi = orbStart; oi <= orbEnd; oi++) {
        var gi = oi - orbStart;
        hl(li[oi]);
        var cls = cfg.atomClasses[gi];
        if (cls) {
          var atoms = svg.querySelectorAll(cls);
          var bt = t + 300;
          atoms.forEach(function (atom, ai) {
            var tr = +(atom.getAttribute('r') || 7);
            var depth = +(atom.getAttribute('data-depth') || 1);
            tl.add({
              targets: atom, opacity: [0, depth], r: [0, tr],
              duration: 280, easing: 'easeOutBack'
            }, bt + ai * 55);
          });
          if (cls === cfg.paramClass) {
            var slideT = bt + atoms.length * 55 + 200;
            atoms.forEach(function (oa) {
              var dcx = oa.getAttribute('data-cx');
              var dcy = oa.getAttribute('data-cy');
              if (dcx && dcy)
                tl.add({ targets: oa, cx: +dcx, cy: +dcy, duration: 600, easing: 'easeInOutQuad' }, slideT);
            });
            if (cfg.paramId)
              tl.add({ targets: '#' + cfg.paramId, opacity: [0, 1], duration: 300 }, slideT + 100);
            t = slideT + 800;
          } else {
            t += 300 + atoms.length * 55 + 400;
          }
        } else { t += 800; }
      }

      /* END -> SHA + legend */
      hl(li[li.length - 1]);
      tl.add({ targets: '#' + cfg.prefix + '-sha', opacity: [0, 1], duration: 500 }, t + 300);
      tl.add({ targets: '#' + cfg.prefix + '-legend', opacity: [0, 1], duration: 400 }, t + 400);

      tl.finished.then(function () { setTimeout(runBuild, 4000); });
    }

    once(svg, runBuild, 0.25);
  }

  configs.forEach(setupAnimation);
})();

/* GPAC authoring visuals: exact 3D orthographic animations for the screw-column
   array (screw-array.json) and hinged cubes (hinge.json).
   Supports scroll-triggered playback, interactive 3D drag-to-orbit on the
   Oblique panel, click-to-replay, prefers-reduced-motion, and clean printing. */
(function () {
  'use strict';
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          node.setAttribute(k, String(attrs[k]));
        }
      }
    }
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function clamp01(t) { return t < 0 ? 0 : (t > 1 ? 1 : t); }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeOutBack(t) {
    t = clamp01(t);
    var c1 = 1.45, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixRGB(c1, c2, t) {
    return 'rgb(' +
      Math.round(lerp(c1[0], c2[0], t)) + ',' +
      Math.round(lerp(c1[1], c2[1], t)) + ',' +
      Math.round(lerp(c1[2], c2[2], t)) + ')';
  }
  function mixRGBA(c1, c2, t, a) {
    return 'rgba(' +
      Math.round(lerp(c1[0], c2[0], t)) + ',' +
      Math.round(lerp(c1[1], c2[1], t)) + ',' +
      Math.round(lerp(c1[2], c2[2], t)) + ',' + a.toFixed(3) + ')';
  }

  var PINK = [255, 8, 96];
  var SLATE = [51, 65, 85];
  var INK = [31, 41, 55];

  function project3D(pt, center, yaw, pitch, scale, cx, cy) {
    var x = pt[0] - center[0], y = pt[1] - center[1], z = pt[2] - center[2];
    var cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = x * cyaw - y * syaw;
    var y1 = x * syaw + y * cyaw;
    return [
      cx + x1 * scale,
      cy - (z * cp + y1 * sp) * scale,
      -y1 * cp + z * sp
    ];
  }

  function isFront(p0, p1, p2) {
    return ((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0])) < 0;
  }

  function faceLight(v0, v1, v2, yaw, pitch) {
    var ax = v1[0] - v0[0], ay = v1[1] - v0[1], az = v1[2] - v0[2];
    var bx = v2[0] - v0[0], by = v2[1] - v0[1], bz = v2[2] - v0[2];
    var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= len; ny /= len; nz /= len;
    var cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var nx1 = nx * cyaw - ny * syaw;
    var ny1 = nx * syaw + ny * cyaw;
    var nxc = nx1;
    var nyc = nz * cp + ny1 * sp;
    var nzc = -ny1 * cp + nz * sp;
    /* Key light from upper-left-front */
    var dot = nxc * -0.32 + nyc * 0.55 + nzc * 0.77;
    return clamp01(0.5 + 0.5 * dot);
  }

  function bindOrbitAndLoop(cfg) {
    var svg = cfg.svg;
    var hit = cfg.hit;
    var hint = cfg.hint;
    var state = {
      yaw: cfg.defaultYaw,
      pitch: cfg.defaultPitch,
      userOrbited: false,
      dragging: false,
      moved: false,
      startX: 0,
      startY: 0,
      startYaw: 0,
      startPitch: 0,
      elapsed: reduced ? cfg.holdTime : 0,
      inView: false,
      running: false,
      raf: 0,
      lastTs: 0
    };

    function renderNow() {
      cfg.render(state.elapsed, state.yaw, state.pitch, state.userOrbited);
    }

    function step(ts) {
      if (!state.running) return;
      if (state.lastTs) {
        var dt = Math.min((ts - state.lastTs) / 1000, 0.05);
        if (!reduced) {
          state.elapsed = (state.elapsed + dt) % cfg.cycleDuration;
        }
      }
      state.lastTs = ts;
      renderNow();
      if (!reduced || state.dragging) {
        state.raf = requestAnimationFrame(step);
      } else {
        state.running = false;
      }
    }

    function startLoop() {
      if (state.running || document.hidden || !state.inView) return;
      if (reduced && !state.dragging) { renderNow(); return; }
      state.running = true;
      state.lastTs = 0;
      state.raf = requestAnimationFrame(step);
    }

    function stopLoop() {
      state.running = false;
      if (state.raf) cancelAnimationFrame(state.raf);
      state.raf = 0;
      state.lastTs = 0;
    }

    function replay() {
      state.yaw = cfg.defaultYaw;
      state.pitch = cfg.defaultPitch;
      state.userOrbited = false;
      state.elapsed = reduced ? cfg.holdTime : 0;
      if (cfg.onReplay) cfg.onReplay();
      renderNow();
      if (!reduced && state.inView) startLoop();
    }

    if (hit) {
      hit.addEventListener('pointerdown', function (e) {
        state.dragging = true;
        state.moved = false;
        state.startX = e.clientX;
        state.startY = e.clientY;
        state.startYaw = state.yaw;
        state.startPitch = state.pitch;
        hit.style.cursor = 'grabbing';
        if (hit.setPointerCapture) hit.setPointerCapture(e.pointerId);
      });
      hit.addEventListener('pointermove', function (e) {
        if (!state.dragging) return;
        var dx = e.clientX - state.startX;
        var dy = e.clientY - state.startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          state.moved = true;
          state.userOrbited = true;
        }
        state.yaw = state.startYaw + dx * 0.012;
        state.pitch = Math.max(0.14, Math.min(1.18, state.startPitch + dy * 0.01));
        renderNow();
      });
      var endDrag = function (e) {
        if (!state.dragging) return;
        state.dragging = false;
        hit.style.cursor = 'grab';
        if (hit.releasePointerCapture) {
          try { hit.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        if (!state.moved && !reduced) replay();
      };
      hit.addEventListener('pointerup', endDrag);
      hit.addEventListener('pointercancel', endDrag);
    }

    if (hint) {
      if (reduced) {
        hint.textContent = 'drag 3D';
      } else {
        hint.addEventListener('click', replay);
      }
    }

    /* Render initial state synchronously to prevent blank flash */
    renderNow();

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          state.inView = entry.isIntersecting;
          if (state.inView) {
            startLoop();
          } else {
            stopLoop();
          }
        });
      }, { threshold: 0.15 });
      io.observe(svg);
    } else {
      state.inView = true;
      startLoop();
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop();
      else if (state.inView) startLoop();
    });

    window.addEventListener('beforeprint', function () {
      stopLoop();
      if (hint) hint.style.display = 'none';
      cfg.render(cfg.holdTime, cfg.defaultYaw, cfg.defaultPitch, true);
    });
    window.addEventListener('afterprint', function () {
      if (hint) hint.style.display = '';
      if (state.inView && !reduced) startLoop();
    });

    return {
      renderNow: renderNow,
      startLoop: startLoop,
      replay: replay
    };
  }

  /* ==================== 1. Screw-column array ==================== */
  (function initScrewArray() {
    var svg = document.getElementById('gpac-anim-screw');
    if (!svg) return;

    var g3d = document.getElementById('screw-3d');
    var gab = document.getElementById('screw-ab');
    var gac = document.getElementById('screw-ac');
    var phaseEl = document.getElementById('screw-phase');
    var detailEl = document.getElementById('screw-detail');
    var hit = document.getElementById('screw-3d-hit');
    var hint = document.getElementById('screw-hint');

    /* Exact geometry from screw-array.json: cell 16 x 16 x 12,
       seed octahedron at (6, 4, 1.5), half-axes (1.5, 1.0, 1.2),
       screw axis at (4, 4, z), 90 deg + c/4 (3.0) per step. */
    var OCT_OFFSETS = [
      [-1.5, 0, 0], [1.5, 0, 0],
      [0, -1.0, 0], [0, 1.0, 0],
      [0, 0, -1.2], [0, 0, 1.2]
    ];
    var OCT_FACES = [
      [5, 1, 3], [5, 3, 0], [5, 0, 2], [5, 2, 1],
      [4, 3, 1], [4, 0, 3], [4, 2, 0], [4, 1, 2]
    ];
    var OCT_EDGES = [
      [1, 3], [3, 0], [0, 2], [2, 1],
      [5, 0], [5, 1], [5, 2], [5, 3],
      [4, 0], [4, 1], [4, 2], [4, 3]
    ];
    var BOX_CORNERS = [
      [0, 0, 0], [16, 0, 0], [16, 16, 0], [0, 16, 0],
      [0, 0, 12], [16, 0, 12], [16, 16, 12], [0, 16, 12]
    ];
    var BOX_EDGES = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];
    var BOX_CENTER = [8, 8, 6];

    function makeCage(stepFloat, dx, dy, scaleFactor, pinkMix, opacity) {
      var ang = stepFloat * (Math.PI / 2);
      var ca = Math.cos(ang), sa = Math.sin(ang);
      var cx = 4 + 2 * ca + dx;
      var cy = 4 + 2 * sa + dy;
      var cz = 1.5 + stepFloat * 3.0;
      var verts = [];
      for (var i = 0; i < 6; i++) {
        var o = OCT_OFFSETS[i];
        verts.push([
          cx + (o[0] * ca - o[1] * sa) * scaleFactor,
          cy + (o[0] * sa + o[1] * ca) * scaleFactor,
          cz + o[2] * scaleFactor
        ]);
      }
      return {
        center: [cx, cy, cz],
        verts: verts,
        pinkMix: pinkMix,
        opacity: opacity,
        frontRow: dy < 0.01
      };
    }

    function toAB(pt) {
      return [233 + (pt[0] / 16) * 134, 175 - (pt[1] / 16) * 134];
    }
    function toAC(pt) {
      return [442 + (pt[0] / 16) * 140, 162 - (pt[2] / 12) * 105];
    }

    function drawOct3D(parent, cage, yaw, pitch) {
      var proj = [];
      for (var i = 0; i < 6; i++) {
        proj.push(project3D(cage.verts[i], BOX_CENTER, yaw, pitch, 5.9, 97, 107));
      }
      var g = el('g', { opacity: cage.opacity.toFixed(3) });
      var pm = cage.pinkMix;
      var strokeCol = mixRGB(SLATE, PINK, pm);
      var dotCol = mixRGB(INK, PINK, pm);

      for (var fi = 0; fi < 8; fi++) {
        var f = OCT_FACES[fi];
        var p0 = proj[f[0]], p1 = proj[f[1]], p2 = proj[f[2]];
        if (!isFront(p0, p1, p2)) continue;
        var sh = faceLight(cage.verts[f[0]], cage.verts[f[1]], cage.verts[f[2]], yaw, pitch);
        var alpha = lerp(0.05 + 0.10 * sh, 0.10 + 0.18 * sh, pm);
        g.appendChild(el('polygon', {
          points: p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + ' ' +
                  p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' ' +
                  p2[0].toFixed(1) + ',' + p2[1].toFixed(1),
          fill: mixRGBA(SLATE, PINK, pm, alpha),
          stroke: strokeCol,
          'stroke-width': (0.55 + 0.15 * pm).toFixed(2),
          'stroke-linejoin': 'round'
        }));
      }
      var centerD = project3D(cage.center, BOX_CENTER, yaw, pitch, 5.9, 97, 107)[2];
      for (var vi = 0; vi < 6; vi++) {
        var isBackV = proj[vi][2] < centerD - 0.15;
        g.appendChild(el('circle', {
          cx: proj[vi][0].toFixed(1),
          cy: proj[vi][1].toFixed(1),
          r: (1.05 + 0.3 * pm).toFixed(2),
          fill: dotCol,
          opacity: isBackV ? '0.45' : '1'
        }));
      }
      parent.appendChild(g);
    }

    function drawOctAC(parent, cage) {
      var p = [];
      for (var i = 0; i < 6; i++) p.push(toAC(cage.verts[i]));
      var g = el('g', { opacity: cage.opacity.toFixed(3) });
      var pm = cage.pinkMix;
      var strokeCol = mixRGB(SLATE, PINK, pm);
      var dotCol = mixRGB(INK, PINK, pm);

      for (var fi = 0; fi < 8; fi++) {
        var f = OCT_FACES[fi];
        var p0 = p[f[0]], p1 = p[f[1]], p2 = p[f[2]];
        if (!isFront(p0, p1, p2)) continue;
        var sh = faceLight(cage.verts[f[0]], cage.verts[f[1]], cage.verts[f[2]], 0, 0);
        var alpha = lerp(0.06 + 0.10 * sh, 0.11 + 0.17 * sh, pm);
        g.appendChild(el('polygon', {
          points: p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + ' ' +
                  p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' ' +
                  p2[0].toFixed(1) + ',' + p2[1].toFixed(1),
          fill: mixRGBA(SLATE, PINK, pm, alpha),
          stroke: strokeCol,
          'stroke-width': (0.6 + 0.15 * pm).toFixed(2),
          'stroke-linejoin': 'round'
        }));
      }
      for (var vi = 0; vi < 6; vi++) {
        var isBack = cage.verts[vi][1] > cage.center[1] + 0.05;
        if (isBack) continue;
        g.appendChild(el('circle', {
          cx: p[vi][0].toFixed(1),
          cy: p[vi][1].toFixed(1),
          r: (1.1 + 0.25 * pm).toFixed(2),
          fill: dotCol
        }));
      }
      parent.appendChild(g);
    }

    function drawOct2D(parent, cage, projFn, orderIdx, apexIdx) {
      var p = [];
      for (var i = 0; i < 6; i++) p.push(projFn(cage.verts[i]));
      var g = el('g', { opacity: cage.opacity.toFixed(3) });
      var pm = cage.pinkMix;
      var strokeCol = mixRGB(SLATE, PINK, pm);
      var dotCol = mixRGB(INK, PINK, pm);
      var fillCol = mixRGBA(SLATE, PINK, pm, lerp(0.09, 0.19, pm));

      var pts = orderIdx.map(function (idx) {
        return p[idx][0].toFixed(1) + ',' + p[idx][1].toFixed(1);
      }).join(' ');
      g.appendChild(el('polygon', {
        points: pts,
        fill: fillCol,
        stroke: strokeCol,
        'stroke-width': (0.65 + 0.15 * pm).toFixed(2),
        'stroke-linejoin': 'round'
      }));
      /* Internal cross edges to apex */
      g.appendChild(el('line', {
        x1: p[orderIdx[0]][0].toFixed(1), y1: p[orderIdx[0]][1].toFixed(1),
        x2: p[orderIdx[2]][0].toFixed(1), y2: p[orderIdx[2]][1].toFixed(1),
        stroke: strokeCol, 'stroke-width': '0.45', 'stroke-opacity': '0.7'
      }));
      g.appendChild(el('line', {
        x1: p[orderIdx[1]][0].toFixed(1), y1: p[orderIdx[1]][1].toFixed(1),
        x2: p[orderIdx[3]][0].toFixed(1), y2: p[orderIdx[3]][1].toFixed(1),
        stroke: strokeCol, 'stroke-width': '0.45', 'stroke-opacity': '0.7'
      }));
      var vList = orderIdx.concat([apexIdx]);
      for (var k = 0; k < vList.length; k++) {
        var pt = p[vList[k]];
        g.appendChild(el('circle', {
          cx: pt[0].toFixed(1), cy: pt[1].toFixed(1),
          r: (1.1 + 0.25 * pm).toFixed(2),
          fill: dotCol
        }));
      }
      parent.appendChild(g);
    }

    var CYCLE = 11.4;
    var HOLD_T = 7.4;

    function renderScrew(t, baseYaw, pitch, userOrbited) {
      /* Global gentle fade-out in the final 0.7s before replay */
      var globalAlpha = 1;
      if (t > 10.6) globalAlpha = clamp01(1 - (t - 10.6) / 0.75);

      /* Gentle 3D turntable sway during hold when user hasn't orbited */
      var yaw = baseYaw;
      if (!userOrbited && t > 6.2 && t <= 10.6) {
        var swayPhase = (t - 6.2) / 4.4;
        yaw = baseYaw + Math.sin(swayPhase * Math.PI * 2) * 0.28;
      }

      /* Build active cages based on construction timeline:
         0.0 - 0.8s:  seed cage (step 0) pops in
         0.8 - 2.0s:  screw sweep 0 -> 1
         2.0 - 3.2s:  screw sweep 1 -> 2
         3.2 - 4.4s:  screw sweep 2 -> 3
         4.4 - 6.2s:  repeat [2, 2, 1] slides 3 sister columns into place
         6.2 - 10.6s: hold & gentle 3D sway */
      var cages = [];
      var pathPts = [];
      var showAxis = 0;
      var showBracket = 0;
      var closeDiamond = 0;

      if (t < 0.8) {
        var s0 = easeOutBack(t / 0.65);
        cages.push(makeCage(0, 0, 0, s0, 1, globalAlpha * clamp01(t / 0.25)));
        pathPts.push([6, 4, 1.5]);
        phaseEl.textContent = 'cage';
        detailEl.textContent = 'octahedron · 1 cage · 6 sites';
      } else if (t < 4.4) {
        showAxis = clamp01((t - 0.8) / 0.35);
        cages.push(makeCage(0, 0, 0, 1, 1, globalAlpha));
        pathPts.push([6, 4, 1.5]);
        var seg = Math.floor((t - 0.8) / 1.2); /* 0, 1, 2 */
        var u = easeInOutCubic(((t - 0.8) - seg * 1.2) / 1.05);
        for (var k = 1; k <= seg; k++) {
          var cPrev = makeCage(k, 0, 0, 1, 1, globalAlpha);
          cages.push(cPrev);
          pathPts.push(cPrev.center);
        }
        var moving = makeCage(seg + u, 0, 0, 1, 1, globalAlpha);
        cages.push(moving);
        pathPts.push(moving.center);
        showBracket = clamp01((t - 1.5) / 0.45);
        if (seg === 2 && u > 0.75) closeDiamond = clamp01((u - 0.75) / 0.25);
        var count = seg + 2;
        phaseEl.textContent = 'screw × 4';
        detailEl.textContent = '90° + c/4 · ' + count + ' cages · ' + (count * 6) + ' sites';
      } else {
        showAxis = Math.max(0, 1 - (t - 4.4) / 0.6);
        showBracket = 1;
        closeDiamond = 1;
        for (var j = 0; j < 4; j++) {
          var pc = makeCage(j, 0, 0, 1, 1, globalAlpha);
          cages.push(pc);
          pathPts.push(pc.center);
        }
        /* Sister columns slide out smoothly */
        var r1 = easeInOutCubic((t - 4.4) / 1.0); /* +a and +b */
        var r2 = easeInOutCubic((t - 5.05) / 1.05); /* +a+b */
        var sisters = [
          { dx: 8 * r1, dy: 0, prog: r1 },
          { dx: 0, dy: 8 * r1, prog: r1 },
          { dx: 8 * r2, dy: 8 * r2, prog: r2 }
        ];
        for (var si = 0; si < sisters.length; si++) {
          var sis = sisters[si];
          if (sis.prog <= 0.01) continue;
          var pm = 1 - easeOutCubic(sis.prog);
          var op = globalAlpha * clamp01(sis.prog / 0.22);
          for (var cs = 0; cs < 4; cs++) {
            var sc = makeCage(cs, sis.dx, sis.dy, 1, pm, op);
            /* Only draw (dx, 0) moving copy in Along b so back row doesn't double up */
            sc.frontRow = (si === 0);
            cages.push(sc);
          }
        }
        phaseEl.textContent = 'repeat [2, 2, 1]';
        detailEl.textContent = r2 > 0.85 ? '16 cages · 96 distinct sites' : 'tiling 2 × 2 columns';
      }

      /* ---- Render Oblique 3D ---- */
      clear(g3d);
      var boxProj = BOX_CORNERS.map(function (c) {
        return project3D(c, BOX_CENTER, yaw, pitch, 5.9, 97, 107);
      });
      var backBox = el('g', { opacity: (0.55 * globalAlpha).toFixed(3) });
      for (var bi = 0; bi < BOX_EDGES.length; bi++) {
        var e = BOX_EDGES[bi];
        var a = boxProj[e[0]], b = boxProj[e[1]];
        backBox.appendChild(el('line', {
          x1: a[0].toFixed(1), y1: a[1].toFixed(1),
          x2: b[0].toFixed(1), y2: b[1].toFixed(1),
          stroke: '#94a3b8', 'stroke-width': '0.6', 'stroke-dasharray': '2.5,2'
        }));
      }
      g3d.appendChild(backBox);

      if (showAxis > 0.01) {
        var ax0 = project3D([4, 4, 0], BOX_CENTER, yaw, pitch, 5.9, 97, 107);
        var ax1 = project3D([4, 4, 12], BOX_CENTER, yaw, pitch, 5.9, 97, 107);
        g3d.appendChild(el('line', {
          x1: ax0[0].toFixed(1), y1: ax0[1].toFixed(1),
          x2: ax1[0].toFixed(1), y2: ax1[1].toFixed(1),
          stroke: '#FF0860', 'stroke-width': '0.65', 'stroke-dasharray': '2,2',
          'stroke-opacity': (0.38 * showAxis * globalAlpha).toFixed(3)
        }));
      }

      /* Depth-sort cages back-to-front */
      var sorted3d = cages.map(function (c) {
        return { cage: c, depth: project3D(c.center, BOX_CENTER, yaw, pitch, 5.9, 97, 107)[2] };
      });
      sorted3d.sort(function (a, b) { return a.depth - b.depth; });
      for (var d3 = 0; d3 < sorted3d.length; d3++) {
        drawOct3D(g3d, sorted3d[d3].cage, yaw, pitch);
      }

      if (pathPts.length > 1) {
        var pStr3 = pathPts.map(function (pt) {
          var p = project3D(pt, BOX_CENTER, yaw, pitch, 5.9, 97, 107);
          return p[0].toFixed(1) + ',' + p[1].toFixed(1);
        }).join(' ');
        g3d.appendChild(el('polyline', {
          points: pStr3, fill: 'none', stroke: '#FF0860',
          'stroke-width': '0.95', 'stroke-dasharray': '2.2,2',
          'stroke-opacity': (0.85 * globalAlpha).toFixed(3)
        }));
      }

      /* ---- Render Down c (a-b plane) ---- */
      clear(gab);
      gab.appendChild(el('rect', {
        x: '233', y: '41', width: '134', height: '134',
        fill: 'none', stroke: '#94a3b8', 'stroke-width': '0.65',
        'stroke-dasharray': '3,2', opacity: (0.85 * globalAlpha).toFixed(3)
      }));
      if (showAxis > 0.01) {
        var axAB = toAB([4, 4, 0]);
        gab.appendChild(el('circle', {
          cx: axAB[0].toFixed(1), cy: axAB[1].toFixed(1), r: '2.2',
          fill: 'none', stroke: '#FF0860', 'stroke-width': '0.75',
          'stroke-opacity': (0.65 * showAxis * globalAlpha).toFixed(3)
        }));
      }
      var sortedAB = cages.slice().sort(function (a, b) { return a.center[2] - b.center[2]; });
      for (var dab = 0; dab < sortedAB.length; dab++) {
        drawOct2D(gab, sortedAB[dab], toAB, [1, 3, 0, 2], 5);
      }
      if (pathPts.length > 1) {
        var abPts = pathPts.map(toAB);
        var abStr = abPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
        gab.appendChild(el('polyline', {
          points: abStr, fill: 'none', stroke: '#FF0860',
          'stroke-width': '0.95', 'stroke-dasharray': '2.2,2',
          'stroke-opacity': (0.85 * globalAlpha).toFixed(3)
        }));
        if (closeDiamond > 0.01 && abPts.length >= 4) {
          gab.appendChild(el('line', {
            x1: abPts[3][0].toFixed(1), y1: abPts[3][1].toFixed(1),
            x2: lerp(abPts[3][0], abPts[0][0], closeDiamond).toFixed(1),
            y2: lerp(abPts[3][1], abPts[0][1], closeDiamond).toFixed(1),
            stroke: '#FF0860', 'stroke-width': '0.95', 'stroke-dasharray': '2.2,2',
            'stroke-opacity': (0.85 * globalAlpha).toFixed(3)
          }));
        }
      }

      /* ---- Render Along b (a-c plane) ---- */
      clear(gac);
      gac.appendChild(el('rect', {
        x: '442', y: '57', width: '140', height: '105',
        fill: 'none', stroke: '#94a3b8', 'stroke-width': '0.65',
        'stroke-dasharray': '3,2', opacity: (0.85 * globalAlpha).toFixed(3)
      }));
      if (showAxis > 0.01) {
        var axAC0 = toAC([4, 4, 0]), axAC1 = toAC([4, 4, 12]);
        gac.appendChild(el('line', {
          x1: axAC0[0].toFixed(1), y1: axAC0[1].toFixed(1),
          x2: axAC1[0].toFixed(1), y2: axAC1[1].toFixed(1),
          stroke: '#FF0860', 'stroke-width': '0.65', 'stroke-dasharray': '2,2',
          'stroke-opacity': (0.35 * showAxis * globalAlpha).toFixed(3)
        }));
      }
      var frontCages = cages.filter(function (c) { return c.frontRow; });
      frontCages.sort(function (a, b) { return b.center[1] - a.center[1]; });
      for (var dac = 0; dac < frontCages.length; dac++) {
        drawOctAC(gac, frontCages[dac]);
      }
      if (pathPts.length > 1) {
        var acStr = pathPts.map(function (pt) {
          var p = toAC(pt);
          return p[0].toFixed(1) + ',' + p[1].toFixed(1);
        }).join(' ');
        gac.appendChild(el('polyline', {
          points: acStr, fill: 'none', stroke: '#FF0860',
          'stroke-width': '0.95', 'stroke-dasharray': '2.2,2',
          'stroke-opacity': (0.85 * globalAlpha).toFixed(3)
        }));
      }
      if (showBracket > 0.01) {
        var y0 = toAC([0, 0, 1.5])[1];
        var y1 = toAC([0, 0, 4.5])[1];
        var bg = el('g', { opacity: (showBracket * globalAlpha).toFixed(3) });
        bg.appendChild(el('line', { x1: '433', y1: y0.toFixed(1), x2: '433', y2: y1.toFixed(1), stroke: '#334155', 'stroke-width': '0.8' }));
        bg.appendChild(el('line', { x1: '430.5', y1: y0.toFixed(1), x2: '435.5', y2: y0.toFixed(1), stroke: '#334155', 'stroke-width': '0.8' }));
        bg.appendChild(el('line', { x1: '430.5', y1: y1.toFixed(1), x2: '435.5', y2: y1.toFixed(1), stroke: '#334155', 'stroke-width': '0.8' }));
        var lbl = el('text', {
          x: '427', y: ((y0 + y1) / 2 + 2.5).toFixed(1),
          'text-anchor': 'end', 'font-family': 'monospace,monospace',
          'font-size': '7.4', fill: '#334155'
        });
        lbl.textContent = 'c/4';
        bg.appendChild(lbl);
        gac.appendChild(bg);
      }
    }

    bindOrbitAndLoop({
      svg: svg, hit: hit, hint: hint,
      defaultYaw: -35 * Math.PI / 180,
      defaultPitch: 25 * Math.PI / 180,
      cycleDuration: CYCLE,
      holdTime: HOLD_T,
      render: renderScrew
    });
  })();

  /* ==================== 2. Hinged cubic cages ==================== */
  (function initHingedCubes() {
    var svg = document.getElementById('gpac-anim-hinge');
    if (!svg) return;

    var g3d = document.getElementById('hinge-3d');
    var gab = document.getElementById('hinge-ab');
    var gac = document.getElementById('hinge-ac');
    var phaseEl = document.getElementById('hinge-phase');
    var detailEl = document.getElementById('hinge-detail');
    var hit = document.getElementById('hinge-3d-hit');
    var hint = document.getElementById('hinge-hint');

    /* Exact geometry from hinge.json:
       fixed cube corner 0 (bottom) at (0, 0, -1), corner 1 (top) at (0, 0, +1),
       side length 2.0 (2/10 of 10x10x10 cell).
       left rotates +atan2(4/5, -3/5), right rotates -atan2(4/5, -3/5). */
    var THETA = Math.atan2(4 / 5, -3 / 5);
    var CUBE_LOCAL = [
      [0, 0, -1], [0, 0, 1],
      [0, 2, -1], [0, 2, 1],
      [2, 0, -1], [2, 0, 1],
      [2, 2, -1], [2, 2, 1]
    ];
    /* Verified outward CCW faces */
    var CUBE_FACES = [
      [0, 2, 6, 4], /* z- */
      [1, 5, 7, 3], /* z+ */
      [0, 1, 3, 2], /* x- */
      [4, 6, 7, 5], /* x+ */
      [0, 4, 5, 1], /* y- */
      [2, 3, 7, 6]  /* y+ */
    ];
    /* Each edge lists [u, v, faceA, faceB] */
    var CUBE_EDGES = [
      [0, 1, 2, 4], /* hinge edge */
      [2, 3, 2, 5], [4, 5, 3, 4], [6, 7, 3, 5],
      [0, 2, 0, 2], [2, 6, 0, 5], [6, 4, 0, 3], [4, 0, 0, 4],
      [1, 3, 1, 2], [3, 7, 1, 5], [7, 5, 1, 3], [5, 1, 1, 4]
    ];
    var HINGE_CENTER = [-0.35, -0.35, 0];

    function makeCube(angle, scaleFactor, opacity, accentMix, label) {
      var ca = Math.cos(angle), sa = Math.sin(angle);
      var verts = [];
      for (var i = 0; i < 8; i++) {
        var v = CUBE_LOCAL[i];
        var x = v[0] * scaleFactor;
        var y = v[1] * scaleFactor;
        var z = v[2] * scaleFactor;
        verts.push([x * ca - y * sa, x * sa + y * ca, z]);
      }
      var cx = (1 * ca - 1 * sa) * scaleFactor;
      var cy = (1 * sa + 1 * ca) * scaleFactor;
      return {
        verts: verts,
        center: [cx, cy, 0],
        angle: angle,
        opacity: opacity,
        accentMix: accentMix,
        label: label
      };
    }

    function toAB(pt) {
      return [300 + (pt[0] + 0.35) * 23.5, 108 - (pt[1] + 0.35) * 23.5];
    }
    function toAC(pt) {
      return [504 + (pt[0] + 0.35) * 25.0, 108 - pt[2] * 28.0];
    }

    function drawCube3D(parent, cube, yaw, pitch) {
      var proj = cube.verts.map(function (v) {
        return project3D(v, HINGE_CENTER, yaw, pitch, 25.0, 97, 108);
      });
      var faceFront = CUBE_FACES.map(function (f) {
        return isFront(proj[f[0]], proj[f[1]], proj[f[2]]);
      });
      var g = el('g', { opacity: cube.opacity.toFixed(3) });
      var am = cube.accentMix;

      /* 1. Back-only dashed edges (skip hinge edge index 0) */
      for (var ei = 1; ei < CUBE_EDGES.length; ei++) {
        var ed = CUBE_EDGES[ei];
        if (faceFront[ed[2]] || faceFront[ed[3]]) continue;
        var a = proj[ed[0]], b = proj[ed[1]];
        g.appendChild(el('line', {
          x1: a[0].toFixed(1), y1: a[1].toFixed(1),
          x2: b[0].toFixed(1), y2: b[1].toFixed(1),
          stroke: '#94a3b8', 'stroke-width': '0.7', 'stroke-dasharray': '2.4,2'
        }));
      }
      /* 2. Front-facing translucent faces */
      for (var fi = 0; fi < 6; fi++) {
        if (!faceFront[fi]) continue;
        var f = CUBE_FACES[fi];
        var sh = faceLight(cube.verts[f[0]], cube.verts[f[1]], cube.verts[f[2]], yaw, pitch);
        var pts = f.map(function (idx) {
          return proj[idx][0].toFixed(1) + ',' + proj[idx][1].toFixed(1);
        }).join(' ');
        var alpha = lerp(0.035 + 0.065 * sh, 0.08 + 0.10 * sh, am);
        g.appendChild(el('polygon', {
          points: pts,
          fill: mixRGBA(SLATE, PINK, am, alpha),
          stroke: 'none'
        }));
      }
      /* 3. Front solid edges (skip hinge edge index 0) */
      var solidCol = mixRGB(INK, PINK, am * 0.55);
      for (var fi2 = 1; fi2 < CUBE_EDGES.length; fi2++) {
        var ed2 = CUBE_EDGES[fi2];
        if (!faceFront[ed2[2]] && !faceFront[ed2[3]]) continue;
        var a2 = proj[ed2[0]], b2 = proj[ed2[1]];
        g.appendChild(el('line', {
          x1: a2[0].toFixed(1), y1: a2[1].toFixed(1),
          x2: b2[0].toFixed(1), y2: b2[1].toFixed(1),
          stroke: solidCol, 'stroke-width': '0.95', 'stroke-linecap': 'round'
        }));
      }
      /* 4. Non-hinge corner vertices (indices 2..7) */
      for (var vi = 2; vi < 8; vi++) {
        g.appendChild(el('circle', {
          cx: proj[vi][0].toFixed(1), cy: proj[vi][1].toFixed(1),
          r: '1.8', fill: solidCol
        }));
      }
      parent.appendChild(g);
    }

    function drawPulse(parent, x, y, prog, globalAlpha) {
      if (prog <= 0 || prog >= 1) return;
      var r = 3.2 + easeOutCubic(prog) * 10.5;
      var op = (1 - prog) * 0.75 * globalAlpha;
      parent.appendChild(el('circle', {
        cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1),
        fill: 'none', stroke: '#FF0860', 'stroke-width': '1.2',
        'stroke-opacity': op.toFixed(3)
      }));
    }

    function drawArcAB(parent, startAng, endAng, radius, opacity) {
      if (Math.abs(endAng - startAng) < 0.04 || opacity <= 0.01) return;
      var piv = toAB([0, 0, 0]);
      /* Note: screen y is flipped, so positive angle in math is CCW (sweep-flag 0 in SVG) */
      var steps = Math.max(8, Math.ceil(Math.abs(endAng - startAng) * 14));
      var d = '';
      for (var i = 0; i <= steps; i++) {
        var a = lerp(startAng, endAng, i / steps);
        var x = piv[0] + Math.cos(a) * radius;
        var y = piv[1] - Math.sin(a) * radius;
        d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
      }
      parent.appendChild(el('path', {
        d: d, fill: 'none', stroke: '#FF0860',
        'stroke-width': '1.0', 'stroke-dasharray': '2,1.5',
        'stroke-opacity': opacity.toFixed(3)
      }));
    }

    var CYCLE = 11.0;
    var HOLD_T = 7.0;

    function renderHinge(t, baseYaw, pitch, userOrbited) {
      var globalAlpha = 1;
      if (t > 10.2) globalAlpha = clamp01(1 - (t - 10.2) / 0.75);

      var yaw = baseYaw;
      if (!userOrbited && t > 5.8 && t <= 10.2) {
        var swayPhase = (t - 5.8) / 4.4;
        yaw = baseYaw + Math.sin(swayPhase * Math.PI * 2) * 0.34;
      }

      /* Construction timeline:
         0.0 - 1.2s:  fixed cube pops in, pink hinge + anchors light up
         1.2 - 3.4s:  left cube swings 0 -> +THETA (+126.9 deg)
         3.4 - 5.6s:  right cube swings 0 -> -THETA (-126.9 deg)
         5.6 - 10.2s: hold & gentle 3D sway */
      var cubes = [];
      var fixedScale = t < 0.55 ? easeOutBack(t / 0.55) : 1;
      var fixedOp = globalAlpha * clamp01(t / 0.25);
      cubes.push(makeCube(0, fixedScale, fixedOp, 0, 'fixed'));

      var hingeProg = clamp01((t - 0.45) / 0.55);
      var anchorPulse1 = (t >= 0.75 && t < 1.35) ? (t - 0.75) / 0.6 : 0;
      var anchorPulse2 = (t >= 3.05 && t < 3.65) ? (t - 3.05) / 0.6 : 0;
      var anchorPulse3 = (t >= 5.25 && t < 5.85) ? (t - 5.25) / 0.6 : 0;
      var activePulse = anchorPulse3 || anchorPulse2 || anchorPulse1;

      var leftAngle = 0, leftVisible = false, leftSettled = 0;
      var rightAngle = 0, rightVisible = false, rightSettled = 0;
      var leftSwing = 0, rightSwing = 0;

      if (t >= 1.2) {
        leftVisible = true;
        leftSwing = easeInOutCubic((t - 1.2) / 1.85);
        leftAngle = leftSwing * THETA;
        var leftAccent = leftSwing < 1 ? Math.sin(leftSwing * Math.PI) * 0.85 : 0;
        leftSettled = clamp01((t - 2.95) / 0.35);
        cubes.push(makeCube(leftAngle, 1, globalAlpha * clamp01((t - 1.2) / 0.22), leftAccent, 'left'));
      }
      if (t >= 3.4) {
        rightVisible = true;
        rightSwing = easeInOutCubic((t - 3.4) / 1.85);
        rightAngle = -rightSwing * THETA;
        var rightAccent = rightSwing < 1 ? Math.sin(rightSwing * Math.PI) * 0.85 : 0;
        rightSettled = clamp01((t - 5.15) / 0.35);
        cubes.push(makeCube(rightAngle, 1, globalAlpha * clamp01((t - 3.4) / 0.22), rightAccent, 'right'));
      }

      /* Live status bar */
      if (t < 1.2) {
        phaseEl.textContent = 'fixed + anchors';
        detailEl.textContent = 'bottom, top · 8 sites';
      } else if (t < 3.4) {
        var degL = (leftAngle * 180 / Math.PI).toFixed(1);
        phaseEl.textContent = 'attach left';
        detailEl.textContent = leftSwing < 0.99
          ? 'R(−3/5, 4/5) · +' + degL + '°'
          : 'R(−3/5, 4/5) · +126.9° · 14 sites';
      } else if (t < 5.5) {
        var degR = (rightAngle * 180 / Math.PI).toFixed(1);
        phaseEl.textContent = 'attach right';
        detailEl.textContent = rightSwing < 0.99
          ? 'R(−3/5, −4/5) · ' + degR + '°'
          : '24 corners → 20 distinct sites';
      } else {
        phaseEl.textContent = 'shared hinge';
        detailEl.textContent = '3 cubes · 24 corners → 20 distinct sites';
      }

      /* ---- Render Oblique 3D ---- */
      clear(g3d);
      var sorted3d = cubes.map(function (c) {
        return { cube: c, depth: project3D(c.center, HINGE_CENTER, yaw, pitch, 25.0, 97, 108)[2] };
      });
      sorted3d.sort(function (a, b) { return a.depth - b.depth; });
      for (var i3 = 0; i3 < sorted3d.length; i3++) {
        drawCube3D(g3d, sorted3d[i3].cube, yaw, pitch);
      }
      /* Pink hinge rod and anchors on top */
      if (hingeProg > 0.01) {
        var hb = project3D([0, 0, -1], HINGE_CENTER, yaw, pitch, 25.0, 97, 108);
        var ht = project3D([0, 0, 1], HINGE_CENTER, yaw, pitch, 25.0, 97, 108);
        var hy = lerp(hb[1], ht[1], easeOutCubic(hingeProg));
        var hx = lerp(hb[0], ht[0], easeOutCubic(hingeProg));
        g3d.appendChild(el('line', {
          x1: hb[0].toFixed(1), y1: hb[1].toFixed(1),
          x2: hx.toFixed(1), y2: hy.toFixed(1),
          stroke: '#FF0860', 'stroke-width': '2.3', 'stroke-linecap': 'round',
          opacity: globalAlpha.toFixed(3)
        }));
        var dotR = (2.9 * easeOutBack(clamp01(hingeProg / 0.7))).toFixed(2);
        g3d.appendChild(el('circle', { cx: hb[0].toFixed(1), cy: hb[1].toFixed(1), r: dotR, fill: '#FF0860', opacity: globalAlpha.toFixed(3) }));
        if (hingeProg > 0.75) {
          var topR = (2.9 * easeOutBack((hingeProg - 0.75) / 0.25)).toFixed(2);
          g3d.appendChild(el('circle', { cx: ht[0].toFixed(1), cy: ht[1].toFixed(1), r: topR, fill: '#FF0860', opacity: globalAlpha.toFixed(3) }));
        }
        drawPulse(g3d, hb[0], hb[1], activePulse, globalAlpha);
        drawPulse(g3d, ht[0], ht[1], activePulse, globalAlpha);
      }

      /* ---- Render Down c (a-b plane) ---- */
      clear(gab);
      /* Subtle sweep arcs while left/right rotate */
      if (leftVisible && leftSwing < 1) {
        drawArcAB(gab, Math.PI / 4, Math.PI / 4 + leftAngle, 20, 0.55 * globalAlpha);
      }
      if (rightVisible && rightSwing < 1) {
        drawArcAB(gab, Math.PI / 4, Math.PI / 4 + rightAngle, 20, 0.55 * globalAlpha);
      }
      for (var ic = 0; ic < cubes.length; ic++) {
        var cb = cubes[ic];
        var sq = [cb.verts[0], cb.verts[4], cb.verts[6], cb.verts[2]].map(toAB);
        var am = cb.accentMix;
        var sqPts = sq.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
        gab.appendChild(el('polygon', {
          points: sqPts,
          fill: mixRGBA(SLATE, PINK, am, lerp(0.07, 0.16, am)),
          stroke: mixRGB(INK, PINK, am * 0.6),
          'stroke-width': '0.95', 'stroke-linejoin': 'round',
          opacity: cb.opacity.toFixed(3)
        }));
        for (var sv = 1; sv < 4; sv++) {
          gab.appendChild(el('circle', {
            cx: sq[sv][0].toFixed(1), cy: sq[sv][1].toFixed(1),
            r: '1.8', fill: mixRGB(INK, PINK, am * 0.5),
            opacity: cb.opacity.toFixed(3)
          }));
        }
        /* Labels once settled */
        var lblOp = ic === 0 ? clamp01((t - 0.5) / 0.35) : (ic === 1 ? leftSettled : rightSettled);
        if (lblOp > 0.02) {
          var lc = toAB(cb.center);
          var txt = el('text', {
            x: lc[0].toFixed(1), y: (lc[1] + 2.6).toFixed(1),
            'text-anchor': 'middle', 'font-size': '7.6', fill: '#475569',
            opacity: (lblOp * globalAlpha).toFixed(3)
          });
          txt.textContent = cb.label;
          gab.appendChild(txt);
        }
      }
      if (hingeProg > 0.01) {
        var piv = toAB([0, 0, 0]);
        gab.appendChild(el('circle', {
          cx: piv[0].toFixed(1), cy: piv[1].toFixed(1),
          r: (3.1 * easeOutBack(clamp01(hingeProg / 0.7))).toFixed(2),
          fill: '#FF0860', opacity: globalAlpha.toFixed(3)
        }));
        drawPulse(gab, piv[0], piv[1], activePulse, globalAlpha);
      }

      /* ---- Render Along b (a-c plane) ---- */
      clear(gac);
      var yTop = toAC([0, 0, 1])[1];
      var yBot = toAC([0, 0, -1])[1];
      for (var ia = 0; ia < cubes.length; ia++) {
        var ca = cubes[ia];
        var am2 = ca.accentMix;
        var cyTop = toAC([0, 0, ca.verts[1][2]])[1];
        var cyBot = toAC([0, 0, ca.verts[0][2]])[1];
        var xs = [ca.verts[0][0], ca.verts[2][0], ca.verts[4][0], ca.verts[6][0]].map(function (xv) {
          return toAC([xv, 0, 0])[0];
        });
        var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
        var gCube = el('g', { opacity: ca.opacity.toFixed(3) });
        var stCol = mixRGB(INK, PINK, am2 * 0.55);
        gCube.appendChild(el('rect', {
          x: minX.toFixed(1), y: cyTop.toFixed(1),
          width: (maxX - minX).toFixed(1), height: (cyBot - cyTop).toFixed(1),
          fill: mixRGBA(SLATE, PINK, am2, lerp(0.05, 0.13, am2)),
          stroke: stCol, 'stroke-width': '0.9'
        }));
        for (var xi = 0; xi < 4; xi++) {
          gCube.appendChild(el('line', {
            x1: xs[xi].toFixed(1), y1: cyTop.toFixed(1),
            x2: xs[xi].toFixed(1), y2: cyBot.toFixed(1),
            stroke: stCol, 'stroke-width': '0.85'
          }));
          if (xi > 0) {
            gCube.appendChild(el('circle', { cx: xs[xi].toFixed(1), cy: cyTop.toFixed(1), r: '1.7', fill: stCol }));
            gCube.appendChild(el('circle', { cx: xs[xi].toFixed(1), cy: cyBot.toFixed(1), r: '1.7', fill: stCol }));
          }
        }
        gac.appendChild(gCube);
      }
      if (hingeProg > 0.01) {
        var hxAC = toAC([0, 0, 0])[0];
        var hyNow = lerp(yBot, yTop, easeOutCubic(hingeProg));
        gac.appendChild(el('line', {
          x1: hxAC.toFixed(1), y1: yBot.toFixed(1),
          x2: hxAC.toFixed(1), y2: hyNow.toFixed(1),
          stroke: '#FF0860', 'stroke-width': '2.3', 'stroke-linecap': 'round',
          opacity: globalAlpha.toFixed(3)
        }));
        var rB = (3.0 * easeOutBack(clamp01(hingeProg / 0.7))).toFixed(2);
        gac.appendChild(el('circle', { cx: hxAC.toFixed(1), cy: yBot.toFixed(1), r: rB, fill: '#FF0860', opacity: globalAlpha.toFixed(3) }));
        if (hingeProg > 0.75) {
          var rT = (3.0 * easeOutBack((hingeProg - 0.75) / 0.25)).toFixed(2);
          gac.appendChild(el('circle', { cx: hxAC.toFixed(1), cy: yTop.toFixed(1), r: rT, fill: '#FF0860', opacity: globalAlpha.toFixed(3) }));
        }
        drawPulse(gac, hxAC, yTop, activePulse, globalAlpha);
        drawPulse(gac, hxAC, yBot, activePulse, globalAlpha);

        var tagOp = clamp01((t - 0.75) / 0.35) * globalAlpha;
        if (tagOp > 0.02) {
          var tTop = el('text', {
            x: (hxAC + 4).toFixed(1), y: (yTop - 7).toFixed(1),
            'font-family': 'monospace,monospace', 'font-size': '7.4',
            fill: '#FF0860', 'font-weight': '600', opacity: tagOp.toFixed(3)
          });
          tTop.textContent = 'top';
          var tBot = el('text', {
            x: (hxAC + 4).toFixed(1), y: (yBot + 13).toFixed(1),
            'font-family': 'monospace,monospace', 'font-size': '7.4',
            fill: '#FF0860', 'font-weight': '600', opacity: tagOp.toFixed(3)
          });
          tBot.textContent = 'bottom';
          gac.appendChild(tTop);
          gac.appendChild(tBot);
        }
      }
    }

    bindOrbitAndLoop({
      svg: svg, hit: hit, hint: hint,
      defaultYaw: 45 * Math.PI / 180,
      defaultPitch: 26 * Math.PI / 180,
      cycleDuration: CYCLE,
      holdTime: HOLD_T,
      render: renderHinge
    });
  })();

  /* Shared outward CCW cube faces & edges for 0..7 lexicographic box vertices */
  var BOX_FACES = [
    [0, 2, 6, 4], /* w- */
    [1, 5, 7, 3], /* w+ */
    [0, 1, 3, 2], /* u- */
    [4, 6, 7, 5], /* u+ */
    [0, 4, 5, 1], /* v- */
    [2, 3, 7, 6]  /* v+ */
  ];
  var BOX_EDGES = [
    [0, 1, 2, 4], [2, 3, 2, 5], [4, 5, 3, 4], [6, 7, 3, 5],
    [0, 2, 0, 2], [2, 6, 0, 5], [6, 4, 0, 3], [4, 0, 0, 4],
    [1, 3, 1, 2], [3, 7, 1, 5], [7, 5, 1, 3], [5, 1, 1, 4]
  ];

  function drawWireBox3D(parent, verts, center, yaw, pitch, scale, cx, cy, opts) {
    var proj = verts.map(function (v) {
      return project3D(v, center, yaw, pitch, scale, cx, cy);
    });
    var faceFront = BOX_FACES.map(function (f) {
      return isFront(proj[f[0]], proj[f[1]], proj[f[2]]);
    });
    var g = el('g', { opacity: (opts.opacity !== undefined ? opts.opacity : 1).toFixed(3) });
    var skipEdge0 = !!opts.skipEdge0;

    /* 1. Back-only dashed edges */
    for (var ei = skipEdge0 ? 1 : 0; ei < BOX_EDGES.length; ei++) {
      var ed = BOX_EDGES[ei];
      if (faceFront[ed[2]] || faceFront[ed[3]]) continue;
      var a = proj[ed[0]], b = proj[ed[1]];
      g.appendChild(el('line', {
        x1: a[0].toFixed(1), y1: a[1].toFixed(1),
        x2: b[0].toFixed(1), y2: b[1].toFixed(1),
        stroke: opts.backStroke || '#94a3b8',
        'stroke-width': String(opts.backWidth || 0.7),
        'stroke-dasharray': opts.backDash || '2.3,1.9'
      }));
    }
    /* 2. Front-facing translucent faces */
    if (!opts.wireOnly) {
      for (var fi = 0; fi < 6; fi++) {
        if (!faceFront[fi]) continue;
        var f = BOX_FACES[fi];
        var sh = faceLight(verts[f[0]], verts[f[1]], verts[f[2]], yaw, pitch);
        var pts = f.map(function (idx) {
          return proj[idx][0].toFixed(1) + ',' + proj[idx][1].toFixed(1);
        }).join(' ');
        var fillCol = opts.fillFn
          ? opts.fillFn(fi, sh)
          : mixRGBA(opts.fillBase || SLATE, opts.fillAccent || PINK, opts.accentMix || 0, (opts.baseAlpha || 0.04) + (opts.lightAlpha || 0.06) * sh);
        g.appendChild(el('polygon', { points: pts, fill: fillCol, stroke: 'none' }));
      }
    }
    /* 3. Front solid edges */
    for (var fi2 = skipEdge0 ? 1 : 0; fi2 < BOX_EDGES.length; fi2++) {
      var ed2 = BOX_EDGES[fi2];
      if (!faceFront[ed2[2]] && !faceFront[ed2[3]]) continue;
      var a2 = proj[ed2[0]], b2 = proj[ed2[1]];
      var lineAttrs = {
        x1: a2[0].toFixed(1), y1: a2[1].toFixed(1),
        x2: b2[0].toFixed(1), y2: b2[1].toFixed(1),
        stroke: opts.frontStroke || '#1f2937',
        'stroke-width': String(opts.frontWidth || 0.95),
        'stroke-linecap': 'round'
      };
      if (opts.frontDash) lineAttrs['stroke-dasharray'] = opts.frontDash;
      g.appendChild(el('line', lineAttrs));
    }
    /* Optional corner dots */
    if (opts.cornerRadius) {
      for (var vi = opts.skipCorner01 ? 2 : 0; vi < 8; vi++) {
        g.appendChild(el('circle', {
          cx: proj[vi][0].toFixed(1), cy: proj[vi][1].toFixed(1),
          r: String(opts.cornerRadius),
          fill: opts.cornerFill || opts.frontStroke || '#1f2937'
        }));
      }
    }
    parent.appendChild(g);
    return proj;
  }

  /* ==================== 3. Exact Constraint Completion ==================== */
  (function initCompletion() {
    var svg = document.getElementById('gpac-anim-complete');
    if (!svg) return;

    var g3d = document.getElementById('comp-3d');
    var gsl = document.getElementById('comp-sl');
    var gtb = document.getElementById('comp-tb');
    var phaseEl = document.getElementById('comp-phase');
    var detailEl = document.getElementById('comp-detail');
    var hit = document.getElementById('comp-3d-hit');
    var hint = document.getElementById('comp-hint');

    /* Exact geometry from docs/examples/relational/cage-completion.json:
       Scaled x16 centered at hinge (3/16, 3/16, 4/16):
       left Fe cube: [0, 2] x [0, 2] x [-1, 1]
       right Fe cube: rotated +atan2(4/5, -3/5) around hinge edge (0,0,z)
       guest B (Z=5): at (1, 1, w), w in [-2, 0, +2, +2.85 -> mod 1 -> 0] */
    var THETA = Math.atan2(4 / 5, -3 / 5);
    var CUBE_UNIT = [
      [0, 0, -1], [0, 0, 1], [0, 2, -1], [0, 2, 1],
      [2, 0, -1], [2, 0, 1], [2, 2, -1], [2, 2, 1]
    ];
    function rotCube(ang) {
      var ca = Math.cos(ang), sa = Math.sin(ang);
      return CUBE_UNIT.map(function (v) {
        return [v[0] * ca - v[1] * sa, v[0] * sa + v[1] * ca, v[2]];
      });
    }
    var LEFT_VERTS = rotCube(0);
    var RIGHT_VERTS = rotCube(THETA);
    var LEFT_CENTER = [1, 1, 0];
    var RIGHT_CENTER = [Math.cos(THETA) - Math.sin(THETA), Math.sin(THETA) + Math.cos(THETA), 0];
    var COMP_CENTER = [-0.25, 0.45, 0.2];
    var SCALE3D = 22.8;

    var CHOICES = [
      { zLabel: '1/8', margin: '−1/16', verdict: 'REJECT', kind: 'reject', w: -2.0, slY: 162, tStart: 0.7, tEnd: 2.55 },
      { zLabel: '1/4', margin: '+1/16', verdict: 'ACCEPT', kind: 'accept', w: 0.0,  slY: 114, tStart: 2.55, tEnd: 4.55 },
      { zLabel: '3/8', margin: '−1/16', verdict: 'REJECT', kind: 'reject', w: 2.0,  slY: 66,  tStart: 4.55, tEnd: 6.40 },
      { zLabel: '5/4', margin: '≡ 1/4', verdict: 'DUP #2', kind: 'dup',    w: 2.85, slY: 36,  tStart: 6.40, tEnd: 8.70 }
    ];

    var CYCLE = 12.2;
    var HOLD_T = 9.4;

    function drawCrossMark(parent, cx, cy, r, stroke, opacity) {
      var g = el('g', { opacity: opacity.toFixed(3) });
      g.appendChild(el('line', { x1: (cx - r).toFixed(1), y1: (cy - r).toFixed(1), x2: (cx + r).toFixed(1), y2: (cy + r).toFixed(1), stroke: stroke, 'stroke-width': '1.2', 'stroke-linecap': 'round' }));
      g.appendChild(el('line', { x1: (cx + r).toFixed(1), y1: (cy - r).toFixed(1), x2: (cx - r).toFixed(1), y2: (cy + r).toFixed(1), stroke: stroke, 'stroke-width': '1.2', 'stroke-linecap': 'round' }));
      parent.appendChild(g);
    }

    function drawGuest3D(parent, pt, kind, pulse, op, yaw, pitch) {
      var p = project3D(pt, COMP_CENTER, yaw, pitch, SCALE3D, 97, 112);
      if (pulse > 0 && pulse < 1) {
        parent.appendChild(el('circle', {
          cx: p[0].toFixed(1), cy: p[1].toFixed(1),
          r: (4.2 + easeOutCubic(pulse) * 11.5).toFixed(1),
          fill: 'none', stroke: '#FF0860', 'stroke-width': '1.15',
          'stroke-opacity': ((1 - pulse) * 0.78 * op).toFixed(3)
        }));
      }
      if (kind === 'accept' || kind === 'dup') {
        parent.appendChild(el('circle', {
          cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: '5.0',
          fill: '#FF0860', 'fill-opacity': (0.16 * op).toFixed(3),
          stroke: '#FF0860', 'stroke-width': kind === 'dup' ? '1.1' : '0.9',
          'stroke-dasharray': kind === 'dup' ? '2,1.5' : 'none',
          opacity: op.toFixed(3)
        }));
        parent.appendChild(el('circle', {
          cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: '3.1',
          fill: '#FF0860', opacity: op.toFixed(3)
        }));
      } else {
        parent.appendChild(el('circle', {
          cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: '3.4',
          fill: '#ffffff', stroke: '#475569', 'stroke-width': '1.1',
          opacity: op.toFixed(3)
        }));
        drawCrossMark(parent, p[0], p[1], 1.7, '#475569', op);
      }
      return p;
    }

    function renderCompletion(t, baseYaw, pitch, userOrbited) {
      var globalAlpha = 1;
      if (t > 11.45) globalAlpha = clamp01(1 - (t - 11.45) / 0.7);
      var introOp = clamp01(t / 0.35) * globalAlpha;

      var yaw = baseYaw;
      if (!userOrbited && t > 8.7 && t <= 11.45) {
        yaw = baseYaw + Math.sin(((t - 8.7) / 2.75) * Math.PI * 2) * 0.28;
      }

      /* Determine active choice and smooth guest trajectory */
      var activeIdx = -1;
      var completedCount = 0;
      for (var ci = 0; ci < CHOICES.length; ci++) {
        if (t >= CHOICES[ci].tStart) activeIdx = ci;
        if (t >= CHOICES[ci].tStart + 0.72) completedCount = ci + 1;
      }
      var guestW = -2.0;
      var guestSlY = 162;
      var guestKind = 'reject';
      var guestVisible = t >= 0.7;
      var wrapProg = 0;
      var acceptPulse = 0;
      var dupPulse = 0;
      var activeGlow = 0;

      if (activeIdx === 0) {
        var p0 = clamp01((t - 0.7) / 0.45);
        guestW = lerp(-2.55, -2.0, easeOutCubic(p0));
        guestSlY = lerp(176, 162, easeOutCubic(p0));
        guestKind = 'reject';
        activeGlow = Math.sin(clamp01((t - 0.7) / 1.85) * Math.PI);
      } else if (activeIdx === 1) {
        var p1 = clamp01((t - 2.55) / 0.55);
        guestW = lerp(-2.0, 0.0, easeInOutCubic(p1));
        guestSlY = lerp(162, 114, easeInOutCubic(p1));
        guestKind = p1 > 0.55 ? 'accept' : 'reject';
        if (t >= 3.05 && t < 3.85) acceptPulse = (t - 3.05) / 0.8;
        activeGlow = 1;
      } else if (activeIdx === 2) {
        var p2 = clamp01((t - 4.55) / 0.55);
        guestW = lerp(0.0, 2.0, easeInOutCubic(p2));
        guestSlY = lerp(114, 66, easeInOutCubic(p2));
        guestKind = p2 > 0.45 ? 'reject' : 'accept';
        activeGlow = 0.4;
      } else if (activeIdx === 3) {
        var dt3 = t - 6.40;
        if (dt3 < 0.65) {
          var p3a = easeOutCubic(dt3 / 0.65);
          guestW = lerp(2.0, 2.85, p3a);
          guestSlY = lerp(66, 36, p3a);
          guestKind = 'reject';
        } else if (dt3 < 1.65) {
          wrapProg = easeInOutCubic((dt3 - 0.65) / 1.0);
          guestW = lerp(2.85, 0.0, wrapProg);
          guestSlY = lerp(36, 114, wrapProg);
          guestKind = wrapProg > 0.72 ? 'dup' : 'reject';
        } else {
          wrapProg = 1;
          guestW = 0.0;
          guestSlY = 114;
          guestKind = 'dup';
        }
        if (t >= 7.95 && t < 8.85) dupPulse = (t - 7.95) / 0.9;
        activeGlow = 0.85;
      }

      /* Status bar */
      if (t < 0.7) {
        phaseEl.textContent = 'halfspaces';
        detailEl.textContent = '6 closed planes · left cube [3/16, 5/16]³';
      } else if (activeIdx === 0) {
        phaseEl.textContent = 'choice 1 / 4';
        detailEl.textContent = 'z = 1/8 · margin −1/16 · reject';
      } else if (activeIdx === 1) {
        phaseEl.textContent = 'choice 2 / 4';
        detailEl.textContent = 'z = 1/4 · margin +1/16 · accept';
      } else if (activeIdx === 2) {
        phaseEl.textContent = 'choice 3 / 4';
        detailEl.textContent = 'z = 3/8 · margin −1/16 · reject';
      } else if (t < 8.7) {
        phaseEl.textContent = 'choice 4 / 4';
        detailEl.textContent = wrapProg > 0.15
          ? 'z = 5/4 · wraps mod 1 → 1/4 · duplicate'
          : 'z = 5/4 · testing periodic image';
      } else {
        phaseEl.textContent = 'complete-design';
        detailEl.textContent = '4 visited · 1 accepted · 1 duplicate';
      }

      /* ---- Panel 1: Oblique 3D ---- */
      clear(g3d);
      var dLeft = project3D(LEFT_CENTER, COMP_CENTER, yaw, pitch, SCALE3D, 97, 112)[2];
      var dRight = project3D(RIGHT_CENTER, COMP_CENTER, yaw, pitch, SCALE3D, 97, 112)[2];
      var guestPt = [1, 1, guestW];
      var dGuest = project3D(guestPt, COMP_CENTER, yaw, pitch, SCALE3D, 97, 112)[2];

      /* Vertical search axis inside left cube */
      var axBot = project3D([1, 1, -2.35], COMP_CENTER, yaw, pitch, SCALE3D, 97, 112);
      var axTop = project3D([1, 1, 2.95], COMP_CENTER, yaw, pitch, SCALE3D, 97, 112);
      g3d.appendChild(el('line', {
        x1: axBot[0].toFixed(1), y1: axBot[1].toFixed(1),
        x2: axTop[0].toFixed(1), y2: axTop[1].toFixed(1),
        stroke: '#FF0860', 'stroke-width': '0.7', 'stroke-dasharray': '2,2',
        'stroke-opacity': (0.4 * introOp).toFixed(3)
      }));

      function drawRight() {
        drawWireBox3D(g3d, RIGHT_VERTS, COMP_CENTER, yaw, pitch, SCALE3D, 97, 112, {
          opacity: introOp * 0.85,
          skipEdge0: true,
          frontStroke: '#475569',
          backStroke: '#94a3b8',
          frontWidth: 0.85,
          baseAlpha: 0.03,
          lightAlpha: 0.045,
          cornerRadius: 1.5,
          skipCorner01: true,
          cornerFill: '#475569'
        });
      }
      function drawLeft() {
        var isInside = guestVisible && Math.abs(guestW) <= 1.0;
        var am = isInside ? 0.85 : (0.28 + 0.18 * activeGlow);
        drawWireBox3D(g3d, LEFT_VERTS, COMP_CENTER, yaw, pitch, SCALE3D, 97, 112, {
          opacity: introOp,
          skipEdge0: true,
          frontStroke: mixRGB(INK, PINK, am * 0.5),
          backStroke: mixRGB([148, 163, 184], PINK, am * 0.4),
          frontWidth: 1.0,
          accentMix: am,
          baseAlpha: 0.045,
          lightAlpha: 0.065,
          cornerRadius: 1.7,
          skipCorner01: true,
          cornerFill: '#1f2937'
        });
      }

      /* Depth-ordered render: back cube, guest if behind/inside left, front cube, guest if in front */
      var guestDrawn = false;
      var guestInside = Math.abs(guestW) < 1.05;
      if (dRight < dLeft) {
        drawRight();
        if (guestVisible && (guestInside || dGuest < dLeft)) {
          drawGuest3D(g3d, guestPt, guestKind, acceptPulse || dupPulse, introOp, yaw, pitch);
          guestDrawn = true;
        }
        drawLeft();
      } else {
        drawLeft();
        drawRight();
      }
      /* Accepted persistent pin once choice 2 is accepted */
      if (completedCount >= 2 && !(activeIdx === 1 || (activeIdx === 3 && wrapProg > 0.72))) {
        var accP = project3D([1, 1, 0], COMP_CENTER, yaw, pitch, SCALE3D, 97, 112);
        g3d.appendChild(el('circle', {
          cx: accP[0].toFixed(1), cy: accP[1].toFixed(1), r: '2.6',
          fill: '#FF0860', 'fill-opacity': (0.55 * introOp).toFixed(3)
        }));
      }
      if (guestVisible && !guestDrawn) {
        drawGuest3D(g3d, guestPt, guestKind, acceptPulse || dupPulse, introOp, yaw, pitch);
      }

      /* Periodic wrap arc in 3D during choice 4 */
      if (activeIdx === 3 && wrapProg > 0.02) {
        var pTopW = project3D([1, 1, 2.85], COMP_CENTER, yaw, pitch, SCALE3D, 97, 112);
        var pMidW = project3D([1, 1, 0.0], COMP_CENTER, yaw, pitch, SCALE3D, 97, 112);
        var ctrlX = Math.max(pTopW[0], pMidW[0]) + 22;
        var ctrlY = (pTopW[1] + pMidW[1]) * 0.5;
        g3d.appendChild(el('path', {
          d: 'M' + pTopW[0].toFixed(1) + ',' + pTopW[1].toFixed(1) + ' Q' + ctrlX.toFixed(1) + ',' + ctrlY.toFixed(1) + ' ' + pMidW[0].toFixed(1) + ',' + pMidW[1].toFixed(1),
          fill: 'none', stroke: '#FF0860', 'stroke-width': '1.0',
          'stroke-dasharray': '2.5,2', 'stroke-opacity': (0.75 * introOp).toFixed(3)
        }));
      }

      /* Pink shared hinge rod */
      var hb3 = project3D([0, 0, -1], COMP_CENTER, yaw, pitch, SCALE3D, 97, 112);
      var ht3 = project3D([0, 0, 1], COMP_CENTER, yaw, pitch, SCALE3D, 97, 112);
      g3d.appendChild(el('line', {
        x1: hb3[0].toFixed(1), y1: hb3[1].toFixed(1),
        x2: ht3[0].toFixed(1), y2: ht3[1].toFixed(1),
        stroke: '#FF0860', 'stroke-width': '2.1', 'stroke-linecap': 'round',
        opacity: introOp.toFixed(3)
      }));
      g3d.appendChild(el('circle', { cx: hb3[0].toFixed(1), cy: hb3[1].toFixed(1), r: '2.4', fill: '#FF0860', opacity: introOp.toFixed(3) }));
      g3d.appendChild(el('circle', { cx: ht3[0].toFixed(1), cy: ht3[1].toFixed(1), r: '2.4', fill: '#FF0860', opacity: introOp.toFixed(3) }));

      /* ---- Panel 2: Halfspace z (a-c slice) ---- */
      clear(gsl);
      var yHi = 90;  /* z = 5/16 */
      var yLo = 138; /* z = 3/16 */
      var yMid = 114; /* z = 1/4 */
      var xTrack = 304;

      /* Shaded feasible halfspace band */
      gsl.appendChild(el('rect', {
        x: '205', y: String(yHi), width: '190', height: String(yLo - yHi),
        fill: '#FF0860', 'fill-opacity': (0.075 * introOp).toFixed(3)
      }));
      /* Dashed halfspace boundary planes */
      gsl.appendChild(el('line', { x1: '205', y1: String(yHi), x2: '395', y2: String(yHi), stroke: '#FF0860', 'stroke-width': '0.85', 'stroke-dasharray': '3,2', 'stroke-opacity': (0.65 * introOp).toFixed(3) }));
      gsl.appendChild(el('line', { x1: '205', y1: String(yLo), x2: '395', y2: String(yLo), stroke: '#FF0860', 'stroke-width': '0.85', 'stroke-dasharray': '3,2', 'stroke-opacity': (0.65 * introOp).toFixed(3) }));

      /* Left boundary rational ticks */
      var lblHi = el('text', { x: '207', y: String(yHi - 3), 'font-family': 'monospace,monospace', 'font-size': '6.8', fill: '#FF0860', opacity: (0.85 * introOp).toFixed(3) });
      lblHi.textContent = '5/16';
      var lblLo = el('text', { x: '207', y: String(yLo + 9), 'font-family': 'monospace,monospace', 'font-size': '6.8', fill: '#FF0860', opacity: (0.85 * introOp).toFixed(3) });
      lblLo.textContent = '3/16';
      gsl.appendChild(lblHi);
      gsl.appendChild(lblLo);

      /* Faint ghost of right cube to the left of hinge */
      gsl.appendChild(el('rect', {
        x: '234', y: String(yHi), width: '46', height: String(yLo - yHi),
        fill: 'rgba(51,65,85,0.04)', stroke: '#94a3b8', 'stroke-width': '0.7',
        'stroke-dasharray': '2,2', opacity: introOp.toFixed(3)
      }));
      /* Left cube cross-section [3/16, 5/16] x [3/16, 5/16] */
      gsl.appendChild(el('rect', {
        x: '280', y: String(yHi), width: '48', height: String(yLo - yHi),
        fill: 'rgba(255,8,96,0.05)', stroke: '#1f2937', 'stroke-width': '1.0',
        opacity: introOp.toFixed(3)
      }));
      /* Hinge rod on left edge of left cube */
      gsl.appendChild(el('line', {
        x1: '280', y1: String(yHi), x2: '280', y2: String(yLo),
        stroke: '#FF0860', 'stroke-width': '2.1', 'stroke-linecap': 'round',
        opacity: introOp.toFixed(3)
      }));
      gsl.appendChild(el('circle', { cx: '280', cy: String(yHi), r: '2.2', fill: '#FF0860', opacity: introOp.toFixed(3) }));
      gsl.appendChild(el('circle', { cx: '280', cy: String(yLo), r: '2.2', fill: '#FF0860', opacity: introOp.toFixed(3) }));

      /* Vertical search track at x = 1/4 */
      gsl.appendChild(el('line', {
        x1: String(xTrack), y1: '52', x2: String(xTrack), y2: '172',
        stroke: '#94a3b8', 'stroke-width': '0.7', 'stroke-dasharray': '2,2',
        opacity: introOp.toFixed(3)
      }));
      /* Periodic axis break between 3/8 (y=66) and 5/4 (y=36) */
      gsl.appendChild(el('line', { x1: String(xTrack - 5), y1: '51', x2: String(xTrack + 5), y2: '48', stroke: '#94a3b8', 'stroke-width': '0.8', opacity: introOp.toFixed(3) }));
      gsl.appendChild(el('line', { x1: String(xTrack - 5), y1: '47', x2: String(xTrack + 5), y2: '44', stroke: '#94a3b8', 'stroke-width': '0.8', opacity: introOp.toFixed(3) }));

      /* Past evaluated markers on the slice */
      for (var si = 0; si < CHOICES.length; si++) {
        var ch = CHOICES[si];
        var visited = t >= ch.tStart + 0.5;
        if (!visited) continue;
        var cyS = ch.slY;
        if (ch.kind === 'reject') {
          gsl.appendChild(el('circle', { cx: String(xTrack), cy: String(cyS), r: '2.8', fill: '#ffffff', stroke: '#64748b', 'stroke-width': '0.95', opacity: (0.85 * globalAlpha).toFixed(3) }));
          drawCrossMark(gsl, xTrack, cyS, 1.5, '#64748b', 0.85 * globalAlpha);
        } else if (ch.kind === 'accept') {
          gsl.appendChild(el('circle', { cx: String(xTrack), cy: String(cyS), r: '3.2', fill: '#FF0860', opacity: globalAlpha.toFixed(3) }));
        } else if (ch.kind === 'dup') {
          gsl.appendChild(el('circle', { cx: String(xTrack), cy: '36', r: '2.6', fill: '#ffffff', stroke: '#FF0860', 'stroke-width': '0.95', 'stroke-dasharray': '1.8,1.2', opacity: (0.85 * globalAlpha).toFixed(3) }));
        }
        /* Small z label on left of dot */
        var zl = el('text', {
          x: String(xTrack - 10), y: String(cyS + 2.5),
          'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '6.8',
          fill: ch.kind === 'accept' ? '#FF0860' : '#475569',
          'font-weight': ch.kind === 'accept' ? '600' : '400',
          opacity: (0.9 * globalAlpha).toFixed(3)
        });
        zl.textContent = ch.zLabel;
        gsl.appendChild(zl);
      }

      /* Margin bracket for active choice 0, 1, 2 */
      if (activeIdx === 0 && t >= 1.1) {
        gsl.appendChild(el('line', { x1: String(xTrack + 12), y1: String(yLo), x2: String(xTrack + 12), y2: '162', stroke: '#64748b', 'stroke-width': '0.9', opacity: globalAlpha.toFixed(3) }));
        gsl.appendChild(el('line', { x1: String(xTrack + 9), y1: String(yLo), x2: String(xTrack + 15), y2: String(yLo), stroke: '#64748b', 'stroke-width': '0.8', opacity: globalAlpha.toFixed(3) }));
        gsl.appendChild(el('line', { x1: String(xTrack + 9), y1: '162', x2: String(xTrack + 15), y2: '162', stroke: '#64748b', 'stroke-width': '0.8', opacity: globalAlpha.toFixed(3) }));
        var m0 = el('text', { x: String(xTrack + 18), y: '153', 'font-family': 'monospace,monospace', 'font-size': '6.8', fill: '#475569', opacity: globalAlpha.toFixed(3) });
        m0.textContent = '−1/16';
        gsl.appendChild(m0);
      } else if (activeIdx === 1 && t >= 3.0) {
        gsl.appendChild(el('line', { x1: String(xTrack + 31), y1: String(yHi), x2: String(xTrack + 31), y2: String(yMid), stroke: '#FF0860', 'stroke-width': '0.9', opacity: globalAlpha.toFixed(3) }));
        gsl.appendChild(el('line', { x1: String(xTrack + 28), y1: String(yHi), x2: String(xTrack + 34), y2: String(yHi), stroke: '#FF0860', 'stroke-width': '0.8', opacity: globalAlpha.toFixed(3) }));
        gsl.appendChild(el('line', { x1: String(xTrack + 28), y1: String(yMid), x2: String(xTrack + 34), y2: String(yMid), stroke: '#FF0860', 'stroke-width': '0.8', opacity: globalAlpha.toFixed(3) }));
        var m1 = el('text', { x: String(xTrack + 37), y: '105', 'font-family': 'monospace,monospace', 'font-size': '6.8', fill: '#FF0860', 'font-weight': '600', opacity: globalAlpha.toFixed(3) });
        m1.textContent = '+1/16';
        gsl.appendChild(m1);
      } else if (activeIdx === 2 && t >= 5.0) {
        gsl.appendChild(el('line', { x1: String(xTrack + 12), y1: '66', x2: String(xTrack + 12), y2: String(yHi), stroke: '#64748b', 'stroke-width': '0.9', opacity: globalAlpha.toFixed(3) }));
        gsl.appendChild(el('line', { x1: String(xTrack + 9), y1: '66', x2: String(xTrack + 15), y2: '66', stroke: '#64748b', 'stroke-width': '0.8', opacity: globalAlpha.toFixed(3) }));
        gsl.appendChild(el('line', { x1: String(xTrack + 9), y1: String(yHi), x2: String(xTrack + 15), y2: String(yHi), stroke: '#64748b', 'stroke-width': '0.8', opacity: globalAlpha.toFixed(3) }));
        var m2 = el('text', { x: String(xTrack + 18), y: '80', 'font-family': 'monospace,monospace', 'font-size': '6.8', fill: '#475569', opacity: globalAlpha.toFixed(3) });
        m2.textContent = '−1/16';
        gsl.appendChild(m2);
      }

      /* Periodic wrap arrow on choice 4 and hold */
      if (activeIdx === 3 && wrapProg > 0.02) {
        var arcOp = clamp01(wrapProg * 2) * globalAlpha;
        gsl.appendChild(el('path', {
          d: 'M309,36 C356,36 356,114 313,114',
          fill: 'none', stroke: '#FF0860', 'stroke-width': '1.05',
          'stroke-dasharray': '2.8,2', 'stroke-opacity': (0.85 * arcOp).toFixed(3)
        }));
        /* Arrowhead pointing left at (312, 114) */
        gsl.appendChild(el('polygon', {
          points: '311,114 317,111.2 317,116.8',
          fill: '#FF0860', opacity: (0.85 * arcOp).toFixed(3)
        }));
        var wrapTxt = el('text', {
          x: '355', y: '77', 'font-family': 'monospace,monospace', 'font-size': '6.8',
          fill: '#FF0860', 'font-weight': '600', opacity: arcOp.toFixed(3)
        });
        wrapTxt.textContent = 'mod 1';
        gsl.appendChild(wrapTxt);
      }

      /* Active moving guest marker on slice */
      if (guestVisible) {
        var gx = xTrack;
        var gy = guestSlY;
        if (activeIdx === 3 && wrapProg > 0 && wrapProg < 1) {
          /* Follow Bezier curve during periodic wrap */
          var u = wrapProg, om = 1 - u;
          gx = om * om * om * 304 + 3 * om * om * u * 356 + 3 * om * u * u * 356 + u * u * u * 304;
          gy = om * om * om * 36 + 3 * om * om * u * 36 + 3 * om * u * u * 114 + u * u * u * 114;
        }
        var pNow = acceptPulse || dupPulse;
        if (pNow > 0 && pNow < 1) {
          gsl.appendChild(el('circle', {
            cx: gx.toFixed(1), cy: gy.toFixed(1),
            r: (4 + easeOutCubic(pNow) * 11).toFixed(1),
            fill: 'none', stroke: '#FF0860', 'stroke-width': '1.1',
            'stroke-opacity': ((1 - pNow) * 0.78 * globalAlpha).toFixed(3)
          }));
        }
        if (guestKind === 'accept' || guestKind === 'dup') {
          gsl.appendChild(el('circle', { cx: gx.toFixed(1), cy: gy.toFixed(1), r: '5.2', fill: '#FF0860', 'fill-opacity': (0.15 * globalAlpha).toFixed(3), stroke: '#FF0860', 'stroke-width': '0.9', 'stroke-dasharray': guestKind === 'dup' ? '2,1.4' : 'none', opacity: globalAlpha.toFixed(3) }));
          gsl.appendChild(el('circle', { cx: gx.toFixed(1), cy: gy.toFixed(1), r: '3.2', fill: '#FF0860', opacity: globalAlpha.toFixed(3) }));
        } else {
          gsl.appendChild(el('circle', { cx: gx.toFixed(1), cy: gy.toFixed(1), r: '3.4', fill: '#ffffff', stroke: '#1f2937', 'stroke-width': '1.15', opacity: globalAlpha.toFixed(3) }));
        }
      }

      /* ---- Panel 3: Completion ledger ---- */
      clear(gtb);
      var hdrAttrs = { 'font-family': 'monospace,monospace', 'font-size': '6.8', fill: '#64748b', opacity: introOp.toFixed(3) };
      var h1 = el('text', Object.assign({ x: '414', y: '34' }, hdrAttrs)); h1.textContent = 'z';
      var h2 = el('text', Object.assign({ x: '464', y: '34' }, hdrAttrs)); h2.textContent = 'margin';
      var h3 = el('text', Object.assign({ x: '594', y: '34', 'text-anchor': 'end' }, hdrAttrs)); h3.textContent = 'verdict';
      gtb.appendChild(h1); gtb.appendChild(h2); gtb.appendChild(h3);
      gtb.appendChild(el('line', { x1: '408', y1: '39', x2: '600', y2: '39', stroke: '#000', 'stroke-opacity': (0.12 * introOp).toFixed(3), 'stroke-width': '0.6' }));

      for (var ri = 0; ri < CHOICES.length; ri++) {
        var row = CHOICES[ri];
        var ry = 45 + ri * 28;
        var isCurrent = activeIdx === ri && t < 8.7;
        var isDone = t >= row.tStart + 0.65;
        var rowOp = (isDone || isCurrent) ? globalAlpha : (0.28 * introOp);

        /* Row background */
        if (row.kind === 'accept' && isDone) {
          gtb.appendChild(el('rect', { x: '408', y: String(ry), width: '192', height: '23', rx: '2.5', fill: '#FF0860', 'fill-opacity': (0.09 * globalAlpha).toFixed(3) }));
        } else if (isCurrent) {
          gtb.appendChild(el('rect', { x: '408', y: String(ry), width: '192', height: '23', rx: '2.5', fill: '#1f2937', 'fill-opacity': (0.05 * globalAlpha).toFixed(3) }));
        }
        if (isCurrent) {
          gtb.appendChild(el('rect', { x: '408', y: String(ry + 2), width: '2.2', height: '19', rx: '1', fill: '#FF0860', opacity: globalAlpha.toFixed(3) }));
        }

        var tz = el('text', {
          x: '416', y: String(ry + 14.5),
          'font-family': 'monospace,monospace', 'font-size': '8.2',
          fill: (row.kind === 'accept' && isDone) ? '#FF0860' : '#1f2937',
          'font-weight': (row.kind === 'accept' && isDone) ? '600' : '500',
          opacity: rowOp.toFixed(3)
        });
        tz.textContent = row.zLabel;
        gtb.appendChild(tz);

        var tm = el('text', {
          x: '464', y: String(ry + 14.5),
          'font-family': 'monospace,monospace', 'font-size': '7.6',
          fill: (row.kind === 'accept' && isDone) ? '#FF0860' : '#475569',
          opacity: (isDone ? globalAlpha : 0.25 * introOp).toFixed(3)
        });
        tm.textContent = isDone ? row.margin : '…';
        gtb.appendChild(tm);

        /* Verdict badge */
        if (isDone) {
          var pillX = 543, pillW = 52;
          if (row.kind === 'accept') {
            gtb.appendChild(el('rect', { x: String(pillX), y: String(ry + 4), width: String(pillW), height: '15', rx: '2.2', fill: '#FF0860', opacity: globalAlpha.toFixed(3) }));
          } else if (row.kind === 'dup') {
            gtb.appendChild(el('rect', { x: String(pillX), y: String(ry + 4), width: String(pillW), height: '15', rx: '2.2', fill: 'none', stroke: '#FF0860', 'stroke-width': '0.9', opacity: globalAlpha.toFixed(3) }));
          } else {
            gtb.appendChild(el('rect', { x: String(pillX), y: String(ry + 4), width: String(pillW), height: '15', rx: '2.2', fill: '#cbd5e1', 'fill-opacity': (0.55 * globalAlpha).toFixed(3) }));
          }
          var tv = el('text', {
            x: String(pillX + pillW / 2), y: String(ry + 14.2),
            'text-anchor': 'middle', 'font-family': 'monospace,monospace', 'font-size': '6.8',
            'font-weight': '600',
            fill: row.kind === 'accept' ? '#ffffff' : (row.kind === 'dup' ? '#FF0860' : '#475569'),
            opacity: globalAlpha.toFixed(3)
          });
          tv.textContent = row.verdict;
          gtb.appendChild(tv);
        }
      }

      /* Summary footer inside ledger panel */
      gtb.appendChild(el('line', { x1: '408', y1: '160', x2: '600', y2: '160', stroke: '#000', 'stroke-opacity': (0.12 * introOp).toFixed(3), 'stroke-width': '0.6' }));
      var sumL = el('text', { x: '414', y: '176', 'font-family': 'monospace,monospace', 'font-size': '7.4', fill: '#475569', opacity: introOp.toFixed(3) });
      sumL.textContent = completedCount >= 4 ? 'exhausted' : ('checked ' + completedCount + ' / 4');
      var sumR = el('text', { x: '594', y: '176', 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '7.4', fill: completedCount >= 2 ? '#FF0860' : '#64748b', 'font-weight': '600', opacity: introOp.toFixed(3) });
      sumR.textContent = completedCount >= 2 ? '1 unique .xcl' : '0 accepted';
      gtb.appendChild(sumL);
      gtb.appendChild(sumR);
    }

    bindOrbitAndLoop({
      svg: svg, hit: hit, hint: hint,
      defaultYaw: 34 * Math.PI / 180,
      defaultPitch: 24 * Math.PI / 180,
      cycleDuration: CYCLE,
      holdTime: HOLD_T,
      render: renderCompletion
    });
  })();

  /* ==================== 4. Unimodular Basis Shear & Origin Shift ==================== */
  (function initCanonicalShear() {
    var svg = document.getElementById('gpac-anim-canonical');
    if (!svg) return;

    var g3d = document.getElementById('can-3d');
    var g2d = document.getElementById('can-2d');
    var grd = document.getElementById('can-rd');
    var phaseEl = document.getElementById('can-phase');
    var detailEl = document.getElementById('can-detail');
    var hit = document.getElementById('can-3d-hit');
    var hint = document.getElementById('can-hint');

    /* Primitive FCC basis for NaCl (example_nacl.xcl, a_conv = sqrt(159/5) A):
       Normalized to a_conv = 1 so a1=(0,0.5,0.5), a2=(0.5,0,0.5), a3=(0.5,0.5,0).
       det([a1,a2,a3]) = +1/4 (strictly right-handed).
       Unimodular shear U(u1, u2) = [[1, u1, 0], [0, 1, u2], [0, 0, 1]], det U = +1 identically.
       Origin shift o = -(1/3 a1 + 1/4 a2 + 1/2 a3) slides to (0, 0, 0). */
    var A1 = [0, 0.5, 0.5];
    var A2 = [0.5, 0, 0.5];
    var A3 = [0.5, 0.5, 0];
    var ORIG_SHIFT = [
      -(A1[0] / 3 + A2[0] / 4 + A3[0] / 2),
      -(A1[1] / 3 + A2[1] / 4 + A3[1] / 2),
      -(A1[2] / 3 + A2[2] / 4 + A3[2] / 2)
    ];
    var CAN_CENTER = [0.56, 0.44, 0.46];
    var SCALE3D = 54.0;

    function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
    function scale3(v, s) { return [v[0] * s, v[1] * s, v[2] * s]; }

    function cellVerts(u1, u2, sh) {
      var o = scale3(ORIG_SHIFT, sh);
      var b1 = add3(A1, scale3(A2, u1));
      var b2 = add3(A2, scale3(A3, u2));
      var b3 = A3;
      var out = [];
      for (var i = 0; i < 8; i++) {
        var c1 = (i & 4) ? 1 : 0;
        var c2 = (i & 2) ? 1 : 0;
        var c3 = (i & 1) ? 1 : 0;
        out.push([
          o[0] + c1 * b1[0] + c2 * b2[0] + c3 * b3[0],
          o[1] + c1 * b1[1] + c2 * b2[1] + c3 * b3[1],
          o[2] + c1 * b1[2] + c2 * b2[2] + c3 * b3[2]
        ]);
      }
      return out;
    }

    var GHOST_VERTS = cellVerts(1, 1, 1);

    /* Fixed immobile NaCl crystal lattice cloud */
    var LATTICE_ATOMS = [];
    (function buildLattice() {
      var seen = {};
      for (var n1 = -2; n1 <= 3; n1++) {
        for (var n2 = -2; n2 <= 3; n2++) {
          for (var n3 = -2; n3 <= 3; n3++) {
            var px = n1 * A1[0] + n2 * A2[0] + n3 * A3[0];
            var py = n1 * A1[1] + n2 * A2[1] + n3 * A3[1];
            var pz = n1 * A1[2] + n2 * A2[2] + n3 * A3[2];
            var pts = [
              { pos: [px, py, pz], sp: 'Cl', isOrigin: (n1 === 0 && n2 === 0 && n3 === 0) },
              { pos: [px + 0.5, py + 0.5, pz + 0.5], sp: 'Na', isOrigin: false }
            ];
            for (var k = 0; k < 2; k++) {
              var p = pts[k].pos;
              var dx = p[0] - CAN_CENTER[0], dy = p[1] - CAN_CENTER[1], dz = p[2] - CAN_CENTER[2];
              if (dx * dx + dy * dy + dz * dz > 1.05 * 1.05) continue;
              var key = Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4) + ',' + Math.round(p[2] * 4);
              if (seen[key]) continue;
              seen[key] = true;
              LATTICE_ATOMS.push(pts[k]);
            }
          }
        }
      }
    })();

    function drawArrow2D(parent, x1, y1, x2, y2, stroke, width, op) {
      parent.appendChild(el('line', {
        x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1),
        stroke: stroke, 'stroke-width': String(width), 'stroke-linecap': 'round', opacity: op.toFixed(3)
      }));
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / len, uy = dy / len;
      var px = -uy, py = ux;
      var hL = 5.2, hW = 2.6;
      var p1 = x2.toFixed(1) + ',' + y2.toFixed(1);
      var p2 = (x2 - ux * hL + px * hW).toFixed(1) + ',' + (y2 - uy * hL + py * hW).toFixed(1);
      var p3 = (x2 - ux * hL - px * hW).toFixed(1) + ',' + (y2 - uy * hL - py * hW).toFixed(1);
      parent.appendChild(el('polygon', { points: p1 + ' ' + p2 + ' ' + p3, fill: stroke, opacity: op.toFixed(3) }));
    }

    var CYCLE = 12.0;
    var HOLD_T = 8.8;

    function renderCanonical(t, baseYaw, pitch, userOrbited) {
      /* Timeline:
         0.0 - 1.5s:  hold sheared + origin-shifted input (u1=1, u2=1, sh=1)
         1.5 - 3.3s:  un-shear u2: 1 -> 0
         3.3 - 5.2s:  un-shear u1: 1 -> 0
         5.2 - 7.1s:  origin shift sh: 1 -> 0 (snap onto Hall 523 origin)
         7.1 - 11.0s: locked canonical word + gentle 3D sway
         11.0 - 12.0s: smooth re-shear back to start for seamless loop */
      var u1 = 1, u2 = 1, sh = 1;
      var lockPulse = 0;
      var stage = 0; /* 0: sheared, 1: metric NF, 2: origin gauge, 3: locked */

      if (t < 1.5) {
        u1 = 1; u2 = 1; sh = 1; stage = 0;
      } else if (t < 3.3) {
        u2 = 1 - easeInOutCubic((t - 1.5) / 1.8);
        u1 = 1; sh = 1; stage = 1;
      } else if (t < 5.2) {
        u2 = 0;
        u1 = 1 - easeInOutCubic((t - 3.3) / 1.9);
        sh = 1; stage = 1;
      } else if (t < 7.1) {
        u1 = 0; u2 = 0;
        sh = 1 - easeInOutCubic((t - 5.2) / 1.9);
        stage = 2;
      } else if (t < 11.0) {
        u1 = 0; u2 = 0; sh = 0; stage = 3;
        if (t < 8.1) lockPulse = (t - 7.1) / 1.0;
      } else {
        var r = easeInOutCubic((t - 11.0) / 1.0);
        u1 = r; u2 = r; sh = r; stage = 0;
      }

      var yaw = baseYaw;
      if (!userOrbited && t >= 7.1 && t < 11.0) {
        yaw = baseYaw + Math.sin(((t - 7.1) / 3.9) * Math.PI * 2) * 0.30;
      }

      /* Live status bar */
      if (stage === 0) {
        phaseEl.textContent = 'sheared input';
        detailEl.textContent = 'U ∈ SL(3,Z) · origin shifted · same crystal';
      } else if (stage === 1) {
        phaseEl.textContent = 'metric normal form';
        detailEl.textContent = 'unimodular U⁻¹ · det U = +1 · lattice fixed';
      } else if (stage === 2) {
        phaseEl.textContent = '530-Hall gauge';
        detailEl.textContent = 'origin shift → (0, 0, 0) · Wyckoff 4a / 4b';
      } else {
        phaseEl.textContent = 'canonical word';
        detailEl.textContent = 'HALL 523 · sha256 = 5c6994ce… (byte-equal)';
      }

      /* ---- Panel 1: 3D fixed lattice + morphing cell ---- */
      clear(g3d);

      /* Ghost outline of starting sheared cell */
      drawWireBox3D(g3d, GHOST_VERTS, CAN_CENTER, yaw, pitch, SCALE3D, 97, 108, {
        wireOnly: true,
        opacity: 0.22,
        frontStroke: '#94a3b8',
        backStroke: '#cbd5e1',
        frontDash: '2.5,2.2',
        backDash: '2,2.5',
        frontWidth: 0.65,
        backWidth: 0.55
      });

      /* Project and depth-sort the completely IMMOBILE NaCl atoms */
      var atomsProj = LATTICE_ATOMS.map(function (a) {
        var p = project3D(a.pos, CAN_CENTER, yaw, pitch, SCALE3D, 97, 108);
        return { p: p, sp: a.sp, isOrigin: a.isOrigin };
      });
      atomsProj.sort(function (a, b) { return a.p[2] - b.p[2]; });
      for (var ai = 0; ai < atomsProj.length; ai++) {
        var ap = atomsProj[ai];
        var depthNorm = clamp01((ap.p[2] + 1.1) / 2.2);
        var rad = ap.sp === 'Cl' ? (2.1 + 1.3 * depthNorm) : (1.8 + 1.1 * depthNorm);
        var op = 0.26 + 0.58 * depthNorm;
        g3d.appendChild(el('circle', {
          cx: ap.p[0].toFixed(1), cy: ap.p[1].toFixed(1), r: rad.toFixed(2),
          fill: ap.sp === 'Cl' ? '#FF0860' : '#64748b',
          'fill-opacity': (ap.sp === 'Cl' ? op * 0.72 : op * 0.78).toFixed(3)
        }));
        if (ap.isOrigin && stage === 3 && lockPulse > 0 && lockPulse < 1) {
          g3d.appendChild(el('circle', {
            cx: ap.p[0].toFixed(1), cy: ap.p[1].toFixed(1),
            r: (4 + easeOutCubic(lockPulse) * 14).toFixed(1),
            fill: 'none', stroke: '#FF0860', 'stroke-width': '1.2',
            'stroke-opacity': ((1 - lockPulse) * 0.85).toFixed(3)
          }));
        }
      }

      /* Active cell parallelepiped */
      var curVerts = cellVerts(u1, u2, sh);
      var activeMix = stage === 3 ? 0.9 : (stage === 0 ? 0.15 : 0.65);
      var projCell = drawWireBox3D(g3d, curVerts, CAN_CENTER, yaw, pitch, SCALE3D, 97, 108, {
        opacity: 1,
        frontStroke: mixRGB(INK, PINK, activeMix * 0.72),
        backStroke: mixRGB([100, 116, 139], PINK, activeMix * 0.45),
        frontWidth: 1.25,
        backWidth: 0.75,
        accentMix: activeMix,
        baseAlpha: 0.05,
        lightAlpha: 0.08
      });
      /* Highlight active cell origin corner */
      g3d.appendChild(el('circle', {
        cx: projCell[0][0].toFixed(1), cy: projCell[0][1].toFixed(1),
        r: '3.0', fill: '#FF0860', stroke: '#ffffff', 'stroke-width': '0.9'
      }));

      /* Subtle legend at bottom of 3D panel */
      g3d.appendChild(el('circle', { cx: '10', cy: '183', r: '2.6', fill: '#64748b', 'fill-opacity': '0.75' }));
      var lgNa = el('text', { x: '16', y: '185.5', 'font-family': 'monospace,monospace', 'font-size': '6.6', fill: '#64748b' });
      lgNa.textContent = 'Na';
      g3d.appendChild(lgNa);
      g3d.appendChild(el('circle', { cx: '34', cy: '183', r: '2.6', fill: '#FF0860', 'fill-opacity': '0.72' }));
      var lgCl = el('text', { x: '40', y: '185.5', 'font-family': 'monospace,monospace', 'font-size': '6.6', fill: '#64748b' });
      lgCl.textContent = 'Cl (fixed)';
      g3d.appendChild(lgCl);

      /* ---- Panel 2: 2D (a1, a2) Basis Shear Slice ---- */
      clear(g2d);
      var ox = 274, oy = 142;
      var e1x = 38, e1y = 0;
      var e2x = 19, e2y = -32.91;

      /* Immobile 60 deg primitive lattice dots */
      for (var m = -4; m <= 5; m++) {
        for (var n = -3; n <= 5; n++) {
          var lx = ox + m * e1x + n * e2x;
          var ly = oy + m * e1y + n * e2y;
          if (lx >= 200 && lx <= 400 && ly >= 20 && ly <= 192) {
            g2d.appendChild(el('circle', { cx: lx.toFixed(1), cy: ly.toFixed(1), r: '2.1', fill: '#FF0860', 'fill-opacity': '0.42' }));
          }
          var nx = lx + 0.5 * (e1x + e2x);
          var ny = ly + 0.5 * (e1y + e2y);
          if (nx >= 200 && nx <= 400 && ny >= 20 && ny <= 192) {
            g2d.appendChild(el('circle', { cx: nx.toFixed(1), cy: ny.toFixed(1), r: '1.7', fill: '#64748b', 'fill-opacity': '0.40' }));
          }
        }
      }

      /* Canonical origin crosshair */
      g2d.appendChild(el('circle', { cx: String(ox), cy: String(oy), r: '4.5', fill: 'none', stroke: '#FF0860', 'stroke-width': '0.7', 'stroke-opacity': stage === 3 ? '0.85' : '0.35' }));
      if (stage === 3 && lockPulse > 0 && lockPulse < 1) {
        g2d.appendChild(el('circle', {
          cx: String(ox), cy: String(oy),
          r: (5 + easeOutCubic(lockPulse) * 14).toFixed(1),
          fill: 'none', stroke: '#FF0860', 'stroke-width': '1.1',
          'stroke-opacity': ((1 - lockPulse) * 0.8).toFixed(3)
        }));
      }

      /* Ghost sheared+shifted parallelogram */
      var g0x = ox - (e1x / 3 + e2x / 4), g0y = oy - (e1y / 3 + e2y / 4);
      var gv1x = e1x + e2x, gv1y = e1y + e2y;
      var ghostPts = [
        [g0x, g0y], [g0x + gv1x, g0y + gv1y],
        [g0x + gv1x + e2x, g0y + gv1y + e2y], [g0x + e2x, g0y + e2y]
      ].map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      g2d.appendChild(el('polygon', {
        points: ghostPts, fill: 'none', stroke: '#94a3b8',
        'stroke-width': '0.8', 'stroke-dasharray': '2.5,2', 'stroke-opacity': '0.65'
      }));

      /* Active parallelogram: origin slides with sh, first basis vector shears with u1 */
      var p0x = ox - sh * (e1x / 3 + e2x / 4);
      var p0y = oy - sh * (e1y / 3 + e2y / 4);
      var v1x = e1x + u1 * e2x, v1y = e1y + u1 * e2y;
      var v2x = e2x, v2y = e2y;
      var activePts = [
        [p0x, p0y], [p0x + v1x, p0y + v1y],
        [p0x + v1x + v2x, p0y + v1y + v2y], [p0x + v2x, p0y + v2y]
      ].map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      g2d.appendChild(el('polygon', {
        points: activePts,
        fill: mixRGBA(SLATE, PINK, activeMix, 0.13),
        stroke: mixRGB(INK, PINK, activeMix * 0.5),
        'stroke-width': '1.05', 'stroke-linejoin': 'round'
      }));

      /* Bold basis vector arrows b1, b2 */
      drawArrow2D(g2d, p0x, p0y, p0x + v1x, p0y + v1y, '#FF0860', 1.4, 0.92);
      drawArrow2D(g2d, p0x, p0y, p0x + v2x, p0y + v2y, '#1f2937', 1.35, 0.92);
      g2d.appendChild(el('circle', { cx: p0x.toFixed(1), cy: p0y.toFixed(1), r: '2.7', fill: '#FF0860' }));

      /* Basis labels */
      var lb1 = el('text', { x: (p0x + v1x + 5).toFixed(1), y: (p0y + v1y + 3).toFixed(1), 'font-family': 'monospace,monospace', 'font-size': '7.2', fill: '#FF0860', 'font-weight': '600' });
      lb1.textContent = u1 > 0.05 ? 'a₁+a₂' : 'a₁';
      var lb2 = el('text', { x: (p0x + v2x - 14).toFixed(1), y: (p0y + v2y - 3).toFixed(1), 'font-family': 'monospace,monospace', 'font-size': '7.2', fill: '#1f2937', 'font-weight': '600' });
      lb2.textContent = 'a₂';
      g2d.appendChild(lb1);
      g2d.appendChild(lb2);

      var areaNote = el('text', { x: '394', y: '185', 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '6.7', fill: '#64748b' });
      areaNote.textContent = 'area = const · lattice fixed';
      g2d.appendChild(areaNote);

      /* ---- Panel 3: Canonical Word Dashboard ---- */
      clear(grd);
      var rDet = el('text', { x: '410', y: '35', 'font-family': 'monospace,monospace', 'font-size': '7.5', fill: '#1f2937', 'font-weight': '600' });
      rDet.textContent = 'det U = +1';
      var rVol = el('text', { x: '598', y: '35', 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '7.2', fill: '#FF0860', 'font-weight': '600' });
      rVol.textContent = 'vol invariant';
      grd.appendChild(rDet); grd.appendChild(rVol);

      /* Live GRAM matrix readout (exact rationals at integer stops, live values during glide) */
      var gHdr = el('text', { x: '410', y: '51', 'font-family': 'monospace,monospace', 'font-size': '6.7', fill: '#64748b' });
      gHdr.textContent = 'GRAM (g₁₁ g₂₂ g₃₃ / g₁₂ g₁₃ g₂₃)';
      grd.appendChild(gHdr);

      var gLine1, gLine2;
      if (u1 > 0.98 && u2 > 0.98) {
        gLine1 = '477/10  477/10  159/10';
        gLine2 = ' 159/4  159/10  477/20';
      } else if (u1 > 0.98 && u2 < 0.02) {
        gLine1 = '477/10  159/10  159/10';
        gLine2 = '477/20  159/10  159/20';
      } else if (u1 < 0.02 && u2 < 0.02) {
        gLine1 = '159/10  159/10  159/10';
        gLine2 = '159/20  159/20  159/20';
      } else {
        /* Compute continuous Gram entries from U(u1, u2) * G0 * U^T */
        var f11 = 15.9 * (1 + u1 + u1 * u1);
        var f22 = 15.9 * (1 + u2 + u2 * u2);
        var f33 = 15.9;
        var f12 = 15.9 * (0.5 + u1 + 0.5 * u2 + 0.5 * u1 * u2);
        var f13 = 15.9 * (0.5 + 0.5 * u1);
        var f23 = 15.9 * (0.5 + u2);
        gLine1 = f11.toFixed(1).padStart(6, ' ') + '  ' + f22.toFixed(1).padStart(6, ' ') + '  ' + f33.toFixed(1).padStart(6, ' ');
        gLine2 = f12.toFixed(1).padStart(6, ' ') + '  ' + f13.toFixed(1).padStart(6, ' ') + '  ' + f23.toFixed(1).padStart(6, ' ');
      }
      var gramColor = (u1 < 0.02 && u2 < 0.02) ? '#FF0860' : '#1f2937';
      var gt1 = el('text', { x: '410', y: '65', 'font-family': 'monospace,monospace', 'font-size': '7.6', fill: gramColor, 'font-weight': (u1 < 0.02 && u2 < 0.02) ? '600' : '500' });
      gt1.textContent = gLine1;
      var gt2 = el('text', { x: '410', y: '78', 'font-family': 'monospace,monospace', 'font-size': '7.6', fill: gramColor, 'font-weight': (u1 < 0.02 && u2 < 0.02) ? '600' : '500' });
      gt2.textContent = gLine2;
      grd.appendChild(gt1); grd.appendChild(gt2);

      grd.appendChild(el('line', { x1: '408', y1: '87', x2: '600', y2: '87', stroke: '#000', 'stroke-opacity': '0.12', 'stroke-width': '0.6' }));

      /* 3-stage pipeline indicators */
      var steps = [
        { label: '1  HNF + metric NF', active: stage === 1, done: stage >= 2 },
        { label: '2  530-Hall origin gauge', active: stage === 2, done: stage >= 3 },
        { label: '3  HALL 523 · Fm-3m', active: false, done: stage === 3 }
      ];
      for (var si = 0; si < 3; si++) {
        var st = steps[si];
        var sy = 102 + si * 16;
        var col = st.done ? '#FF0860' : (st.active ? '#1f2937' : '#94a3b8');
        grd.appendChild(el('circle', {
          cx: '414', cy: String(sy - 2.5), r: st.active || st.done ? '2.5' : '1.9',
          fill: st.done || st.active ? '#FF0860' : 'none',
          stroke: col, 'stroke-width': '0.9'
        }));
        var stTxt = el('text', {
          x: '422', y: String(sy),
          'font-family': 'monospace,monospace', 'font-size': '7.3',
          fill: col, 'font-weight': (st.active || st.done) ? '600' : '400'
        });
        stTxt.textContent = st.label;
        grd.appendChild(stTxt);
        if (st.done) {
          var ck = el('text', { x: '596', y: String(sy), 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '7.5', fill: '#FF0860', 'font-weight': '600' });
          ck.textContent = '✓';
          grd.appendChild(ck);
        }
      }

      /* Locked SHA-256 identity box */
      var locked = stage === 3;
      grd.appendChild(el('rect', {
        x: '408', y: '148', width: '192', height: '38', rx: '3',
        fill: locked ? '#FF0860' : '#475569',
        'fill-opacity': locked ? '0.09' : '0.04',
        stroke: locked ? '#FF0860' : '#cbd5e1',
        'stroke-width': locked ? '1.0' : '0.7'
      }));
      var shaT = el('text', {
        x: '504', y: '164', 'text-anchor': 'middle',
        'font-family': 'monospace,monospace', 'font-size': '8.2',
        fill: locked ? '#FF0860' : '#64748b', 'font-weight': '600'
      });
      shaT.textContent = locked ? 'sha256 = 5c6994ce…' : 'searching canonical form…';
      var shaSub = el('text', {
        x: '504', y: '178', 'text-anchor': 'middle',
        'font-family': 'monospace,monospace', 'font-size': '6.6',
        fill: locked ? '#1f2937' : '#94a3b8'
      });
      shaSub.textContent = locked ? 'byte-identical to un-sheared NaCl' : 'ORB 11 10 · ORB 17 11';
      grd.appendChild(shaT);
      grd.appendChild(shaSub);
    }

    bindOrbitAndLoop({
      svg: svg, hit: hit, hint: hint,
      defaultYaw: 38 * Math.PI / 180,
      defaultPitch: 24 * Math.PI / 180,
      cycleDuration: CYCLE,
      holdTime: HOLD_T,
      render: renderCanonical
    });
  })();

  /* ==================== 5. Volume-Preserving Tetragonal L10 FePt ==================== */
  (function initFePtBridge() {
    var svg = document.getElementById('gpac-anim-fept');
    if (!svg) return;

    var g3d = document.getElementById('fept-3d');
    var gac = document.getElementById('fept-ac');
    var gmt = document.getElementById('fept-mt');
    var phaseEl = document.getElementById('fept-phase');
    var detailEl = document.getElementById('fept-detail');
    var hit = document.getElementById('fept-3d-hit');
    var hint = document.getElementById('fept-hint');

    /* Exact reference & rational stops from src/gpac/physical.py:
       fept_reference(): a0 = 273/100 A, c0 = 379/100 A, V0 = 28.246539 A^3
       volume_preserving_tetragonal(s): (a, b, c) = (s*a0, s*a0, s^-2 * c0), V/V0 = 1 exact */
    var A0 = 2.73;
    var C0 = 3.79;
    var STOPS = [
      { label: '9/10',  s: 0.90, g11: '6036849/1000000',  g33: '143641/6561' },
      { label: '19/20', s: 0.95, g11: '26904969/4000000', g33: '2298256/130321' },
      { label: '1',     s: 1.00, g11: '74529/10000',      g33: '143641/10000' },
      { label: '21/20', s: 1.05, g11: '32867289/4000000', g33: '2298256/194481' },
      { label: '11/10', s: 1.10, g11: '9018009/1000000',  g33: '143641/14641' }
    ];
    /* Auto-sweep sequence: 1 -> 9/10 -> 19/20 -> 1 -> 21/20 -> 11/10 -> 1 (seamless 12s loop) */
    var SEQ = [2, 0, 1, 2, 3, 4];
    var STEP_DUR = 2.0;
    var CYCLE = SEQ.length * STEP_DUR; /* 12.0s */
    var HOLD_T = 2.4; /* static/print shows s = 9/10 clearly deformed against s = 1 ghost */

    /* Persistent pill layer + dynamic readout layer inside #fept-mt so clicks never miss */
    var dynMt = el('g', {});
    var pillLayer = el('g', {});
    gmt.appendChild(dynMt);
    gmt.appendChild(pillLayer);

    var lockedIdx = null;
    var lockStartS = 1.0;
    var lockStartMs = 0;
    var currentS = 1.0;
    var pillNodes = [];
    var ctrl = null;

    for (var pi = 0; pi < STOPS.length; pi++) {
      (function (idx) {
        var px = 408 + idx * 39;
        var grp = el('g', { style: 'cursor:pointer;' });
        var rect = el('rect', {
          x: String(px), y: '27', width: '36', height: '17', rx: '2.5',
          fill: 'transparent', stroke: '#cbd5e1', 'stroke-width': '0.85'
        });
        var txt = el('text', {
          x: String(px + 18), y: '38.2', 'text-anchor': 'middle',
          'font-family': 'monospace,monospace', 'font-size': '7.2',
          fill: '#475569', 'font-weight': '600'
        });
        txt.textContent = STOPS[idx].label;
        grp.appendChild(rect);
        grp.appendChild(txt);
        grp.addEventListener('click', function (e) {
          e.stopPropagation();
          lockedIdx = idx;
          lockStartS = currentS;
          lockStartMs = performance.now();
          if (ctrl) {
            ctrl.renderNow();
            if (!reduced) ctrl.startLoop();
          }
        });
        pillLayer.appendChild(grp);
        pillNodes.push({ rect: rect, txt: txt });
      })(pi);
    }

    function tetVerts(a, c) {
      var ha = a * 0.5, hc = c * 0.5;
      return [
        [-ha, -ha, -hc], [-ha, -ha, hc],
        [-ha,  ha, -hc], [-ha,  ha, hc],
        [ ha, -ha, -hc], [ ha, -ha, hc],
        [ ha,  ha, -hc], [ ha,  ha, hc]
      ];
    }
    var REF_VERTS = tetVerts(A0, C0);
    var ZERO_CENTER = [0, 0, 0];
    var SCALE3D = 22.8;

    function updatePills(activeStopIdx) {
      for (var i = 0; i < pillNodes.length; i++) {
        var isAct = i === activeStopIdx;
        pillNodes[i].rect.setAttribute('fill', isAct ? '#FF0860' : 'rgba(255,255,255,0.35)');
        pillNodes[i].rect.setAttribute('stroke', isAct ? '#FF0860' : '#cbd5e1');
        pillNodes[i].txt.setAttribute('fill', isAct ? '#ffffff' : '#475569');
      }
    }

    function renderFePt(t, baseYaw, pitch, userOrbited) {
      var s, exactIdx = -1;
      if (lockedIdx !== null) {
        var targetS = STOPS[lockedIdx].s;
        var dtLock = reduced ? 1 : clamp01((performance.now() - lockStartMs) / 420);
        s = lerp(lockStartS, targetS, easeInOutCubic(dtLock));
        if (dtLock >= 0.99 || Math.abs(s - targetS) < 0.0005) {
          s = targetS;
          exactIdx = lockedIdx;
        }
      } else {
        var seg = Math.floor(t / STEP_DUR) % SEQ.length;
        var segT = t - seg * STEP_DUR;
        var fromIdx = SEQ[seg];
        var toIdx = SEQ[(seg + 1) % SEQ.length];
        if (segT < 1.32) {
          s = STOPS[fromIdx].s;
          exactIdx = fromIdx;
        } else {
          var p = easeInOutCubic((segT - 1.32) / (STEP_DUR - 1.32));
          s = lerp(STOPS[fromIdx].s, STOPS[toIdx].s, p);
        }
      }
      currentS = s;

      /* Nearest rational stop for pill highlight */
      var nearestIdx = 2, bestD = 99;
      for (var ni = 0; ni < STOPS.length; ni++) {
        var d = Math.abs(s - STOPS[ni].s);
        if (d < bestD) { bestD = d; nearestIdx = ni; }
      }
      updatePills(exactIdx >= 0 ? exactIdx : nearestIdx);

      var a = A0 * s;
      var c = C0 / (s * s);
      var ca = c / a;
      var yaw = baseYaw;
      if (!userOrbited && lockedIdx === null) {
        yaw = baseYaw + Math.sin((t / CYCLE) * Math.PI * 2) * 0.28;
      }

      /* Status bar */
      var stopLbl = exactIdx >= 0 ? ('s = ' + STOPS[exactIdx].label) : ('s = ' + s.toFixed(3));
      phaseEl.textContent = stopLbl;
      detailEl.textContent = 'c/a = ' + ca.toFixed(3) + ' · V/V₀ = 1 exact · RᵀGR = G';

      /* ---- Panel 1: 3D L10 FePt ---- */
      clear(g3d);
      /* Ghost s=1 wireframe */
      drawWireBox3D(g3d, REF_VERTS, ZERO_CENTER, yaw, pitch, SCALE3D, 97, 102, {
        wireOnly: true,
        opacity: 0.28,
        frontStroke: '#94a3b8',
        backStroke: '#cbd5e1',
        frontDash: '2.4,2',
        backDash: '2,2.4',
        frontWidth: 0.7,
        backWidth: 0.55
      });

      var curVerts = tetVerts(a, c);
      /* Subtle Pt mid-plane shading at z = 0 */
      var ha = a * 0.5;
      var midCorners = [[-ha, -ha, 0], [ha, -ha, 0], [ha, ha, 0], [-ha, ha, 0]].map(function (pt) {
        return project3D(pt, ZERO_CENTER, yaw, pitch, SCALE3D, 97, 102);
      });
      g3d.appendChild(el('polygon', {
        points: midCorners.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '),
        fill: 'rgba(51,65,85,0.06)', stroke: '#64748b', 'stroke-width': '0.55', 'stroke-dasharray': '2,2'
      }));

      /* Active tetragonal cell */
      var deformAmt = clamp01(Math.abs(s - 1) / 0.1);
      var projTet = drawWireBox3D(g3d, curVerts, ZERO_CENTER, yaw, pitch, SCALE3D, 97, 102, {
        opacity: 1,
        frontStroke: '#1f2937',
        backStroke: '#94a3b8',
        frontWidth: 1.05,
        backWidth: 0.7,
        accentMix: 0.25 + 0.45 * deformAmt,
        baseAlpha: 0.035,
        lightAlpha: 0.055
      });

      /* Depth-sorted atoms: 8 Fe corners (1a) + 1 Pt body center (1d) */
      var atoms = [];
      for (var vi = 0; vi < 8; vi++) {
        atoms.push({ p: projTet[vi], sp: 'Fe' });
      }
      atoms.push({ p: project3D([0, 0, 0], ZERO_CENTER, yaw, pitch, SCALE3D, 97, 102), sp: 'Pt' });
      atoms.sort(function (u, v) { return u.p[2] - v.p[2]; });
      for (var ai = 0; ai < atoms.length; ai++) {
        var at = atoms[ai];
        var dN = clamp01((at.p[2] + 3.0) / 6.0);
        if (at.sp === 'Pt') {
          g3d.appendChild(el('circle', {
            cx: at.p[0].toFixed(1), cy: at.p[1].toFixed(1), r: '6.2',
            fill: '#334155', stroke: '#ffffff', 'stroke-width': '0.9'
          }));
          g3d.appendChild(el('circle', {
            cx: (at.p[0] - 1.8).toFixed(1), cy: (at.p[1] - 1.8).toFixed(1), r: '1.6',
            fill: '#94a3b8', 'fill-opacity': '0.7'
          }));
        } else {
          var fr = (3.4 + 1.1 * dN).toFixed(2);
          g3d.appendChild(el('circle', {
            cx: at.p[0].toFixed(1), cy: at.p[1].toFixed(1), r: fr,
            fill: '#FF0860', 'fill-opacity': (0.68 + 0.30 * dN).toFixed(3),
            stroke: '#ffffff', 'stroke-width': '0.6'
          }));
        }
      }

      /* Legend inside 3D panel */
      g3d.appendChild(el('circle', { cx: '10', cy: '183', r: '3.0', fill: '#FF0860' }));
      var lf = el('text', { x: '16', y: '185.5', 'font-family': 'monospace,monospace', 'font-size': '6.7', fill: '#475569' });
      lf.textContent = 'Fe (1a)';
      g3d.appendChild(lf);
      g3d.appendChild(el('circle', { cx: '56', cy: '183', r: '3.5', fill: '#334155' }));
      var lp = el('text', { x: '63', y: '185.5', 'font-family': 'monospace,monospace', 'font-size': '6.7', fill: '#475569' });
      lp.textContent = 'Pt (1d)';
      g3d.appendChild(lp);

      /* ---- Panel 2: Along b (a-c elevation) ---- */
      clear(gac);
      var cxAC = 294, cyAC = 104, scAC = 23.6;
      var w0 = A0 * scAC, h0 = C0 * scAC;
      var wC = a * scAC, hC = c * scAC;

      /* Reference s=1 dashed ghost box */
      gac.appendChild(el('rect', {
        x: (cxAC - w0 / 2).toFixed(1), y: (cyAC - h0 / 2).toFixed(1),
        width: w0.toFixed(1), height: h0.toFixed(1),
        fill: 'none', stroke: '#94a3b8', 'stroke-width': '0.85', 'stroke-dasharray': '2.6,2'
      }));

      /* Active deformed rectangle + subtle Fe/Pt layer bands */
      var xL = cxAC - wC / 2, xR = cxAC + wC / 2;
      var yT = cyAC - hC / 2, yB = cyAC + hC / 2;
      gac.appendChild(el('rect', {
        x: xL.toFixed(1), y: yT.toFixed(1), width: wC.toFixed(1), height: hC.toFixed(1),
        fill: mixRGBA(SLATE, PINK, deformAmt * 0.7, 0.08),
        stroke: '#1f2937', 'stroke-width': '1.1'
      }));
      /* Mid-plane Pt line */
      gac.appendChild(el('line', {
        x1: xL.toFixed(1), y1: String(cyAC), x2: xR.toFixed(1), y2: String(cyAC),
        stroke: '#64748b', 'stroke-width': '0.65', 'stroke-dasharray': '2,2'
      }));

      /* Corner Fe + Center Pt dots */
      var acCorners = [[xL, yT], [xR, yT], [xL, yB], [xR, yB]];
      for (var ci = 0; ci < 4; ci++) {
        gac.appendChild(el('circle', {
          cx: acCorners[ci][0].toFixed(1), cy: acCorners[ci][1].toFixed(1),
          r: '3.6', fill: '#FF0860', stroke: '#ffffff', 'stroke-width': '0.7'
        }));
      }
      gac.appendChild(el('circle', {
        cx: String(cxAC), cy: String(cyAC), r: '5.5', fill: '#334155',
        stroke: '#ffffff', 'stroke-width': '0.8'
      }));

      /* Live dimension callouts: a (bottom) and c (right) */
      var dimY = Math.max(yB, cyAC + h0 / 2) + 12;
      gac.appendChild(el('line', { x1: xL.toFixed(1), y1: dimY.toFixed(1), x2: xR.toFixed(1), y2: dimY.toFixed(1), stroke: '#475569', 'stroke-width': '0.8' }));
      gac.appendChild(el('line', { x1: xL.toFixed(1), y1: (dimY - 2.5).toFixed(1), x2: xL.toFixed(1), y2: (dimY + 2.5).toFixed(1), stroke: '#475569', 'stroke-width': '0.8' }));
      gac.appendChild(el('line', { x1: xR.toFixed(1), y1: (dimY - 2.5).toFixed(1), x2: xR.toFixed(1), y2: (dimY + 2.5).toFixed(1), stroke: '#475569', 'stroke-width': '0.8' }));
      var aTxt = el('text', { x: String(cxAC), y: (dimY + 11).toFixed(1), 'text-anchor': 'middle', 'font-family': 'monospace,monospace', 'font-size': '7.2', fill: '#1f2937' });
      aTxt.textContent = 'a = ' + a.toFixed(3) + ' Å';
      gac.appendChild(aTxt);

      var dimX = Math.max(xR, cxAC + w0 / 2) + 11;
      gac.appendChild(el('line', { x1: dimX.toFixed(1), y1: yT.toFixed(1), x2: dimX.toFixed(1), y2: yB.toFixed(1), stroke: '#FF0860', 'stroke-width': '0.85' }));
      gac.appendChild(el('line', { x1: (dimX - 2.5).toFixed(1), y1: yT.toFixed(1), x2: (dimX + 2.5).toFixed(1), y2: yT.toFixed(1), stroke: '#FF0860', 'stroke-width': '0.85' }));
      gac.appendChild(el('line', { x1: (dimX - 2.5).toFixed(1), y1: yB.toFixed(1), x2: (dimX + 2.5).toFixed(1), y2: yB.toFixed(1), stroke: '#FF0860', 'stroke-width': '0.85' }));
      var cTxt = el('text', { x: (dimX + 5).toFixed(1), y: (cyAC + 2.5).toFixed(1), 'font-family': 'monospace,monospace', 'font-size': '7.2', fill: '#FF0860', 'font-weight': '600' });
      cTxt.textContent = 'c = ' + c.toFixed(2);
      gac.appendChild(cTxt);

      /* Top reference cue */
      var topTag = el('text', { x: '207', y: '35', 'font-family': 'monospace,monospace', 'font-size': '6.7', fill: '#64748b' });
      topTag.textContent = 'dashed s = 1';
      gac.appendChild(topTag);

      /* ---- Panel 3: Exact Rational Metric + Volume-Lock Gauges ---- */
      clear(dynMt);
      var showStop = STOPS[exactIdx >= 0 ? exactIdx : nearestIdx];
      var exactOp = exactIdx >= 0 ? 1.0 : 0.45;

      /* Exact rational g11 and g33 */
      var lblG1 = el('text', { x: '410', y: '60', 'font-family': 'monospace,monospace', 'font-size': '7.1', fill: '#64748b' });
      lblG1.textContent = 'g₁₁ = g₂₂';
      var valG1 = el('text', { x: '598', y: '60', 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '7.3', fill: '#1f2937', 'font-weight': '600', opacity: exactOp.toFixed(2) });
      valG1.textContent = exactIdx >= 0 ? showStop.g11 : (a * a).toFixed(4) + ' Å²';

      var lblG3 = el('text', { x: '410', y: '75', 'font-family': 'monospace,monospace', 'font-size': '7.1', fill: '#64748b' });
      lblG3.textContent = 'g₃₃';
      var valG3 = el('text', { x: '598', y: '75', 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '7.3', fill: '#FF0860', 'font-weight': '600', opacity: exactOp.toFixed(2) });
      valG3.textContent = exactIdx >= 0 ? showStop.g33 : (c * c).toFixed(4) + ' Å²';
      dynMt.appendChild(lblG1); dynMt.appendChild(valG1);
      dynMt.appendChild(lblG3); dynMt.appendChild(valG3);

      dynMt.appendChild(el('line', { x1: '408', y1: '84', x2: '600', y2: '84', stroke: '#000', 'stroke-opacity': '0.12', 'stroke-width': '0.6' }));

      /* Gauge 1: c/a ratio (moves across 1.00 .. 2.00) */
      var caLbl = el('text', { x: '410', y: '98', 'font-family': 'monospace,monospace', 'font-size': '7.2', fill: '#475569' });
      caLbl.textContent = 'c / a';
      var caVal = el('text', { x: '598', y: '98', 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '7.4', fill: '#1f2937', 'font-weight': '600' });
      caVal.textContent = ca.toFixed(3);
      dynMt.appendChild(caLbl); dynMt.appendChild(caVal);

      var trX = 410, trW = 188;
      var refPos = trX + clamp01((C0 / A0 - 1.0) / 1.0) * trW;
      var curPos = trX + clamp01((ca - 1.0) / 1.0) * trW;
      dynMt.appendChild(el('rect', { x: String(trX), y: '104', width: String(trW), height: '5', rx: '2.5', fill: '#cbd5e1', 'fill-opacity': '0.6' }));
      dynMt.appendChild(el('rect', {
        x: Math.min(refPos, curPos).toFixed(1), y: '104',
        width: Math.max(2, Math.abs(curPos - refPos)).toFixed(1), height: '5', rx: '2',
        fill: '#FF0860', 'fill-opacity': '0.55'
      }));
      dynMt.appendChild(el('line', { x1: refPos.toFixed(1), y1: '101.5', x2: refPos.toFixed(1), y2: '111.5', stroke: '#64748b', 'stroke-width': '0.9' }));
      dynMt.appendChild(el('circle', { cx: curPos.toFixed(1), cy: '106.5', r: '3.4', fill: '#1f2937' }));

      /* Gauge 2: V / V0 = 1 exact (pinned rock-solid!) */
      var vLbl = el('text', { x: '410', y: '129', 'font-family': 'monospace,monospace', 'font-size': '7.2', fill: '#475569' });
      vLbl.textContent = 'V / V₀';
      var vVal = el('text', { x: '598', y: '129', 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '7.4', fill: '#FF0860', 'font-weight': '600' });
      vVal.textContent = '1 exact (28.25 Å³)';
      dynMt.appendChild(vLbl); dynMt.appendChild(vVal);

      var vPin = trX + trW * 0.5;
      dynMt.appendChild(el('rect', { x: String(trX), y: '135', width: String(trW), height: '5', rx: '2.5', fill: '#cbd5e1', 'fill-opacity': '0.6' }));
      dynMt.appendChild(el('line', { x1: vPin.toFixed(1), y1: '131.5', x2: vPin.toFixed(1), y2: '143.5', stroke: '#FF0860', 'stroke-width': '1.6', 'stroke-linecap': 'round' }));
      dynMt.appendChild(el('circle', { cx: vPin.toFixed(1), cy: '137.5', r: '3.6', fill: '#FF0860' }));

      /* Provenance footer */
      dynMt.appendChild(el('line', { x1: '408', y1: '154', x2: '600', y2: '154', stroke: '#000', 'stroke-opacity': '0.12', 'stroke-width': '0.6' }));
      var invL = el('text', { x: '410', y: '168', 'font-family': 'monospace,monospace', 'font-size': '7.3', fill: '#FF0860', 'font-weight': '600' });
      invL.textContent = 'RᵀGR = G ✓';
      var invR = el('text', { x: '598', y: '168', 'text-anchor': 'end', 'font-family': 'monospace,monospace', 'font-size': '7.1', fill: '#1f2937' });
      invR.textContent = 'P4/mmm preserved';
      var expNote = el('text', { x: '410', y: '182', 'font-family': 'monospace,monospace', 'font-size': '6.7', fill: '#64748b' });
      expNote.textContent = lockedIdx !== null ? 'locked stop · click replay to sweep' : 'source-bound REMAG binary64 export';
      dynMt.appendChild(invL); dynMt.appendChild(invR); dynMt.appendChild(expNote);
    }

    ctrl = bindOrbitAndLoop({
      svg: svg, hit: hit, hint: hint,
      defaultYaw: 34 * Math.PI / 180,
      defaultPitch: 22 * Math.PI / 180,
      cycleDuration: CYCLE,
      holdTime: HOLD_T,
      onReplay: function () { lockedIdx = null; },
      render: renderFePt
    });
  })();
})();
