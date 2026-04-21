export interface SimulationParams {
  k1: number;
  k2: number;
  k3: number;
  k4: number;
  k5: number;
  k6: number;
  k7: number;   // CDC25 activation rate by CDK (positive feedback)
  k8: number;   // CDC25 inactivation rate
  k9: number;   // CDC25-amplified CDK2 activation rate
  omega: number;
}

export interface SimulationResult {
  time: number[];
  cyclin: number[];
  K?: number[];
  CK?: number[];
  A?: number[];
  P?: number[];   // CDC25 (active)
  [key: string]: number[] | undefined;
}

export interface SimulationRun {
  id: string;
  runNumber: number;
  params: SimulationParams;
  result: SimulationResult;
  timestamp: Date;
  color: string;
}

export interface ChartDataPoint {
  time: number;
  [key: string]: number;
}

export type SimulationMode = 'browser' | 'flask';

export type SpeciesKey = 'cyclin' | 'CK' | 'A' | 'P';

export interface SpeciesConfig {
  key: SpeciesKey;
  label: string;
  shortLabel: string;
  color: string;
  meanColor: string;
}

export const SPECIES_CONFIGS: SpeciesConfig[] = [
  {
    key: 'cyclin',
    label: 'CycE (чөлөөт)',
    shortLabel: 'CycE',
    color: '#00d4ff',
    meanColor: '#ffffff',
  },
  {
    key: 'CK',
    label: 'CycE/CDK2P (идэвхтэй)',
    shortLabel: 'CDK2P',
    color: '#51cf66',
    meanColor: '#a9e34b',
  },
  {
    key: 'A',
    label: 'APC/C (идэвхтэй)',
    shortLabel: 'APC',
    color: '#ff6b6b',
    meanColor: '#ffa8a8',
  },
  {
    key: 'P',
    label: 'CDC25 (идэвхтэй)',
    shortLabel: 'CDC25',
    color: '#ffd43b',
    meanColor: '#fcc419',
  },
];

// Default parameters — G1→S sawtooth oscillator (Tmax=200, Ω=10):
//
// Reaction network:
//   R1: ∅ → CycE         a1 = k1·Ω        (basal synthesis, zero-order)
//   R2: CycE → ∅         a2 = k2·C·A      (APC-mediated collapse — rapid)
//   R3: CycE → CDK2      a3 = k3·C        (BASAL activation — self-starting, no CDC25 needed)
//   R4: CDK2 → ∅         a4 = k4·CK       (CDK2 deactivation)
//   R5: ∅ → APC          a5 = k5·CK²      (quadratic switch — fires when CK crosses threshold)
//   R6: APC → ∅          a6 = k6·A        (APC deactivation)
//   R7: ∅ → CDC25        a7 = k7·CK       (CDC25 pos. feedback activation)
//   R8: CDC25 → ∅        a8 = k8·P        (CDC25 deactivation)
//   R9: CycE → CDK2      a9 = k9·C·P      (CDC25-amplified CDK2 activation — sharpens ramp)
//
// Sawtooth mechanism at Ω=10:
//   Phase 1 (ramp):    a1=20 >> a2=0 (APC=0), CycE climbs to ~60-80 molecules
//   Phase 2 (priming): basal a3=k3·C bootstraps CDK2 without CDC25; R7 grows CDC25
//   Phase 3 (switch):  CDK2 threshold → k5·CK² fires APC; k9·C·P accelerates CDK2
//   Phase 4 (collapse):a2=k2·C·A >> 20, CycE crashes to near-zero in ~5-10 time units
//   Phase 5 (reset):   CDK2↓ → APC↓ → CDC25↓; CycE synthesis resumes → next cycle
//
//   Ω=1  → noisy irregular sawtooth
//   Ω=10 → clear repeating sawtooth with moderate stochasticity
//   Ω=50 → smooth near-deterministic limit cycle
export const DEFAULT_PARAMS: SimulationParams = {
  k1: 2.0,    // CycE synthesis      (a1=k1·Ω=20 mol/t at Ω=10 — strong ramp)
  k2: 0.05,   // APC degradation     (k2·C·A: at C=60,A=10 → 30 mol/t >> synthesis)
  k3: 0.03,   // Basal CDK2 act.     (k3·C: slow but self-starting without CDC25)
  k4: 0.3,    // CDK2 deact.         (keeps CK moderate until APC switch fires)
  k5: 0.005,  // APC quadratic switch(k5·CK²: fires sharply when CK≈20)
  k6: 0.05,   // APC deact.          (APC persists long enough to fully collapse CycE)
  k7: 0.1,    // CDC25 activation    (positive feedback gain via CDK2)
  k8: 0.15,   // CDC25 deact.
  k9: 0.02,   // CDC25-amp CDK2 act. (k9·C·P: sharpens ramp onset and switch speed)
  omega: 10,
};

export const RUN_COLORS = [
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#f97316',
  '#84cc16',
  '#14b8a6',
  '#f59e0b',
  '#06b6d4',
  '#6366f1',
  '#10b981',
];

/** Full biochemical label for thesis / UI display */
export const PARAM_LABELS: Record<keyof SimulationParams, string> = {
  k1: 'CycE нийлэгжих хурд',
  k2: 'APC/C-ийн нөлөөгөөр CycE задрах хурд',
  k3: 'CDK2-ийн базал идэвхжилт (өөрөө эхлэх)',
  k4: 'CDK2-ийн идэвхгүйжих хурд',
  k5: 'APC/C-ийн идэвхжилтийн хурд (квадрат)',
  k6: 'APC/C-ийн идэвхгүйжих хурд',
  k7: 'CDC25-ийн идэвхжилтийн хурд (CDK2-р)',
  k8: 'CDC25-ийн идэвхгүйжих хурд',
  k9: 'CDC25-р дамжих CDK2 чадалжуулалт',
  omega: 'Системийн хэмжээ',
};

/** Short reaction notation for the input rows */
export const PARAM_DESCRIPTIONS: Record<keyof SimulationParams, string> = {
  k1: '∅ → CycE  |  a₁ = k₁·Ω  (тэгээс эрэмбийн нийлэгжилт)',
  k2: 'CycE·APC → ∅  |  a₂ = k₂·C·A  (APC/C-ийн задаргаа)',
  k3: 'CycE → CDK2  |  a₃ = k₃·C  (базал идэвхжилт — CDC25 шаардахгүй, өөрөө эхлэнэ)',
  k4: 'CDK2 → ∅  |  a₄ = k₄·CK  (фосфатаза)',
  k5: '∅ → APC/C  |  a₅ = k₅·CK²  (квадрат шилжих функц)',
  k6: 'APC/C → ∅  |  a₆ = k₆·A  (идэвхгүйжилт)',
  k7: '∅ → CDC25  |  a₇ = k₇·CK  (CDK2→CDC25 эерэг буцах)',
  k8: 'CDC25 → ∅  |  a₈ = k₈·P  (идэвхгүйжилт)',
  k9: 'CycE·CDC25 → CDK2  |  a₉ = k₉·C·P  (CDC25-р дамжих CDK2 чадалжуулалт)',
  omega: 'Системийн хэмжээ (Ω)',
};
