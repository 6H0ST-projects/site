---
title: "GPAC: An Exact, Executable Language for Crystal Structures"
projectTitle: "GPAC"
ogImage: "og-image-gpac.png"
description: "An open-source exact rational language and authoring toolkit for periodic crystal structures, combining composable motifs, shared-site assemblies, deterministic execution, and bounded canonical recognition across all 530 Hall settings."
bgColor: "#E7EAEE"
textColor: "#000"
anime: true
sidebarText: "If I could give one piece of advice to new researchers, it would be to never stop looking for new avenues of research. On top of what you have been given, ask yourself, what might be necessary ten years from now? What will society need? Find your own research theme, and every day, little by little, you have to keep working on it."
---

Project 14 · August 2026 · Updated December 2026

GPAC is an open-source language and local authoring toolkit for periodic crystal structures, now released in the [GPAC repository](https://github.com/willgbryan/GPAC) under the MIT License. A GPAC program encodes a crystal as a compact ASCII word over exact rationals, combining a pinned space-group setting, a rational primitive metric, and atomic species placed on Wyckoff symmetry orbits. Executing a program deterministically expands it into exact rational metric components and fractional coordinates, failing closed if a metric violates the declared symmetry or if two sites collide.

Since our initial write-up in August, we have packaged the language core into a standalone headless toolkit. Alongside static execution and bounded canonical recognition, GPAC now includes composable geometric recipes, relational assemblies that join motifs across named shared sites, symmetry-preserving parametric editing, exact periodic geometry assertions, and a source-bound bridge to downstream DFT codes.

### Authoring periodic structures {#structure-authoring}

Consider three cubes hinged along a shared edge. A flat coordinate list can record all of their corners, yet the moment you shift or swing one cube, you have to rediscover which coordinates belong to the hinge and recompute every dependent vertex by hand. GPAC separates structural intent from flattened coordinates. You write a geometric recipe or relational assembly over \(\mathbb{Q}\), and the toolkit resolves shared sites, checks for unintended overlaps, and compiles the result into an executable `.xcl` program.

Take the screw-column array below. Reading its recipe from the inside out, a six-vertex octahedron (`cage`) serves as the seed motif, a `screw` operation winds it through four steps with a 90° integer rotation around a displaced axis and a quarter-cell rise along \(c\), and an outer `repeat` tiles that column onto a 2 × 2 grid across the \(a\)–\(b\) plane. The whole construction lands in a 16 × 16 × 12 orthogonal cell (`gram` entries `256`, `256`, `144`), generating **16 cages and 96 distinct sites**.

<figure>
  <svg role="img" aria-label="Animated oblique, top, and side views of sixteen octahedra built from a four-step screw column repeated in a two-by-two grid." id="gpac-anim-screw" viewBox="0 0 600 218" xmlns="http://www.w3.org/2000/svg" style="font-family:inherit;user-select:none;">
    <defs>
      <clipPath id="screw-clip-3d"><rect x="0" y="22" width="194" height="168"/></clipPath>
      <clipPath id="screw-clip-ab"><rect x="203" y="22" width="194" height="168"/></clipPath>
      <clipPath id="screw-clip-ac"><rect x="406" y="22" width="194" height="168"/></clipPath>
    </defs>
    <text x="0" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Oblique</text>
    <text x="192" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">3D</text>
    <line x1="0" y1="20" x2="192" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="204" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Down c</text>
    <text x="396" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">a–b plane</text>
    <line x1="204" y1="20" x2="396" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="408" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Along b</text>
    <text x="600" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">a–c plane</text>
    <line x1="408" y1="20" x2="600" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <g id="screw-3d" clip-path="url(#screw-clip-3d)"></g>
    <g id="screw-ab" clip-path="url(#screw-clip-ab)"></g>
    <g id="screw-ac" clip-path="url(#screw-clip-ac)"></g>
    <rect id="screw-3d-hit" x="0" y="22" width="194" height="168" fill="transparent" style="cursor:grab;touch-action:none;"/>
    <line x1="0" y1="193" x2="600" y2="193" stroke="#000" stroke-opacity="0.1" stroke-width="0.6"/>
    <text x="0" y="208" font-family="monospace,monospace" font-size="7.6"><tspan id="screw-phase" fill="#FF0860" font-weight="600">repeat [2, 2, 1]</tspan><tspan fill="#999">&#160;·&#160;</tspan><tspan id="screw-detail" fill="#555">16 cages · 96 distinct sites</tspan></text>
    <text id="screw-hint" class="ga-hint" x="600" y="208" text-anchor="end" font-family="monospace,monospace" font-size="7.2" fill="#888" style="cursor:pointer;">drag 3D · replay</text>
  </svg>
  <noscript><img src="/gpac-examples/screw-array.png" alt="Oblique, top and side views of sixteen octahedra. From above, four columns fill a two-by-two grid. From the side, the four cages in the pink column sit at four different heights." width="1800" height="580" /></noscript>
  <figcaption>Oblique, top, and side views of the screw-column array. The dotted pink path traces the centers of one four-cage column; looking down \(c\) reveals the 2 × 2 footprint, and looking along \(b\) shows the quarter-cell rise between successive steps.</figcaption>
</figure>

Because the hierarchy stays explicit in the [complete screw-array recipe](/gpac-examples/screw-array.json), structural edits stay local. Changing `counts` from `[2, 2, 1]` to `[1, 1, 1]` isolates the 24 sites in the highlighted pink column without altering any height or orientation, and swapping the atomic number `z` redecorates the lattice while preserving every position.

```json
{
  "kind": "repeat", "counts": [2, 2, 1],
  "vectors": [["1/2", 0, 0], [0, "1/2", 0], [0, 0, 1]],
  "motif": {
    "kind": "screw", "steps": 4,
    "rotation": [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    "translation": ["1/2", 0, "1/4"],
    "motif": {
      "kind": "cage", "geometry": "octahedron",
      "center": ["3/8", "1/4", "1/8"], "radii": ["3/32", "1/16", "1/10"]
    }
  }
}
```

Joining separate substructures calls for GPAC's relational assembly format (`GPAC-ASSEMBLY/1`). In the [hinged-cube assembly](/gpac-examples/hinge.json), three identical eight-vertex cubes meet along a single vertical edge. The assembly labels two adjacent corners on the fixed cube as `bottom` and `top`, swings the `left` and `right` cubes in opposite directions with an exact Pythagorean rotation matrix (entries \(-3/5\) and \(4/5\)), and attaches both of their corresponding anchors back to `fixed/bottom` and `fixed/top`.

```json
{
  "component": "left",
  "rotation": [["-3/5", "-4/5", 0], ["4/5", "-3/5", 0], [0, 0, 1]],
  "attach": [
    {"anchor": "bottom", "to": "fixed/bottom", "image": [0, 0, 0]},
    {"anchor": "top", "to": "fixed/top", "image": [0, 0, 0]}
  ]
}
```

That matrix is a proper rational isometry (\(\det R = 1\) and \(R^\top G R = G\)) that turns each cube by \(\arccos(-3/5) \approx 126.9^\circ\) without a single floating-point trigonometric call. During assembly, the first anchor fixes the translation and every subsequent anchor must coincide identically. GPAC unifies the declared hinge endpoints across all three cubes, resolving 24 corner occurrences into **20 distinct sites**, while rejecting any undeclared atom collision as an error.

<figure>
  <svg role="img" aria-label="Animated oblique, top, and side views of three cubic frames swinging around a shared vertical pink hinge edge." id="gpac-anim-hinge" viewBox="0 0 600 218" xmlns="http://www.w3.org/2000/svg" style="font-family:inherit;user-select:none;">
    <defs>
      <clipPath id="hinge-clip-3d"><rect x="0" y="22" width="194" height="168"/></clipPath>
      <clipPath id="hinge-clip-ab"><rect x="203" y="22" width="194" height="168"/></clipPath>
      <clipPath id="hinge-clip-ac"><rect x="406" y="22" width="194" height="168"/></clipPath>
    </defs>
    <text x="0" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Oblique</text>
    <text x="192" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">3D</text>
    <line x1="0" y1="20" x2="192" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="204" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Down c</text>
    <text x="396" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">a–b plane</text>
    <line x1="204" y1="20" x2="396" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="408" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Along b</text>
    <text x="600" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">a–c plane</text>
    <line x1="408" y1="20" x2="600" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <g id="hinge-3d" clip-path="url(#hinge-clip-3d)"></g>
    <g id="hinge-ab" clip-path="url(#hinge-clip-ab)"></g>
    <g id="hinge-ac" clip-path="url(#hinge-clip-ac)"></g>
    <rect id="hinge-3d-hit" x="0" y="22" width="194" height="168" fill="transparent" style="cursor:grab;touch-action:none;"/>
    <line x1="0" y1="193" x2="600" y2="193" stroke="#000" stroke-opacity="0.1" stroke-width="0.6"/>
    <text x="0" y="208" font-family="monospace,monospace" font-size="7.6"><tspan id="hinge-phase" fill="#FF0860" font-weight="600">shared hinge</tspan><tspan fill="#999">&#160;·&#160;</tspan><tspan id="hinge-detail" fill="#555">3 cubes · 24 corners → 20 distinct sites</tspan></text>
    <text id="hinge-hint" class="ga-hint" x="600" y="208" text-anchor="end" font-family="monospace,monospace" font-size="7.2" fill="#888" style="cursor:pointer;">drag 3D · replay</text>
  </svg>
  <noscript><img src="/gpac-examples/shared-hinge.png" alt="Three cubic frames meet along a pink edge. In the top view the edge appears as one point. The side view separates its two endpoints, labelled top and bottom." width="1800" height="580" loading="lazy" /></noscript>
  <figcaption>Three cubic cages joined along a single shared edge. Viewed down \(c\), the hinge projects to a single pivot; viewed along \(b\), its two anchored endpoints (<code>top</code> and <code>bottom</code>) separate cleanly.</figcaption>
</figure>

The headless toolchain also handles parametric editing and constraint checking. Any existing `.xcl` program can be inspected for its exact symmetry-preserving degrees of freedom (the rational nullspace of \(R^\top G R = G\) for the metric, along with any free Wyckoff parameters) and edited through hash-guarded replacements (`parameters`, `apply`, `diff`) without invoking canonical search. Assemblies can also declare explicit periodic edges and check exact geometric or topological predicates (`check-assembly`), covering quotient connectivity, full \(\mathbb{Z}^3\) periodic lifting via the column Hermite normal form of cycle translations, squared-distance bounds that avoid square roots, and closed halfspace containment. For bounded design exploration, `complete-design` deterministically filters finite grids of declared rational choices against those assertions.

<figure>
  <svg role="img" aria-label="Animated oblique, halfspace slice, and verdict ledger showing deterministic constraint completion over four rational guest heights inside hinged iron cubes." id="gpac-anim-complete" viewBox="0 0 600 218" xmlns="http://www.w3.org/2000/svg" style="font-family:inherit;user-select:none;">
    <defs>
      <clipPath id="comp-clip-3d"><rect x="0" y="22" width="194" height="168"/></clipPath>
      <clipPath id="comp-clip-sl"><rect x="203" y="22" width="194" height="168"/></clipPath>
      <clipPath id="comp-clip-tb"><rect x="406" y="22" width="194" height="168"/></clipPath>
    </defs>
    <text x="0" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Oblique</text>
    <text x="192" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">3D</text>
    <line x1="0" y1="20" x2="192" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="204" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Halfspace z</text>
    <text x="396" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">a–c slice</text>
    <line x1="204" y1="20" x2="396" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="408" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Completion</text>
    <text x="600" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">4 choices</text>
    <line x1="408" y1="20" x2="600" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <g id="comp-3d" clip-path="url(#comp-clip-3d)"></g>
    <g id="comp-sl" clip-path="url(#comp-clip-sl)"></g>
    <g id="comp-tb" clip-path="url(#comp-clip-tb)"></g>
    <rect id="comp-3d-hit" x="0" y="22" width="194" height="168" fill="transparent" style="cursor:grab;touch-action:none;"/>
    <line x1="0" y1="193" x2="600" y2="193" stroke="#000" stroke-opacity="0.1" stroke-width="0.6"/>
    <text x="0" y="208" font-family="monospace,monospace" font-size="7.6"><tspan id="comp-phase" fill="#FF0860" font-weight="600">complete-design</tspan><tspan fill="#999">&#160;·&#160;</tspan><tspan id="comp-detail" fill="#555">4 visited · 1 accepted · 1 duplicate</tspan></text>
    <text id="comp-hint" class="ga-hint" x="600" y="208" text-anchor="end" font-family="monospace,monospace" font-size="7.2" fill="#888" style="cursor:pointer;">drag 3D · replay</text>
  </svg>
  <noscript><img src="/gpac-examples/cage-completion.gif" alt="Deterministic constraint completion on two hinged Fe cubes and a guest B site." width="1264" height="492" loading="lazy" /></noscript>
  <figcaption>Deterministic constraint completion on two hinged Fe cubes and a guest B site (from <code>cage-completion.json</code>). Six exact closed halfspaces bound the interior of the left cube (\(3/16 \le x,y,z \le 5/16\)). Candidate heights \(1/8\) and \(3/8\) fail with exact margin \(-1/16\), \(1/4\) is accepted, and \(5/4\) wraps modulo 1 onto \(1/4\) and is logged as a duplicate.</figcaption>
</figure>

From a toolkit checkout, building and executing both examples takes three commands, and the bundled localhost 3Dmol.js viewer can render and rotate either `.xcl` word interactively in **Program Text** mode.

```sh
uv run --frozen gpac construct docs/examples/project-14/screw-array.json -o array.xcl
uv run --frozen gpac assemble docs/examples/project-14/hinge.json -o hinge.xcl
uv run --frozen gpac execute array.xcl
```

### Why CIFs are a poor identity format {#llms-struggle-with-cifs}

The same crystal can be written as countless different CIF files depending on the choice of origin, lattice basis, coordinate frame, site ordering, and floating-point precision, so comparing files directly tells you almost nothing about structural equivalence. That ambiguity becomes a practical problem in generative materials pipelines, particularly when scoring novelty under metrics like SUN (stable, unique, and novel) or deduplicating large sets of candidate structures.

Floating-point symmetry finders such as `spglib` accommodate coordinate noise through a user-chosen distance tolerance (`symprec`), which makes the detected space group depend on that threshold. Tighten the tolerance and small numerical perturbations break a crystal's symmetry down to \(P1\); loosen it and genuinely distinct structures merge. Neither setting produces an unambiguous structural identity.

GPAC draws a hard boundary between approximate measurement and exact geometry by starting *after* an exact rational model has been chosen. Every public surface (Python, the CLI, the JSON worker, and the localhost viewer) admits inputs through one fail-closed parser (`gpac.exact`). It accepts non-boolean integers, Python `Fraction` values, rational strings such as `"1/2"` or `"-159/5"`, and `[numerator, denominator]` integer pairs, while rejecting JSON floats (`0.5`), decimal or exponent strings, and booleans with a structured error code and JSON Pointer path before any engine code runs. Converting a relaxed DFT cell or experimental measurement into an exact rational input is therefore an explicit upstream step, never a silent rounding pass, and exact inputs with large denominators can still reach finite search bounds during canonical recognition.

### Reading a GPAC program {#gpac-programs}

Every GPAC program begins with the wire header `XCL-E/3-DRAFT/17`, followed by pinned SHA-256 digests for the 530-Hall Wyckoff table and the semantic core so the expansion of a word never drifts if reference tables change later. In the animated diagrams below, `HALL` selects the space-group setting, `GRAM` stores the six independent rational entries \((g_{11}, g_{22}, g_{33}, g_{12}, g_{13}, g_{23})\) of the primitive metric tensor, and each `ORB` record assigns an atomic number to a zero-based Wyckoff orbit slot along with any free parameters.

<svg role="img" aria-label="Rock salt program records and conventional cubic cell in the program origin setting" id="gpac-anim-nacl" viewBox="0 3 600 209" xmlns="http://www.w3.org/2000/svg" style="font-family:inherit;user-select:none;">
  <text class="ga-title" x="10" y="18" font-size="8" fill="#999" font-style="italic">NaCl rock salt — Fm-3m</text>
  <g class="ga-line" id="nacl-line-hall" opacity="1">
    <rect x="8" y="26" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="38" font-family="monospace,monospace" font-size="9" fill="#555">HALL 523</text>
    <text x="148" y="38" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> Fm-3m</text>
  </g>
  <g class="ga-line" id="nacl-line-gram" opacity="1">
    <rect x="8" y="44" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="56" font-family="monospace,monospace" font-size="9" fill="#555">GRAM 159/10 …</text>
    <text x="148" y="56" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> cubic</text>
  </g>
  <g class="ga-line" id="nacl-line-orb1" opacity="1">
    <rect x="8" y="62" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="74" font-family="monospace,monospace" font-size="9" fill="#555">ORB 11 10</text>
    <text x="148" y="74" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> Na 4b</text>
  </g>
  <g class="ga-line" id="nacl-line-orb2" opacity="1">
    <rect x="8" y="80" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="92" font-family="monospace,monospace" font-size="9" fill="#555">ORB 17 11</text>
    <text x="148" y="92" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> Cl 4a</text>
  </g>
  <g class="ga-line" id="nacl-line-end" opacity="1">
    <rect x="8" y="98" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="110" font-family="monospace,monospace" font-size="9" fill="#555">END</text>
    <text x="148" y="110" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> </text>
  </g>
  <g id="nacl-sha" opacity="1">
    <text x="14" y="138" font-family="monospace,monospace" font-size="8" fill="#FF0860" font-weight="600">sha256 = 5c6994ce…</text>
  </g>
  <g transform="translate(378,118)">
    <g id="nacl-cell" opacity="1">
      <line x1="-35.0" y1="35.0" x2="65.0" y2="35.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="65.0" y1="35.0" x2="65.0" y2="-65.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-35.0" y1="-65.0" x2="65.0" y2="-65.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-35.0" y1="35.0" x2="-35.0" y2="-65.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-35.0" y1="35.0" x2="0.0" y2="0.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="65.0" y1="35.0" x2="100.0" y2="0.0" stroke="#888" stroke-width="0.6"/>
      <line x1="65.0" y1="-65.0" x2="100.0" y2="-100.0" stroke="#888" stroke-width="0.6"/>
      <line x1="-35.0" y1="-65.0" x2="0.0" y2="-100.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="0.0" y1="0.0" x2="100.0" y2="0.0" stroke="#888" stroke-width="0.8"/>
      <line x1="100.0" y1="0.0" x2="100.0" y2="-100.0" stroke="#888" stroke-width="0.8"/>
      <line x1="100.0" y1="-100.0" x2="0.0" y2="-100.0" stroke="#888" stroke-width="0.8"/>
      <line x1="0.0" y1="-100.0" x2="0.0" y2="0.0" stroke="#888" stroke-width="0.8"/>
    </g>
    <g id="nacl-atoms1">
      <circle class="ga-na" cx="-35.0" cy="-15.0" r="7" fill="#bbb" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-na" cx="15.0" cy="35.0" r="7" fill="#bbb" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-na" cx="15.0" cy="-65.0" r="7" fill="#bbb" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-na" cx="65.0" cy="-15.0" r="7" fill="#bbb" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-na" cx="-17.5" cy="17.5" r="7" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-na" cx="-17.5" cy="-82.5" r="7" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-na" cx="32.5" cy="-32.5" r="7" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-na" cx="82.5" cy="17.5" r="7" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-na" cx="82.5" cy="-82.5" r="7" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-na" cx="0.0" cy="-50.0" r="7" fill="#bbb" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-na" cx="50.0" cy="0.0" r="7" fill="#bbb" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-na" cx="50.0" cy="-100.0" r="7" fill="#bbb" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-na" cx="100.0" cy="-50.0" r="7" fill="#bbb" opacity="1.0" data-depth="1.0"/>
    </g>
    <g id="nacl-atoms2">
      <circle class="ga-cl" cx="-35.0" cy="35.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-cl" cx="-35.0" cy="-65.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-cl" cx="15.0" cy="-15.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-cl" cx="65.0" cy="35.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-cl" cx="65.0" cy="-65.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-cl" cx="-17.5" cy="-32.5" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-cl" cx="32.5" cy="17.5" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-cl" cx="32.5" cy="-82.5" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-cl" cx="82.5" cy="-32.5" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-cl" cx="0.0" cy="0.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-cl" cx="0.0" cy="-100.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-cl" cx="50.0" cy="-50.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-cl" cx="100.0" cy="0.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-cl" cx="100.0" cy="-100.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="1.0" data-depth="1.0"/>
    </g>
    <g id="nacl-legend" opacity="1">
      <circle cx="-30" cy="50" r="5" fill="#bbb"/>
      <text x="-22" y="53" font-size="6.5" fill="#888">Na</text>
      <circle cx="5" cy="50" r="5" fill="#FF0860" fill-opacity="0.6"/>
      <text x="13" y="53" font-size="6.5" fill="#888">Cl</text>
    </g>
  </g>
</svg>

For rock salt (NaCl), `HALL 523` selects Fm-3m and the primitive metric carries equal diagonals (`159/10`) and half-diagonal off-terms (`159/20`), the signature of a primitive rhombohedral FCC cell. Under the program's origin convention, `ORB 11 10` places Na on 4b and `ORB 17 11` places Cl on 4a. Executing the word yields one sodium and one chlorine site in the primitive cell; the diagram expands them into the conventional cubic cell together with periodic boundary images.

<svg role="img" aria-label="Rutile program and the four oxygen sites generated by its free parameter" id="gpac-anim-tio2" viewBox="0 3 600 203" xmlns="http://www.w3.org/2000/svg" style="font-family:inherit;user-select:none;">
  <text class="ga-title" x="10" y="18" font-size="8" fill="#999" font-style="italic">Rutile TiO₂ — P4₂/mnm · free parameter</text>
  <g class="ga-line" id="tio2-line-hall" opacity="1">
    <rect x="8" y="26" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="38" font-family="monospace,monospace" font-size="9" fill="#555">HALL 419</text>
    <text x="148" y="38" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> P4₂/mnm</text>
  </g>
  <g class="ga-line" id="tio2-line-gram" opacity="1">
    <rect x="8" y="44" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="56" font-family="monospace,monospace" font-size="9" fill="#555">GRAM 2638/125 …</text>
    <text x="148" y="56" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> tet</text>
  </g>
  <g class="ga-line" id="tio2-line-orb1" opacity="1">
    <rect x="8" y="62" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="74" font-family="monospace,monospace" font-size="9" fill="#555">ORB 8 4 1/5</text>
    <text x="148" y="74" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> O 4g</text>
  </g>
  <g class="ga-line" id="tio2-line-orb2" opacity="1">
    <rect x="8" y="80" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="92" font-family="monospace,monospace" font-size="9" fill="#555">ORB 22 9</text>
    <text x="148" y="92" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> Ti 2b</text>
  </g>
  <g class="ga-line" id="tio2-line-end" opacity="1">
    <rect x="8" y="98" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="110" font-family="monospace,monospace" font-size="9" fill="#555">END</text>
    <text x="148" y="110" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> </text>
  </g>
  <g id="tio2-sha" opacity="1">
    <text x="14" y="138" font-family="monospace,monospace" font-size="8" fill="#FF0860" font-weight="600">sha256 = 1210f865…</text>
  </g>
  <g transform="translate(371,124)">
    <g id="tio2-cell" opacity="1">
      <line x1="-22.5" y1="22.5" x2="77.5" y2="22.5" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="77.5" y1="22.5" x2="77.5" y2="-77.5" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-22.5" y1="-77.5" x2="77.5" y2="-77.5" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-22.5" y1="22.5" x2="-22.5" y2="-77.5" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-22.5" y1="22.5" x2="0.0" y2="0.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="77.5" y1="22.5" x2="100.0" y2="0.0" stroke="#888" stroke-width="0.6"/>
      <line x1="77.5" y1="-77.5" x2="100.0" y2="-100.0" stroke="#888" stroke-width="0.6"/>
      <line x1="-22.5" y1="-77.5" x2="0.0" y2="-100.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="0.0" y1="0.0" x2="100.0" y2="0.0" stroke="#888" stroke-width="0.8"/>
      <line x1="100.0" y1="0.0" x2="100.0" y2="-100.0" stroke="#888" stroke-width="0.8"/>
      <line x1="100.0" y1="-100.0" x2="0.0" y2="-100.0" stroke="#888" stroke-width="0.8"/>
      <line x1="0.0" y1="-100.0" x2="0.0" y2="0.0" stroke="#888" stroke-width="0.8"/>
    </g>
    <g id="tio2-atoms1">
      <circle class="ga-o" cx="18.7" cy="-18.7" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.75" data-depth="0.75" data-start-cx="13.7" data-start-cy="-13.7" data-cx="18.7" data-cy="-18.7"/>
      <circle class="ga-o" cx="58.7" cy="-58.7" r="7" fill="#FF0860" fill-opacity="0.65" opacity="0.75" data-depth="0.75" data-start-cx="63.7" data-start-cy="-63.7" data-cx="58.7" data-cy="-58.7"/>
      <circle class="ga-o" cx="20.0" cy="-80.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="1.0" data-depth="1.0" data-start-cx="25.0" data-start-cy="-75.0" data-cx="20.0" data-cy="-80.0"/>
      <circle class="ga-o" cx="80.0" cy="-20.0" r="7" fill="#FF0860" fill-opacity="0.65" opacity="1.0" data-depth="1.0" data-start-cx="75.0" data-start-cy="-25.0" data-cx="80.0" data-cy="-20.0"/>
    </g>
    <g id="tio2-atoms2">
      <circle class="ga-ti" cx="-11.3" cy="11.3" r="7" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-ti" cx="50.0" cy="-50.0" r="7" fill="#bbb" opacity="1.0" data-depth="1.0"/>
    </g>
    <g id="tio2-param" opacity="1">
      <text x="50" y="48" font-family="monospace,monospace" font-size="7" fill="#FF0860" font-weight="600">u = 1/5</text>
    </g>
    <g id="tio2-legend" opacity="1">
      <circle cx="-30" cy="50" r="5" fill="#bbb"/>
      <text x="-22" y="53" font-size="6.5" fill="#888">Ti</text>
      <circle cx="5" cy="50" r="5" fill="#FF0860" fill-opacity="0.6"/>
      <text x="13" y="53" font-size="6.5" fill="#888">O</text>
    </g>
  </g>
</svg>

Rutile TiO₂ (`HALL 419`, P4₂/mnm) illustrates a free Wyckoff parameter. Titanium occupies the fixed 2b orbit (`ORB 22 9`), while oxygen sits on 4g (`ORB 8 4 1/5`), where the trailing rational sets the free coordinate \(u = 1/5\). In this origin setting, one of the four generated oxygens lies at \((1/5, 4/5, 0)\); editing that single fraction shifts all four oxygen sites in lockstep while keeping the tetragonal symmetry exact.

<svg role="img" aria-label="Heusler program and the three sublattices in the conventional cubic cell" id="gpac-anim-heusler" viewBox="0 3 600 209" xmlns="http://www.w3.org/2000/svg" style="font-family:inherit;user-select:none;">
  <text class="ga-title" x="10" y="18" font-size="8" fill="#999" font-style="italic">Heusler Cu₂MnAl — Fm-3m · three sublattices</text>
  <g class="ga-line" id="heus-line-hall" opacity="1">
    <rect x="8" y="26" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="38" font-family="monospace,monospace" font-size="9" fill="#555">HALL 523</text>
    <text x="148" y="38" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> Fm-3m</text>
  </g>
  <g class="ga-line" id="heus-line-gram" opacity="1">
    <rect x="8" y="44" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="56" font-family="monospace,monospace" font-size="9" fill="#555">GRAM 177/10 …</text>
    <text x="148" y="56" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> cubic</text>
  </g>
  <g class="ga-line" id="heus-line-orb1" opacity="1">
    <rect x="8" y="62" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="74" font-family="monospace,monospace" font-size="9" fill="#555">ORB 13 10</text>
    <text x="148" y="74" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> Al 4b</text>
  </g>
  <g class="ga-line" id="heus-line-orb2" opacity="1">
    <rect x="8" y="80" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="92" font-family="monospace,monospace" font-size="9" fill="#555">ORB 25 11</text>
    <text x="148" y="92" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> Mn 4a</text>
  </g>
  <g class="ga-line" id="heus-line-orb3" opacity="1">
    <rect x="8" y="98" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="110" font-family="monospace,monospace" font-size="9" fill="#555">ORB 29 9</text>
    <text x="148" y="110" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> Cu 8c</text>
  </g>
  <g class="ga-line" id="heus-line-end" opacity="1">
    <rect x="8" y="116" width="195" height="16" rx="2" fill="#000" fill-opacity="0"/>
    <text x="14" y="128" font-family="monospace,monospace" font-size="9" fill="#555">END</text>
    <text x="148" y="128" font-family="monospace,monospace" font-size="7.5" fill="#aaa"> </text>
  </g>
  <g id="heus-sha" opacity="1">
    <text x="14" y="156" font-family="monospace,monospace" font-size="8" fill="#FF0860" font-weight="600">sha256 = 2aa7b4ab…</text>
  </g>
  <g transform="translate(378,118)">
    <g id="heus-cell" opacity="1">
      <line x1="-35.0" y1="35.0" x2="65.0" y2="35.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="65.0" y1="35.0" x2="65.0" y2="-65.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-35.0" y1="-65.0" x2="65.0" y2="-65.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-35.0" y1="35.0" x2="-35.0" y2="-65.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="-35.0" y1="35.0" x2="0.0" y2="0.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="65.0" y1="35.0" x2="100.0" y2="0.0" stroke="#888" stroke-width="0.6"/>
      <line x1="65.0" y1="-65.0" x2="100.0" y2="-100.0" stroke="#888" stroke-width="0.6"/>
      <line x1="-35.0" y1="-65.0" x2="0.0" y2="-100.0" stroke="#888" stroke-width="0.6" stroke-dasharray="3,2"/>
      <line x1="0.0" y1="0.0" x2="100.0" y2="0.0" stroke="#888" stroke-width="0.8"/>
      <line x1="100.0" y1="0.0" x2="100.0" y2="-100.0" stroke="#888" stroke-width="0.8"/>
      <line x1="100.0" y1="-100.0" x2="0.0" y2="-100.0" stroke="#888" stroke-width="0.8"/>
      <line x1="0.0" y1="-100.0" x2="0.0" y2="0.0" stroke="#888" stroke-width="0.8"/>
    </g>
    <g id="heus-atoms1">
      <circle class="ga-al" cx="-35.0" cy="-15.0" r="5.5" fill="#bbb" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-al" cx="15.0" cy="35.0" r="5.5" fill="#bbb" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-al" cx="15.0" cy="-65.0" r="5.5" fill="#bbb" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-al" cx="65.0" cy="-15.0" r="5.5" fill="#bbb" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-al" cx="-17.5" cy="17.5" r="5.5" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-al" cx="-17.5" cy="-82.5" r="5.5" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-al" cx="32.5" cy="-32.5" r="5.5" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-al" cx="82.5" cy="17.5" r="5.5" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-al" cx="82.5" cy="-82.5" r="5.5" fill="#bbb" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-al" cx="0.0" cy="-50.0" r="5.5" fill="#bbb" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-al" cx="50.0" cy="0.0" r="5.5" fill="#bbb" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-al" cx="50.0" cy="-100.0" r="5.5" fill="#bbb" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-al" cx="100.0" cy="-50.0" r="5.5" fill="#bbb" opacity="1.0" data-depth="1.0"/>
    </g>
    <g id="heus-atoms2">
      <circle class="ga-mn" cx="-35.0" cy="35.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-mn" cx="-35.0" cy="-65.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-mn" cx="15.0" cy="-15.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-mn" cx="65.0" cy="35.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-mn" cx="65.0" cy="-65.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.5" data-depth="0.5"/>
      <circle class="ga-mn" cx="-17.5" cy="-32.5" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-mn" cx="32.5" cy="17.5" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-mn" cx="32.5" cy="-82.5" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-mn" cx="82.5" cy="-32.5" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="0.75" data-depth="0.75"/>
      <circle class="ga-mn" cx="0.0" cy="0.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-mn" cx="0.0" cy="-100.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-mn" cx="50.0" cy="-50.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-mn" cx="100.0" cy="0.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="1.0" data-depth="1.0"/>
      <circle class="ga-mn" cx="100.0" cy="-100.0" r="5.5" fill="#999" stroke="#666" stroke-width="0.8" opacity="1.0" data-depth="1.0"/>
    </g>
    <g id="heus-atoms3">
      <circle class="ga-cu" cx="-1.2" cy="1.2" r="5.5" fill="#FF0860" fill-opacity="0.65" opacity="0.62" data-depth="0.62"/>
      <circle class="ga-cu" cx="-1.2" cy="-48.8" r="5.5" fill="#FF0860" fill-opacity="0.65" opacity="0.62" data-depth="0.62"/>
      <circle class="ga-cu" cx="48.8" cy="1.2" r="5.5" fill="#FF0860" fill-opacity="0.65" opacity="0.62" data-depth="0.62"/>
      <circle class="ga-cu" cx="48.8" cy="-48.8" r="5.5" fill="#FF0860" fill-opacity="0.65" opacity="0.62" data-depth="0.62"/>
      <circle class="ga-cu" cx="16.2" cy="-16.2" r="5.5" fill="#FF0860" fill-opacity="0.65" opacity="0.88" data-depth="0.88"/>
      <circle class="ga-cu" cx="16.2" cy="-66.2" r="5.5" fill="#FF0860" fill-opacity="0.65" opacity="0.88" data-depth="0.88"/>
      <circle class="ga-cu" cx="66.2" cy="-16.2" r="5.5" fill="#FF0860" fill-opacity="0.65" opacity="0.88" data-depth="0.88"/>
      <circle class="ga-cu" cx="66.2" cy="-66.2" r="5.5" fill="#FF0860" fill-opacity="0.65" opacity="0.88" data-depth="0.88"/>
    </g>
    <g id="heus-legend" opacity="1">
      <circle cx="-30" cy="50" r="4.5" fill="#bbb"/>
      <text x="-22.5" y="53" font-size="6.5" fill="#888">Al</text>
      <circle cx="4.0" cy="50" r="4.5" fill="#999" stroke="#666" stroke-width="0.8"/>
      <text x="11.5" y="53" font-size="6.5" fill="#888">Mn</text>
      <circle cx="38.0" cy="50" r="4.5" fill="#FF0860" fill-opacity="0.6"/>
      <text x="45.5" y="53" font-size="6.5" fill="#888">Cu</text>
    </g>
  </g>
</svg>

Heusler Cu₂MnAl reuses `HALL 523` with three ordered sublattices, placing Al on 4b, Mn on 4a, and Cu on 8c. Because 8c carries twice the multiplicity of 4a and 4b, a single record (`ORB 29 9`) generates both copper sites in the primitive cell, filling the eight tetrahedral positions of the conventional L2₁ cube.

Writing crystals at the orbit level also makes programmatic edits compact and immediately checkable. Swapping an element or rescaling a symmetry-consistent metric touches only a few exact tokens, and static execution confirms on the spot whether the edited geometry stays collision-free and invariant under the declared space group.

### Execution, recognition, and downstream bridges {#how-it-works}

GPAC separates fast local execution from the heavier work of canonical symmetry recognition, alongside a declared candidate-equivalence key and an experimental bridge to numerical physics codes for day-to-day discovery workflows.

**Execute** expands an `.xcl` program under its pinned table and semantic core without performing any search. It checks that the pinned digests match the local runtime, verifies that the exact rational Gram matrix is positive definite, and confirms that every symmetry operation of the declared Hall setting leaves the metric invariant (\(R^\top G R = G\)). It then expands each Wyckoff orbit while checking for full multiplicity (rejecting parameters that collapse a site onto a special position), reconciles the site counts against the declared species inventory, and rejects any collision. Two byte-identical programs under the same pins always execute to the same decorated crystal. Well-formedness here is strictly geometric, leaving energetics, stability, and magnetic ordering to downstream physical calculations.

**Compile** runs in the reverse direction, taking an exact rational observation and searching for a minimal representative within a bounded family of presentations across all 530 Hall settings (3,467 Wyckoff orbit mappings). The recognizer reduces the input to a primitive cell via integer Hermite normal form (HNF), brings the metric to normal form under a well-founded key, sweeps candidate Hall groups through a gauge-section cascade, assigns Wyckoff orbits, and selects the least program under a typed ordering. The toolkit ships two independent engines. **A17** is the default and uses indexed pre-filtering, while **B10** serves as the reference engine, proposing candidate integer nullspaces with float64 SVD and verifying every candidate in exact arithmetic.

Because compilation operates within finite search bounds and retains two known origin-shift defects described below, equivalent presentations can still occasionally produce different words or terminate with a structured scope or resource error. Likewise, an edit to a valid program can leave it runnable while breaking canonicity (for instance, if two same-species orbits merge, a metric edit raises symmetry, or redecorating species reveals a larger space group), so an edited word must be recompiled before treating its hash as a canonical identity.

<figure>
  <svg role="img" aria-label="Animated unimodular basis shear and origin shift of rock salt collapsing back onto the canonical primitive cell and identical SHA-256 program hash." id="gpac-anim-canonical" viewBox="0 0 600 218" xmlns="http://www.w3.org/2000/svg" style="font-family:inherit;user-select:none;">
    <defs>
      <clipPath id="can-clip-3d"><rect x="0" y="22" width="194" height="168"/></clipPath>
      <clipPath id="can-clip-2d"><rect x="203" y="22" width="194" height="168"/></clipPath>
      <clipPath id="can-clip-rd"><rect x="406" y="22" width="194" height="168"/></clipPath>
    </defs>
    <text x="0" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Oblique</text>
    <text x="192" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">3D lattice</text>
    <line x1="0" y1="20" x2="192" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="204" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Basis shear</text>
    <text x="396" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">det U = 1</text>
    <line x1="204" y1="20" x2="396" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="408" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Canonical word</text>
    <text x="600" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">A17 / B10</text>
    <line x1="408" y1="20" x2="600" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <g id="can-3d" clip-path="url(#can-clip-3d)"></g>
    <g id="can-2d" clip-path="url(#can-clip-2d)"></g>
    <g id="can-rd" clip-path="url(#can-clip-rd)"></g>
    <rect id="can-3d-hit" x="0" y="22" width="194" height="168" fill="transparent" style="cursor:grab;touch-action:none;"/>
    <line x1="0" y1="193" x2="600" y2="193" stroke="#000" stroke-opacity="0.1" stroke-width="0.6"/>
    <text x="0" y="208" font-family="monospace,monospace" font-size="7.6"><tspan id="can-phase" fill="#FF0860" font-weight="600">canonical word</tspan><tspan fill="#999">&#160;·&#160;</tspan><tspan id="can-detail" fill="#555">HALL 523 · sha256 = 5c6994ce… (byte-equal)</tspan></text>
    <text id="can-hint" class="ga-hint" x="600" y="208" text-anchor="end" font-family="monospace,monospace" font-size="7.2" fill="#888" style="cursor:pointer;">drag 3D · replay</text>
  </svg>
  <noscript><img src="/gpac-examples/canonical-shear.gif" alt="Unimodular basis shear and origin shift of NaCl collapsing back onto the canonical primitive cell and identical SHA-256 digest." width="1264" height="492" loading="lazy" /></noscript>
  <figcaption>Unimodular re-presentation invariance on NaCl. Shearing the primitive lattice by an integer matrix \(U \in SL(3,\mathbb{Z})\) (\(\det U = 1\)) and translating the origin changes every coordinate and metric entry without moving a single atom in the crystal. Compilation recovers the canonical primitive cell, Hall 523 setting, and byte-identical SHA-256 digest.</figcaption>
</figure>

**Candidate grouping and the physical bridge.** Full canonical search is often heavier than a high-throughput screening loop needs. For candidate lists of up to 256 expanded sites, GPAC provides a separate exact equivalence key (`periodic-origin-proper-signed-axes/1`) that groups decorated cells modulo site ordering, periodic origin translations, and the 24 proper signed permutations of the axes. Improper reflections are excluded so enantiomers stay distinct, general unimodular shears and supercell changes sit outside the policy, and every output stamps the policy name onto its counts so the scope of deduplication stays explicit.

When a structure moves on to DFT, such as our [REMAG](/remag/) calculations, the experimental physical bridge (`gpac.physical`) exports binary64 geometry carrying explicit length units, the exact source SHA-256, and one-to-one site and orbit mappings. The same layer provides exact rational strain, isotropic scaling, volume-preserving tetragonal distortions \((s, s, s^{-2})\), and explicit-\(P1\) local coordination controls. Alongside those perturbations, the toolkit includes source-bound relaxation feedback (`gpac.feedback`), advisory geometric screening (`gpac.proposal`), and nonsemantic sidecars for rational magnetic moments (`GPAC-MOMENTS/1`) and finite correlated site-occupation ensembles (`GPAC-ENSEMBLE/1`). Numerical observations remain strictly separate from exact program identity, so relaxed coordinates never silently overwrite the authored crystal.

<figure>
  <svg role="img" aria-label="Interactive animated volume-preserving tetragonal distortion of L10 FePt across exact rational in-plane scales, keeping volume ratio identically equal to one and Hall 400 symmetry exact." id="gpac-anim-fept" viewBox="0 0 600 218" xmlns="http://www.w3.org/2000/svg" style="font-family:inherit;user-select:none;">
    <defs>
      <clipPath id="fept-clip-3d"><rect x="0" y="22" width="194" height="168"/></clipPath>
      <clipPath id="fept-clip-ac"><rect x="203" y="22" width="194" height="168"/></clipPath>
      <clipPath id="fept-clip-mt"><rect x="406" y="22" width="194" height="168"/></clipPath>
    </defs>
    <text x="0" y="14" font-size="9.5" font-weight="600" fill="#1f2937">L1₀ FePt</text>
    <text x="192" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">3D · P4/mmm</text>
    <line x1="0" y1="20" x2="192" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="204" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Along b</text>
    <text x="396" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">(s, s, s⁻²)</text>
    <line x1="204" y1="20" x2="396" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <text x="408" y="14" font-size="9.5" font-weight="600" fill="#1f2937">Exact metric</text>
    <text x="600" y="14" text-anchor="end" font-family="monospace,monospace" font-size="7.5" fill="#777">HALL 400</text>
    <line x1="408" y1="20" x2="600" y2="20" stroke="#000" stroke-opacity="0.16" stroke-width="0.6"/>
    <g id="fept-3d" clip-path="url(#fept-clip-3d)"></g>
    <g id="fept-ac" clip-path="url(#fept-clip-ac)"></g>
    <g id="fept-mt" clip-path="url(#fept-clip-mt)"></g>
    <rect id="fept-3d-hit" x="0" y="22" width="194" height="168" fill="transparent" style="cursor:grab;touch-action:none;"/>
    <line x1="0" y1="193" x2="600" y2="193" stroke="#000" stroke-opacity="0.1" stroke-width="0.6"/>
    <text x="0" y="208" font-family="monospace,monospace" font-size="7.6"><tspan id="fept-phase" fill="#FF0860" font-weight="600">s = 1</tspan><tspan fill="#999">&#160;·&#160;</tspan><tspan id="fept-detail" fill="#555">c/a = 1.388 · V/V₀ = 1 exact · RᵀGR = G</tspan></text>
    <text id="fept-hint" class="ga-hint" x="600" y="208" text-anchor="end" font-family="monospace,monospace" font-size="7.2" fill="#888" style="cursor:pointer;">click scale · drag 3D · replay</text>
  </svg>
  <noscript><img src="/gpac-examples/fept-strain.gif" alt="Volume-preserving tetragonal control on L10 FePt keeping volume ratio equal to one and Hall 400 symmetry exact." width="1264" height="492" loading="lazy" /></noscript>
  <figcaption>Volume-preserving tetragonal control on L1₀ FePt (<code>gpac.physical.volume_preserving_tetragonal</code>, reference \(a = b = 2.73\text{ Å}\), \(c = 3.79\text{ Å}\)). Scaling the lattice by exact rational factors \((s, s, s^{-2})\) sweeps \(c/a\) across \(1.04\) to \(1.90\) while keeping cell volume identically constant (\(V / V_0 = 1\)) and preserving Hall 400 symmetry for source-bound REMAG export. Click any rational scale stop to inspect it.</figcaption>
</figure>

### What the experiments measured {#experimentation}

**Re-presentation and the two origin-shift defects.** The August 2026 benchmark tested 75 same-cell presentations across 19 reference structures, covering standard settings, nontrivial unimodular basis changes, rational origin shifts, and site permutations. Seventy-three compiled successfully, and their SHA-256 digests partitioned into exactly 19 clusters, one per underlying crystal. The two failures were both rational origin shifts, and diagnosing them exposed two genuine incompleteness defects in the frozen Draft-17 recognizer.

- On a triclinic \(P1\) fixture (`Hall 1`) shifted by \((1/3, 4/5, 1/5)\), both presentations emitted the exact same canonical program, yet normal-form verification rejected the shifted run because different Niggli reduction paths enumerated very different candidate manifests (3,375 candidates versus 27).
- On a monoclinic \(Cc\) fixture (`Hall 43`, recognized in `Hall 39`) shifted by \((4/5, 1/3, 0)\), orbit-representative selection chose two different valid representatives (`ORB 8 0 4/5 7/20 0` versus `ORB 8 0 3/10 1/10 0`), yielding different program bytes for the same crystal.

Both fixtures are kept in the test suite as registered regressions. Until a successor recognizer eliminates path dependence across origins, a Draft-17 program hash should not be relied on as a universal crystal identifier across arbitrary origin shifts without additional checks.

**Supercell replay.** An early post-benchmark verification run reported 0 of 6 matches on HNF supercells, but a follow-up audit traced that result to a bug in the test fixture constructor itself, which had applied the inverse HNF transform twice. Once the corrected exact fixtures were replayed through A17, every CsCl, hcp Mg, and bcc Fe supercell with primitive-relative index up to four compiled to its byte-identical primitive golden program. The two remaining bcc Fe cases started from an already index-2 conventional cell, giving true primitive-relative indices of six and eight, and both failed closed with `E_X3_SUPERCELL_SCOPE` at the engine's index-4 bound. General supercell invariance beyond those tested cells remains unproven.

**Tolerance sensitivity versus exact perturbations.** To quantify how tolerance-based symmetry finding degrades under noise, we ran 900 `spglib` trials across 12 showcase structures, five random seeds, five fractional coordinate noise amplitudes (\(0\) to \(10^{-2}\)), and three Cartesian tolerances (`1e-5`, `1e-3`, and `1e-1` Å). At zero or \(10^{-8}\) noise, all three tolerances recovered 60 of 60 space-group numbers. Once fractional noise reached \(10^{-5}\) at `symprec = 1e-5` Å, recovery fell to 5 of 60 (all five surviving trials were the five seeds of the triclinic \(P1\) quartz structure, meaning every symmetric crystal dropped out of its group). At \(10^{-2}\) noise and the loosest tolerance (`1e-1` Å), only 11 of 60 recovered.

<figure>
  <img src="/img/gpac_recovery.png" alt="Space-group recovery in 900 spglib trials. At zero noise all three tolerances recovered 60 of 60. At the largest noise amplitude they recovered 5, 5, and 11 of 60." loading="lazy" />
  <figcaption>Space-group recovery across 900 <code>spglib</code> trials (12 structures × 5 random seeds per cell). Pink indicates lower recovery; noise is applied in fractional coordinates and symmetry tolerance in ångströms.</figcaption>
</figure>

GPAC answers a different question altogether, classifying the exact rational geometry as given with no tolerance knob. In a companion experiment where three structures (rutile TiO₂, diamond C, and hcp Mg) received exact rational perturbations of \(\pm 1/1000\) per coordinate, the independently displaced lattices genuinely lost their higher symmetry, and the resulting inflated denominators (reaching 3,000 in hcp Mg where \(1/3 + 1/1000 = 1003/3000\)) pushed the indexed search grid (\(10^9\) points against a 200,000 cap) past resource limits twice and into a 120-second timeout once.

**Recognition timing.** On an Apple M3 Max (single-threaded Python 3.12), median A17 recognition times across the 12 showcase structures that completed ranged from **3.88 seconds** (wurtzite ZnO) to **42.83 seconds** (rutile TiO₂), with roughly 2.7 seconds of subprocess import overhead measured separately. Three larger or more complex cases hit engine bounds. Both 56-site spinel MgAl₂O₄ and 20-site orthorhombic CaTiO₃ exceeded the enumeration product cap, while rhombohedral corundum Al₂O₃ ran past the 300-second budget. Those figures apply only to full canonical search; static execution of an authored `.xcl` program skips search entirely.

### Implementation, verification, and Lean proofs {#how-we-built-it}

Before executing or compiling a structure, the local runtime wrapper (`gpac.runtime`) verifies SHA-256 digests across six frozen vendor modules, the 530-Hall Wyckoff table (3,467 orbit mappings), the 16.6 MB semantic core, and two qualification manifests (`core-v2` and `integration-v3`), binding the byte-preserved A17 and B10 engines only after every pin checks out. Recorded qualification reports cover A17 census reachability across all 530 Hall settings (4,248 receipts across eight seeds plus eight negative controls, with zero soundness violations), B10 regression and twin-Hall suites, cross-engine comparisons, and two independent mathematical reviews. Python (`gpac.ir`), the `gpac` CLI, the isolated JSON worker (`python -m gpac.worker`), and the localhost viewer all route observations through the same exact admission parser (`gpac.exact`).

Four supporting results are formally verified in Lean 4 (v4.33.1 with Mathlib) and build without `sorry`.

- **T1 (`T1WellFounded`)** proves that the `(supNorm, row-major lex)` ordering on \(\mathbb{Z}^{3 \times 3}\) is well-founded via an order-reflecting embedding into \(\mathbb{N}^{10}\), guaranteeing that every nonempty set of candidate integer conjugators has a unique minimum.
- **T2 (`T2PureLexFailure`)** proves on the explicit shear family `[[1, n, 0], [0, 1, 0], [0, 0, 1]]` that a purely lexicographic matrix ordering has no minimum (since the \((n-1)\)-shear always precedes the \(n\)-shear), explaining why GPAC prepends the \(\ell_\infty\) norm.
- **T3 (`T3TransportConsistency`)** proves the abstract Gram-matrix transport identity over \(\mathbb{Q}\) alongside a concrete Hall 523 witness demonstrating that applying the transport in the wrong direction fails.
- **T4 (`T4TwoCallFixedPoint`)** proves idempotence of the abstract canonicalize–reconstruct–canonicalize pipeline under its class-stability assumption.

These lemmas verify key algebraic foundations of the specification; formal verification of the full Python compiler and a compact proof of global minimality across all equivalent presentations remain open problems.

### Availability and next steps {#whats-next}

The standalone toolkit, examples, qualification manifests, and Lean proofs are available in the [GPAC repository](https://github.com/willgbryan/GPAC) and install locally with Python 3.12 and `uv`. Current qualification covers local execution and bounded canonical recognition under the pinned Draft-17 runtime; we have not yet frozen a public ABI, opened a hosted compiler service, or certified GPAC as a standalone model-training reward gate.

On the compiler side, our next target is a successor recognizer that repairs both origin-shift defects and emits compact, independently checkable certificates alongside each canonical word, closing the gap between bounded algorithm-canonicality and fast proof-carrying verification. On the authoring side, GPAC already serves as an exact geometric layer inside our local permanent-magnet workflows alongside [REMAG](/remag/), keeping structural identity unambiguous beneath numerical relaxation and screening.

<p class="wp-footnote">GPAC-owned code and documentation are released under the MIT License, copyright © 2026 Will Bryan; bundled third-party components (including 3Dmol.js, PyXtal, and spglib) retain their own terms and attribution notices in the repository. The <a href="/gpac-examples/screw-array.json">screw-array recipe</a> and <a href="/gpac-examples/hinge.json">hinge assembly</a> featured above are downloadable alongside their <a href="/gpac-examples/LICENSE.txt">license notice</a>.</p>
