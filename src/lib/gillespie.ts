/**
 * Gillespie Stochastic Simulation Algorithm (SSA)
 * Cell Cycle Model — G1→S Transition (Sawtooth Oscillator)
 *
 * Species:
 *   C   — Free CycE (Cyclin-E protein)
 *   CK  — Active CDK2 (phosphorylated, CycE-bound)
 *   A   — Active APC/C (Anaphase-Promoting Complex)
 *   P   — Active CDC25 (phosphatase; positive feedback)
 *
 * Reactions (propensities):
 *   R1: ∅  → CycE        Basal CycE synthesis            a1 = k1 · Ω         (zero-order × Ω)
 *   R2: CycE → ∅         APC-mediated CycE degradation   a2 = k2 · C · A     (bimolecular — collapse trigger)
 *   R3: CycE → CDK2      Basal CDK2 activation by CycE   a3 = k3 · C         (first-order — self-starting)
 *   R4: CDK2 → ∅         CDK2 deactivation               a4 = k4 · CK        (first-order)
 *   R5: ∅  → APC         APC activation by CDK2²          a5 = k5 · CK²       (quadratic threshold switch)
 *   R6: APC → ∅          APC deactivation                a6 = k6 · A         (first-order)
 *   R7: ∅  → CDC25       CDC25 activation by CDK2         a7 = k7 · CK        (positive feedback)
 *   R8: CDC25 → ∅        CDC25 deactivation              a8 = k8 · P         (first-order)
 *   R9: CycE → CDK2      CDC25-amplified CDK2 activation  a9 = k9 · C · P     (amplification — sharpens ramp)
 *
 * Design rationale for sawtooth oscillations:
 *   Phase 1 (Ramp):    a1 >> a2 (APC=0), CycE accumulates freely; CDK2 rises slowly via R3
 *   Phase 2 (Priming): CDK2 bootstraps CDC25 via R7; R9 amplifies CDK2 — positive feedback accelerates
 *   Phase 3 (Switch):  CDK2 threshold reached → a5 = k5·CK² fires APC
 *   Phase 4 (Collapse):a2 = k2·C·A >> a1, CycE crashes to near-zero; CDK2/CDC25/APC follow
 *   Phase 5 (Reset):   All species near zero → repeat from Phase 1
 *
 * Key fix vs. previous model:
 *   R3 = k3·C  (basal, no CDC25 dependency) allows self-start
 *   R9 = k9·C·P (CDC25-gated amplification) sharpens the CDK2 ramp
 *   This breaks the chicken-and-egg deadlock where CDK2 needed CDC25 to activate,
 *   but CDC25 needed CDK2 — preventing oscillation kickoff from zero.
 *
 * Ω (system size) controls stochasticity:
 *   Ω = 1   → strong noise, irregular pulses
 *   Ω = 10  → regular sawtooth with moderate noise
 *   Ω = 50  → near-deterministic smooth limit cycles
 */

export interface GillespieParams {
  k1: number;
  k2: number;
  k3: number;
  k4: number;
  k5: number;
  k6: number;
  k7: number;
  k8: number;
  k9: number;
  omega?: number;
  Tmax?: number;
}

export interface GillespieResult {
  time: number[];
  cyclin: number[];
  K: number[];
  CK: number[];
  A: number[];
  P: number[];
}

// Enough steps for several oscillation cycles while keeping the UI responsive
const MAX_STEPS = 80_000;

