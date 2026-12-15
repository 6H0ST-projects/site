---
title: "Quantum-VYVANSE: GPU-accelerated Quantum ESPRESSO for magnetic materials"
projectTitle: "Quantum-VYVANSE"
ogImage: "og-image-quantum-vyvanse.png"
description: "GPU acceleration for Quantum ESPRESSO across noncollinear+SOC SCF, hybrid functionals, and phonons, plus smooth MC-PBE, single-orientation K₁ DFPT, and open-core 4f multiplet CI."
date: 2026-12-14
lastmod: 2026-12-14
draft: false
vyvanseIllustrated: true
bgColor: "#E7EAEE"
textColor: "#000"
---

Project 14 · December 2026

Quantum-VYVANSE is a GPU-accelerated extension of [Quantum ESPRESSO](https://www.quantum-espresso.org) for noncollinear magnetic materials, spin–orbit coupling (SOC), hybrid functionals, and magnetocrystalline anisotropy. It combines custom CUDA/OpenACC acceleration for `pw.x` (noncollinear+SOC SCF and exact exchange) with [Discovered Materials' `dm_qe`](https://github.com/discovered-materials/dm_qe) GPU phonon and collinear hybrid engine. It also adds smooth multicollinear PBE (`MC-PBE`), single-orientation self-consistent \(K_1\) density-functional perturbation theory with atomic site decomposition, and spherical open-core \(4f\) paired with a 14-spin-orbital multiplet CI solver.

{{< vyvanse-overview >}}

On an idle NVIDIA H100 NVL, single-rank Quantum-VYVANSE measures an 8.84× geometric-mean wall-time speedup across nine noncollinear+SOC magnetic SCF benchmarks (5.72× to 15.19× single-rank, up to 16.10× under CUDA MPS) against upstream Quantum ESPRESSO 7.6 GPU, agreeing on total energies within \(3\times 10^{-8}\text{ Ry}\) and anisotropy energies to \(0.0000\text{ meV}\) while using 234 MiB less peak VRAM on 64-atom Fe. On noncollinear+SOC [HSE06](https://en.wikipedia.org/wiki/Hybrid_functional) hybrids, moving spinor exact exchange onto the GPU delivers 11.7× to 47.6× wall speedups, completing monolayer MoS₂ and ferromagnetic hcp-Co runs that time out past 360 s upstream. [Measurements](#measurements) and downloadable JSON data are below.

Like [REMAG](/remag/), we compare against an unmodified build of Quantum ESPRESSO 7.6 GPU as our reference. Each optimization runs inside `pw.x` and finishes on the input Hamiltonian and `conv_thr` with the same pseudopotentials, cutoffs, and k-meshes.

### Why plane-wave SOC calculations stall on modern GPUs {#acceleration}

In a [plane-wave pseudopotential](https://en.wikipedia.org/wiki/Plane_wave_basis_set) code like `pw.x`, each pass through the [self-consistent field loop](/soc-scf-trajectories/#scf) multiplies three cost factors. Those factors are the number of outer SCF iterations, the number of Hamiltonian applications per [Davidson diagonalization](https://en.wikipedia.org/wiki/Davidson_method), and the memory bandwidth and compute cost of applying \(H\psi\) and projecting into the Krylov subspace. Enabling `noncolin = .true.` and `lspinorb = .true.` doubles wavefunction length to two-component spinors, quadruples dense subspace projection FLOPs, increases subspace eigensolve cost eightfold, and exposes slow magnetic mixing modes that routinely push cells like `yfe11ti_4` and `fe64_soc` past 45 SCF iterations.

### Continuation SCF and Stoner–LDOS mixing {#continuation}

Spin–orbit coupling shifts the charge and spin density by roughly a millielectronvolt, yet upstream `pw.x` pays full two-component spinor cost on the finest k-mesh from iteration one. Quantum-VYVANSE inserts an internal continuation predictor (`QE_GPU_COL_PRED`, `QE_GPU_MG_SCF`) inside `electrons`. For low-k magnetic supercells (`fe32_soc`, `fe64_soc`, `yfe11ti_2`, `Nd2Fe14B`), it first converges decoupled collinear spin-up and spin-down blocks using spin-averaged scalar potentials at the full cutoff (avoiding core-tail cutoff jumps), while for dense k-meshes it runs a coarse-k continuation pass. Once charge and moments settle, `pw.x` lifts the orbitals and densities into two-component spinors and polishes on the full fine-grid SOC Hamiltonian to the input `conv_thr`.

To cut the remaining magnetic iterations, we ported density mixing to GPU (`QE_GPU_MIX`) and implemented the [Barat–Levitt–Torrent (2026) Stoner–LDOS magnetic preconditioner](https://arxiv.org/abs/2606.26693) (`QE_GPU_STONER_MIX`). While `sum_band` already holds \(|\psi_{nk}(\mathbf{r})|^2\) in GPU registers, it accumulates the spin-projected local density of states at zero extra FFT cost. That local susceptibility preconditions the charge and spin residual inside `mix_rho`, damping soft ferromagnetic and spin-canting modes. Together, continuation and Stoner–LDOS mixing drop `fe64_soc` from 45 to 15 SCF iterations, `yfe11ti_4` from 48 to 20 iterations, and 68-atom Nd₂Fe₁₄B from 105 to 30 iterations.

### 1D phase-tiled nonlocal projectors and real-space early sweeps {#tiled-vkb}

On large supercells, upstream `pw.x` allocates and streams `vkb(npwx, nkb)`, the dense table of [Kleinman–Bylander nonlocal projectors](https://en.wikipedia.org/wiki/Pseudopotential#Norm-conserving_pseudopotentials) for every plane wave and atomic projector. Because both `npwx` and `nkb` grow linearly with system size, `vkb` grows quadratically in VRAM and saturates HBM bandwidth on every `calbec` and `add_vuspsi` call.

Each projector's structure factor separates along the three reciprocal-lattice indices,

$$e^{i\mathbf{G}\cdot\boldsymbol{\tau}_I} = e^{i h_1 \tau_{I,1}} \, e^{i h_2 \tau_{I,2}} \, e^{i h_3 \tau_{I,3}}.$$

Instead of storing the full `vkb` matrix, Quantum-VYVANSE (`QE_GPU_TILED_VKB`) keeps the 1D phase arrays `eigts1/2/3`, angular spherical harmonics \(Y_{lm}(\mathbf{G})\), and per-species radial tables \(\beta_l(|\mathbf{G}|)\), reconstructing projector tiles on the fly inside fused CUDA kernels for `calbec` and `add_vuspsi`. During early and mid-SCF (`dr2 > 1e-5`), an optional real-space projector pass (`QE_GPU_REALSPACE_VNL`) evaluates the localized atomic spheres inside `vloc_psi` before switching back to reciprocal-space 1D-tiled projectors for the final iterations. Even with a device-resident wavefunction cache (`QE_GPU_EVC_CACHE`) and multi-stream k-point workers (`QE_GPU_KSTREAMS`), 64-atom `fe64_soc` uses 234 MiB less peak VRAM than upstream QE 7.6 (21,179 vs. 21,413 MiB).

{{< vyvanse-compare id="tiled-vkb" number="1" title="Reconstruct nonlocal projector tiles from 1D phases instead of storing vkb" >}}
Replacing the materialized `vkb(npwx, nkb)` table removes quadratic VRAM growth and repeated HBM reads on large supercells. Early iterations can evaluate localized real-space spheres before switching back to reciprocal-space tiles to avoid eggbox error.
{{< /vyvanse-compare >}}

### Ozaki-II INT8 Tensor Core GEMMs and mixed-precision early Davidson {#ozaki}

Once `vkb` and SCF iteration counts shrink, tall-skinny complex matrix multiplications inside `cegterg` (projecting `psi` and `hpsi` onto the Krylov subspace, with leading dimension \(2 N_{\text{pw}} \approx 65{,}000\) on `fe64_soc`) become the main compute bottleneck. Naive FP16 or TF32 truncation adds roughly \(10^{-4}\) noise to the subspace Rayleigh quotients and triggers extra SCF iterations.

Quantum-VYVANSE instead implements [Ozaki-II Chinese Remainder Theorem (CRT)](https://en.wikipedia.org/wiki/Chinese_remainder_theorem) FP64 emulation on Hopper INT8 Tensor Cores (`QE_GPU_OZAKI`), splitting scaled FP64 operands into 8–10 coprime INT8 modular slices, evaluating batched INT8 Tensor Core GEMMs on the lower Hermitian triangle, and recovering double-precision results without losing orthogonality or adding SCF iterations. For early SCF steps where eigenvalues are far from converged, `QE_GPU_SAFE_MIXED` pairs locked Davidson search vectors with early mixed-precision updates and switches to FP64 once the residual crosses the safety threshold.

### Unifying `dm_qe` and porting noncollinear+SOC exact exchange to GPU {#nc-exx}

[Discovered Materials' `dm_qe`](https://discoveredmaterials.com/research/accelerating-quantum-espresso/) (`GPL-2.0-or-later`, commit `459623780`) solved two complementary GPU bottlenecks in Quantum ESPRESSO that our SCF work did not cover, a device-resident phonon DFPT engine in `PHonon/PH/` (`ph.x`) and a batched GPU exact-exchange engine in `PW/src/exx_bp.f90` for collinear hybrid functionals (including ultrasoft/PAW augmentation, forces, and stress). We unified our core `pw.x` engine onto `dm_qe@459623780`, fixing device `evc` cache invalidation across outer EXX iterations and guarding `beta_cache`, so a single `pw.x`/`ph.x` build covers noncollinear SOC SCF, collinear hybrids, and phonons.

One gap remained for magnetic materials. Whenever `noncolin = .true.` is set, both upstream QE 7.6 and `dm_qe` fell back to host-CPU `exxinit` and unbatched `vexx_k_gpu`. On a \(6\times 6\times 6\) k-mesh of silicon with SOC, `exxinit` alone spent 231.12 s on the CPU, and on monolayer MoS₂ and ferromagnetic hcp-Co (`domag = .true.`), upstream runs timed out past 360 s. Extending `dm_qe`'s `exx_bp.f90` design, Quantum-VYVANSE adds GPU-resident two-component spinor `exxinit` (handling both \(\mathrm{SU}(2)\) spin rotations and time-reversal symmetry for `domag = .false.` and `.true.`) and L2-blocked batched spinor pair-density FFTs (`vexx_fast_main_nc_dp` and optional single-precision pair-FFT mode `QE_EXX_SP=1`). That cuts `Si 6³` `exxinit` from 231.12 s to 0.18 s (1,284×) and wall time from 243.52 s to 5.12 s (47.6×), matching upstream QE 7.6 to `0.00e+00 Ry`.

### Smooth multicollinear PBE (`MC-PBE`) {#mc-pbe}

Upstream Quantum ESPRESSO's noncollinear [PBE](https://en.wikipedia.org/wiki/Perdew%E2%80%93Burke%E2%80%93Ernzerhof) functional projects density gradients onto the local magnetization direction \(\hat{\mathbf{m}}(\mathbf{r}) = \mathbf{m}(\mathbf{r}) / |\mathbf{m}(\mathbf{r})|\). Wherever \(|\mathbf{m}(\mathbf{r})| \to 0\) across interstitial space, nodal planes, and non-magnetic atoms, that projection creates a non-analytic cusp that destabilizes the noncollinear linear-response kernel \(d\mathbf{V}_{\text{xc}}/d\mathbf{m}\).

Following the [variational multicollinear construction](https://doi.org/10.1021/ct200807z), `UtilXlib/qe_mc_pbe.cu` averages collinear PBE over an isotropic spherical quadrature of \(N_\Omega\) projection axes \(\hat{\mathbf{u}}_q\) (`mc_xc_order`, default 12),

$$E_{\text{xc}}^{\text{MC-PBE}}[n, \mathbf{m}] = \int d\mathbf{r}\, \sum_{q=1}^{N_\Omega} w_q\, \varepsilon_{\text{xc}}^{\text{PBE}}\!\left(n_q^+, n_q^-, |\nabla n_q^+|, |\nabla n_q^-|\right), \qquad n_q^\pm = \frac{1}{2}\!\left(n \pm \hat{\mathbf{u}}_q \cdot \mathbf{m}\right).$$

Every quadrature sample is smooth through \(\mathbf{m} = \mathbf{0}\) and preserves \(\mathrm{SO}(3)\) spin-rotation invariance. A dual-jet CUDA kernel evaluates both the potential \((v_0, \mathbf{B}_{\text{xc}})\) for `v_of_rho` and the symmetric linear-response kernel \((dV_{\text{xc}}/dn, dV_{\text{xc}}/d\mathbf{m})\) for `dv_of_drho`. On H100 unit and end-to-end checks, GPU-vs-host parity is \(4.44\times 10^{-16}\), Hessian symmetry error is \(4.41\times 10^{-15}\), finite-difference kernel errors sit at \(10^{-9}\text{–}10^{-11}\) with zero clamping, and rotating a non-SOC hcp-Co moment from \(0^\circ\) to \(37^\circ\) changes the total energy by \(0.0000\ \mu\text{eV}\).

### Single-orientation self-consistent \(K_1\) DFPT and site decomposition {#k1-dfpt}

Computing the uniaxial [magnetocrystalline anisotropy](https://en.wikipedia.org/wiki/Magnetocrystalline_anisotropy) constant \(K_1\) by subtracting two total-energy SOC runs, \(\Delta E = E[\mathbf{m}\parallel a] - E[\mathbf{m}\parallel c]\), requires resolving tenths of a millielectronvolt out of \(10^4\text{–}10^5\text{ eV}\) total energies. It doubles SCF cost, suffers from symmetry-breaking k-mesh differences between orientations, and produces a single scalar with no direct way to attribute anisotropy to individual crystallographic sites.

With `mc_pbe = .true.` and `l_k1_dfpt = .true.`, `PW/src/qe_k1_dfpt.f90` runs one ground-state SCF along the reference axis (e.g., \(\hat{\mathbf{z}}\)) and evaluates the second derivative with respect to a co-moving unitary spin rotation \(U(\theta) = \exp(-i \frac{\theta}{2} \hat{\mathbf{n}}_{\text{rot}} \cdot \boldsymbol{\sigma})\) via self-consistent [DFPT](https://en.wikipedia.org/wiki/Density_functional_perturbation_theory). In the co-moving frame, the bare perturbation acts through the spin–orbit commutators \(H^{(1)}_{\text{SOC}}\) and \(H^{(2)}_{\text{SOC}}\) on the nonlocal projectors, while a global transverse Lagrange multiplier \(\boldsymbol{\lambda}^{(1)}\cdot\boldsymbol{\sigma}\) enforces zero transverse moment drift (\(\mathbf{M}_1^\perp = \mathbf{0}\)). A GPU-resident Stoner–LDOS right-preconditioned FGMRES loop drives a zero-sync device Sternheimer CG solver with conduction-subspace deflation, bringing FGMRES counts to 9–20 iterations even on 13-atom YFe₁₁Ti.

{{< vyvanse-3d id="k1" number="2" title="Single-orientation K₁ curvature and Wyckoff site breakdown in YCo₅" >}}
YCo₅ P6/mmm unit cell (a = 4.95 Å, c = 3.98 Å). Drag the cell to rotate, move the slider to tilt the magnetic moments away from c, or select a Wyckoff sublattice to inspect how Co 3g (60.9%), Co 2c (36.3%), and Y 1a (2.8%) add to K₁ = +1.441 meV/f.u.
{{< /vyvanse-3d >}}

At convergence, `pw.x` reports three independent estimators, Hellmann–Feynman (\(K_1^{\text{HF}}\)), variational (\(K_1^{\text{Var}}\)), and Ward-identity torque (\(K_1^{\text{Ward}}\)), alongside the additive site breakdown,

$$K_1 = \sum_{I=1}^{N_{\text{at}}} K_{1,I}, \qquad K_{1,I} = K_{1,I}^{(2)} + K_{1,I}^{(1)}.$$

{{< vyvanse-k1-results >}}

### Spherical open-core \(4f\) and 14-spin-orbital multiplet CI {#opencore-4f}

Standard Kohn–Sham DFT and DFT+U represent localized lanthanide \(4f\) electrons as single Slater determinants of itinerant bands, causing artificial \(4f\text{–}3d\) hybridization at the Fermi level and missing the Russell–Saunders multiplet structure and \(J\)-mixing that govern finite-temperature anisotropy and spin-reorientation transitions in rare-earth permanent magnets.

Inside `pw.x`, enabling `opencore_4f = .true.` (`PW/src/qe_opencore_4f.f90`) removes \(n_{4f}\) electrons from the valence count, freezes their spherical atomic \(4f\) radial density into `v_of_rho`, and applies a rank-14 Pauli orthogonalization shift projector inside `h_psi`,

$$\hat{V}_{\text{Pauli}} = \Delta \sum_{I \in \text{RE}} \sum_{m=-3}^{3} \sum_{\sigma \in \{\uparrow, \downarrow\}} |\phi_{4f, I m \sigma}\rangle \langle \phi_{4f, I m \sigma}|, \qquad \Delta = 2.5\text{ Ry}.$$

That shift prevents valence \(5d/6s/3d\) wavefunctions from collapsing into the emptied \(4f\) shell without distorting the crystal electric field. In an ablation on SmCo₅, turning on \(\Delta = 2.5\text{ Ry}\) reduces spurious valence \(4f\) leakage 197×, from \(0.5164\ e\) at \(\Delta = 0\) down to \(0.0026\ e\). After SCF converges, `pw.x` exports \(V_{\text{eff}}(\mathbf{r})\) and \(\mathbf{B}_{\text{xc}}(\mathbf{r})\) to `companion/qe_opencore_4f_ci.py`, which extracts the [Wybourne crystal-field parameters](https://en.wikipedia.org/wiki/Crystal_field_theory) \(B_k^q\) (\(k = 2, 4, 6\)) and open-core \(3d\text{–}4f\) exchange field \(B_{\text{ex}}^{\text{OC}}\) via Fourier–Bessel projection, then diagonalizes the 14-spin-orbital \(4f^n\) multiplet CI Hamiltonian (2,002 Slater determinants for Sm³⁺ and 364 for Nd³⁺) across temperature \(T\) and combines it with the DFT \(3d\)-sublattice \(K_1^{(3d)}(T)\).

{{< vyvanse-3d id="opencore" number="3" title="Open-core 4f coordination cages and 14-orbital CI temperature curves" >}}
First-shell coordination polyhedra around Nd 4f (16 Fe, 2 B) and Nd 4g (16 Fe, 1 B) in Nd₂Fe₁₄B and Sm 1a (18 Co) in SmCo₅, with the spherical Pauli radius (dashed pink) and 4f angular density tilted to \(\theta(T)\). Scrubbing temperature across \(T_{\text{SR}} = 124.9\text{ K}\) in Nd₂Fe₁₄B moves Nd³⁺ from its \(25^\circ\) easy cone into the uniaxial c-axis phase, while Sm³⁺ in SmCo₅ remains along c.
{{< /vyvanse-3d >}}

{{< vyvanse-opencore-results >}}

### Measured performance against upstream QE 7.6 GPU {#measurements}

All benchmarks below were collected sequentially on an idle NVIDIA H100 NVL (94 GiB), compiled with NVIDIA HPC SDK 25.5 / CUDA 12.9 (`--with-cuda-cc=90`), using one MPI rank and one host thread (`-np 1`, `OMP_NUM_THREADS=1`, `OPENBLAS_NUM_THREADS=1`) to avoid NVHPC OpenBLAS host-thread contention. Every comparison uses the same input files, fully relativistic ONCVPSP / PseudoDojo pseudopotentials, cutoffs, k-meshes, and `conv_thr` against upstream Quantum ESPRESSO 7.6 GPU (`9f93ddec427d`). All optimizations run at their defaults unless noted.

{{< vyvanse-runtime-soc >}}

{{< vyvanse-runtime-exx-ph >}}

### Scope, caveats, and credits {#limits}

Every acceleration switch (`QE_GPU_COL_PRED`, `QE_GPU_MG_SCF`, `QE_GPU_STONER_MIX`, `QE_GPU_TILED_VKB`, `QE_GPU_OZAKI`, `QE_GPU_REALSPACE_VNL`, `QE_GPU_SAFE_MIXED`, `QE_EXX_NC_FAST`, `QE_EXX_SP`) can be toggled at runtime. Current testing covers single-GPU H100 NVL runs (plus single-GPU CUDA MPS pool scaling) with norm-conserving and ultrasoft pseudopotentials. Multi-node distributed MPI scaling, noncollinear USPP/PAW EXX augmentation, and finite-temperature phonon-magnon coupling remain future work.

Several candidate optimizations were dropped after profiling. Two-split FP16 and TF32 projection GEMMs degraded subspace precision and increased SCF counts. FP32 subspace eigensolvers lost to H100's native FP64 cuSOLVER up to \(n \approx 1{,}400\). Register-radix-8 1D FFTs and FP32-seeded Cayley rotations regressed wall time, and reduced-cutoff continuation without spin decoupling triggered core-tail jumps on semi-core 3s/3p states. None of those paths ship in the release.

<p class="wp-footnote">Quantum-VYVANSE is released under <a href="https://github.com/willgbryan/Quantum-VYVANSE/blob/main/LICENSE">GPL-2.0-or-later</a> on <a href="https://github.com/willgbryan/Quantum-VYVANSE">GitHub</a>, with both a unified patch on <a href="https://github.com/discovered-materials/dm_qe">Discovered Materials' dm_qe</a> (commit <code>459623780</code>, GPL-2.0-or-later, crediting its GPU <code>ph.x</code> DFPT engine, batched collinear <code>exx_bp.f90</code>, and small-n <code>cdiaghg</code> host fallback) and a standalone patch for <a href="https://gitlab.com/QEF/q-e">Quantum ESPRESSO 7.6</a> (Copyright Quantum ESPRESSO Foundation, GPL-2.0-or-later, Giannozzi et al., <em>J. Phys. Condens. Matter</em> 21, 395502 (2009), 29, 465901 (2017), and <em>J. Chem. Phys.</em> 152, 154105 (2020)). Complete attribution and licenses appear in <a href="https://github.com/willgbryan/Quantum-VYVANSE/blob/main/THIRD_PARTY_NOTICES.md">THIRD_PARTY_NOTICES.md</a>. Download this page's machine-readable <a href="/data/vyvanse/benchmark-data.json">H100 benchmark data</a>.</p>