export function runGillespie(params: GillespieParams): GillespieResult {
  const { k1, k2, k3, k4, k5, k6, k7, k8, k9, omega = 10, Tmax = 200 } = params;

  // Guard: all rate constants must be finite non-negative numbers
  if (!isFinite(omega) || omega <= 0) {
    throw new Error('Omega (Ω) 0-ээс их эерэг тоо байх ёстой.');
  }
  const rates = [k1, k2, k3, k4, k5, k6, k7, k8, k9];
  for (const r of rates) {
    if (!isFinite(r) || r < 0) {
      throw new Error('Параметрийн утга хүчингүй байна. Бүх k утга ≥ 0 бөгөөд тоо байх ёстой.');
    }
  }
  if (!isFinite(Tmax) || Tmax <= 0) {
    throw new Error('Tmax 0-ээс их эерэг тоо байх ёстой.');
  }

  // ── Initial molecule counts ───────────────────────────────────────────
  // All species start at zero — CycE accumulates from synthesis, CDK2
  // primes via the basal R3 pathway (no CDC25 required), and positive
  // feedback via CDC25 (R7→R9) then amplifies CDK2 to fire the APC switch.
  let C  = 0;
  let CK = 0;
  let A  = 0;
  let P  = 0;

  let t = 0;

  const time:   number[] = [0];
  const cyclin: number[] = [0];
  const Karr:   number[] = [0];  // K not used — kept for API compatibility
  const CKarr:  number[] = [0];
  const Aarr:   number[] = [0];
  const Parr:   number[] = [0];

  for (let step = 0; step < MAX_STEPS; step++) {
    // ── Propensity functions ──────────────────────────────────────────────
    //  R1: ∅  → CycE        zero-order synthesis            a1 = k1·Ω
    //  R2: CycE → ∅         APC-catalysed degradation       a2 = k2·C·A
    //  R3: CycE → CDK2      BASAL CDK2 activation (no CDC25) a3 = k3·C   ← self-starting
    //  R4: CDK2 → ∅         CDK2 deactivation               a4 = k4·CK
    //  R5: ∅  → APC         APC activation (quadratic)      a5 = k5·CK²
    //  R6: APC → ∅          APC deactivation                a6 = k6·A
    //  R7: ∅  → CDC25       CDC25 activation by CDK2        a7 = k7·CK  (pos. feedback)
    //  R8: CDC25 → ∅        CDC25 deactivation              a8 = k8·P
    //  R9: CycE → CDK2      CDC25-amplified CDK2 activation a9 = k9·C·P ← amplification
    const a1 = k1 * omega;
    const a2 = k2 * C * A;
    const a3 = k3 * C;           // BASAL CDK2 activation — no CDC25 needed (self-starting)
    const a4 = k4 * CK;
    const a5 = k5 * CK * CK;    // quadratic — nonlinear APC threshold switch
    const a6 = k6 * A;
    const a7 = k7 * CK;
    const a8 = k8 * P;
    const a9 = k9 * C * P;       // CDC25-amplified CDK2 activation (positive feedback)

    const aTotal = a1 + a2 + a3 + a4 + a5 + a6 + a7 + a8 + a9;

    // Stop if no reactions possible
    if (aTotal <= 0 || !isFinite(aTotal)) break;

    // ── Exponential waiting time ──────────────────────────────────────────
    const r1 = Math.random();
    if (r1 === 0) continue;           // avoid log(0)
    const tau = -Math.log(r1) / aTotal;
    if (!isFinite(tau) || tau <= 0 || isNaN(tau)) break;

    t += tau;
    if (t > Tmax) break;

    // ── Reaction selection ────────────────────────────────────────────────
    const mu = Math.random() * aTotal;
    let cum = a1;

    if (mu < cum) {
      // R1: CycE synthesis
      C += 1;
    } else if (mu < (cum += a2)) {
      // R2: APC-mediated CycE degradation (A catalytic — not consumed)
      C = Math.max(0, C - 1);
    } else if (mu < (cum += a3)) {
      // R3: Basal CDK2 activation by CycE (self-starting, no CDC25 needed)
      C = Math.max(0, C - 1);
      CK += 1;
    } else if (mu < (cum += a4)) {
      // R4: CDK2 inactivation (complex disassociates/dephosphorylated)
      CK = Math.max(0, CK - 1);
    } else if (mu < (cum += a5)) {
      // R5: APC activation by CDK2 (quadratic — requires moderate CK threshold)
      A += 1;
    } else if (mu < (cum += a6)) {
      // R6: APC deactivation
      A = Math.max(0, A - 1);
    } else if (mu < (cum += a7)) {
      // R7: CDC25 activation by CDK2 (positive feedback loop)
      P += 1;
    } else if (mu < (cum += a8)) {
      // R8: CDC25 degradation
      P = Math.max(0, P - 1);
    } else {
      // R9: CDC25-amplified CDK2 activation (CycE→CDK2 gated by CDC25 presence)
      C = Math.max(0, C - 1);
      CK += 1;
    }

    time.push(t);
    cyclin.push(C);
    Karr.push(0);
    CKarr.push(CK);
    Aarr.push(A);
    Parr.push(P);
  }

  // Ensure at least 2 data points to form a valid chart
  if (time.length < 2) {
    throw new Error(
      'Симуляци хангалттай өгөгдөл үүсгэсэнгүй. ' +
      'k1 утгыг нэмэгдүүлж эсвэл бусад параметрүүдийг шалгана уу.'
    );
  }

  return { time, cyclin, K: Karr, CK: CKarr, A: Aarr, P: Parr };
}
