import { useState } from 'react';
import { Play, RotateCcw, Loader2, FlaskConical, Cpu, Layers, Maximize2 } from 'lucide-react';
import { SimulationParams, DEFAULT_PARAMS, PARAM_DESCRIPTIONS, PARAM_LABELS, SimulationMode } from '@/types/simulation';
import { cn } from '@/lib/utils';

interface ParameterPanelProps {
  params: SimulationParams;
  onParamsChange: (params: SimulationParams) => void;
  onRun: (count: number) => void;
  isRunning: boolean;
  runCount: number;
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
}

type ParamGroup = {
  label: string;
  subLabel: string;
  color: 'cyan' | 'green' | 'red' | 'yellow';
  keys: (keyof SimulationParams)[];
};

const PARAM_GROUPS: ParamGroup[] = [
  {
    label: 'Циклин динамик',
    subLabel: 'Cyclin dynamics — CycE нийлэгжилт ба задрал',
    color: 'cyan',
    keys: ['k1', 'k2'],
  },
  {
    label: 'CDK2 динамик',
    subLabel: 'CDK2 dynamics — идэвхжилт ба идэвхгүйжилт',
    color: 'green',
    keys: ['k3', 'k4'],
  },
  {
    label: 'APC/C зохицуулалт',
    subLabel: 'APC/C regulation — сөрөг буцах холбоо',
    color: 'red',
    keys: ['k5', 'k6'],
  },
  {
    label: 'CDC25 эерэг буцах',
    subLabel: 'CDC25 positive feedback — CDK→CDC25→CDK',
    color: 'yellow',
    keys: ['k7', 'k8', 'k9'],
  },
];

const GROUP_STYLES: Record<ParamGroup['color'], {
  border: string; bg: string; hoverBorder: string; hoverBg: string;
  iconBg: string; iconBorder: string; iconText: string; headerText: string; headerBg: string;
}> = {
  cyan: {
    border: 'border-primary/20',  bg: 'bg-primary/5',
    hoverBorder: 'hover:border-primary/40', hoverBg: 'hover:bg-primary/10',
    iconBg: 'bg-primary/10', iconBorder: 'border-primary/20', iconText: 'text-primary',
    headerText: 'text-primary/70', headerBg: 'bg-primary/5',
  },
  green: {
    border: 'border-emerald-400/20', bg: 'bg-emerald-400/5',
    hoverBorder: 'hover:border-emerald-400/40', hoverBg: 'hover:bg-emerald-400/10',
    iconBg: 'bg-emerald-400/10', iconBorder: 'border-emerald-400/20', iconText: 'text-emerald-400',
    headerText: 'text-emerald-400/70', headerBg: 'bg-emerald-400/5',
  },
  red: {
    border: 'border-red-400/20',  bg: 'bg-red-400/5',
    hoverBorder: 'hover:border-red-400/40', hoverBg: 'hover:bg-red-400/10',
    iconBg: 'bg-red-400/10', iconBorder: 'border-red-400/20', iconText: 'text-red-400',
    headerText: 'text-red-400/70', headerBg: 'bg-red-400/5',
  },
  yellow: {
    border: 'border-yellow-400/20', bg: 'bg-yellow-400/5',
    hoverBorder: 'hover:border-yellow-400/40', hoverBg: 'hover:bg-yellow-400/10',
    iconBg: 'bg-yellow-400/10', iconBorder: 'border-yellow-400/20', iconText: 'text-yellow-400',
    headerText: 'text-yellow-400/70', headerBg: 'bg-yellow-400/5',
  },
};

export default function ParameterPanel({
  params,
  onParamsChange,
  onRun,
  isRunning,
  runCount,
  mode,
  onModeChange,
}: ParameterPanelProps) {
  const [simCount, setSimCount] = useState(1);

  const handleChange = (key: keyof SimulationParams, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      onParamsChange({ ...params, [key]: numValue });
    }
  };

  const handleReset = () => {
    onParamsChange(DEFAULT_PARAMS);
  };

  const isMulti = simCount > 1;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-widest">
            Параметрүүд
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 font-mono">
            Кинетик тогтмолууд
          </p>
        </div>
        <button
          onClick={handleReset}
          disabled={isRunning}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors border border-border disabled:opacity-40"
        >
          <RotateCcw className="w-3 h-3" />
          Дахилт
        </button>
      </div>

      {/* Biochemical parameter groups */}
      {PARAM_GROUPS.map((group) => {
        const st = GROUP_STYLES[group.color];
        return (
          <div key={group.label} className="flex flex-col gap-1.5">
            {/* Group header */}
            <div className={cn('flex items-center gap-2 px-2 py-1 rounded-md', st.headerBg)}>
              <span className={cn('text-[10px] font-mono font-semibold uppercase tracking-wider', st.headerText)}>
                {group.label}
              </span>
              <span className="text-[9px] font-mono text-muted-foreground/50 truncate">
                — {group.subLabel}
              </span>
            </div>

            {/* Parameter rows */}
            {group.keys.map((key) => {
              const kNum = parseInt((key as string).replace('k', ''), 10);
              return (
                <div
                  key={key as string}
                  className={cn(
                    'flex flex-col gap-1 px-3 py-2.5 rounded-lg border transition-all',
                    st.border, st.bg, st.hoverBorder, st.hoverBg
                  )}
                >
                  {/* Row top: index badge + label + input */}
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      'flex-shrink-0 w-6 h-6 rounded-md flex items-center justify-center text-xs font-mono font-bold',
                      st.iconBg, st.iconBorder, st.iconText, 'border'
                    )}>
                      {kNum}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className={cn('text-xs font-semibold block leading-tight', st.iconText)}>
                        {PARAM_LABELS[key as keyof SimulationParams]}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <span className={cn('text-xs font-mono font-bold w-6 text-right', st.iconText)}>{key as string}</span>
                      <span className="text-muted-foreground text-xs">=</span>
                      <input
                        id={key as string}
                        type="number"
                        step="0.001"
                        min="0"
                        value={params[key as keyof SimulationParams]}
                        onChange={(e) => handleChange(key as keyof SimulationParams, e.target.value)}
                        disabled={isRunning}
                        className={cn(
                          'w-20 px-2 py-1 rounded-md text-sm font-mono text-right',
                          'bg-background border border-border text-foreground',
                          'focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-all'
                        )}
                      />
                    </div>
                  </div>
                  {/* Row bottom: reaction notation */}
                  <p className="text-[10px] font-mono text-muted-foreground/55 pl-8 leading-relaxed">
                    {PARAM_DESCRIPTIONS[key as keyof SimulationParams]}
                  </p>
                </div>
              );
            })}
          </div>
        );
      })}

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Omega (Ω) — System Size */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
            <Maximize2 className="w-3.5 h-3.5 text-violet-400/70" />
            Системийн хэмжээ (Ω)
          </label>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded text-violet-400 bg-violet-400/10 border border-violet-400/20">
            Ω = {params.omega}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="range"
            min={1}
            max={100}
            step={1}
            value={params.omega}
            onChange={(e) => handleChange('omega', e.target.value)}
            disabled={isRunning}
            className="flex-1 h-1.5 cursor-pointer disabled:opacity-50"
            style={{ accentColor: '#a78bfa' }}
          />
          <input
            type="number"
            min={1}
            max={100}
            step={1}
            value={params.omega}
            onChange={(e) => handleChange('omega', e.target.value)}
            disabled={isRunning}
            className={cn(
              'w-14 px-2 py-1 rounded-md text-sm font-mono text-center',
              'bg-background border border-border text-foreground',
              'focus:outline-none focus:border-violet-400/50',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          />
        </div>

          <span className="text-[10px] font-mono text-muted-foreground/60 px-0.5">Ω=1 шуугиантай · Ω=10 жигд · Ω=100 тодорхойлогдсон хязгаар мөчлөг</span>
      </div>

      {/* Divider */}
      <div className="h-px bg-border" />
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-primary/60" />
            Симуляцийн тоо
          </label>
          <span className={cn(
            'text-xs font-mono font-bold px-2 py-0.5 rounded',
            isMulti
              ? 'text-primary bg-primary/10 border border-primary/20'
              : 'text-muted-foreground bg-secondary border border-border'
          )}>
            {isMulti ? `Олон × ${simCount}` : 'Нэг удаа'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="range"
            min={1}
            max={50}
            value={simCount}
            onChange={(e) => setSimCount(Number(e.target.value))}
            disabled={isRunning}
            className="flex-1 accent-primary h-1.5 cursor-pointer disabled:opacity-50"
          />
          <input
            type="number"
            min={1}
            max={50}
            value={simCount}
            onChange={(e) =>
              setSimCount(Math.min(50, Math.max(1, parseInt(e.target.value) || 1)))
            }
            disabled={isRunning}
            className={cn(
              'w-14 px-2 py-1 rounded-md text-sm font-mono text-center',
              'bg-background border border-border text-foreground',
              'focus:outline-none focus:border-primary/50 input-glow',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          />
        </div>

        {isMulti && (
          <p className="text-xs text-muted-foreground/70 font-mono">
            {simCount} стохастик зам нэгэн зэрэг харагдана
          </p>
        )}
      </div>

      {/* Run Button */}
      <button
        onClick={() => onRun(simCount)}
        disabled={isRunning}
        className={cn(
          'relative w-full py-3 rounded-lg font-semibold text-sm',
          'flex items-center justify-center gap-2',
          'transition-all duration-200',
          isRunning
            ? 'bg-primary/20 text-primary/60 cursor-not-allowed border border-primary/20'
            : 'bg-primary text-primary-foreground hover:bg-primary/90 glow-cyan-strong border border-primary/50'
        )}
      >
        {isRunning ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Симуляци явагдаж байна...
          </>
        ) : (
          <>
            <Play className="w-4 h-4 fill-current" />
            {isMulti ? `${simCount}× Ажиллуулах` : 'Симуляци ажиллуулах'}
          </>
        )}
      </button>

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Mode Toggle */}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-mono text-muted-foreground">Хөдөлгүүр</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onModeChange('browser')}
            className={cn(
              'flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-mono border transition-all',
              mode === 'browser'
                ? 'bg-primary/15 border-primary/40 text-primary'
                : 'bg-secondary/30 border-border text-muted-foreground hover:text-foreground hover:border-primary/20'
            )}
          >
            <Cpu className="w-3.5 h-3.5" />
            In-Browser
          </button>
          <button
            onClick={() => onModeChange('flask')}
            className={cn(
              'flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-mono border transition-all',
              mode === 'flask'
                ? 'bg-amber-400/10 border-amber-400/40 text-amber-400'
                : 'bg-secondary/30 border-border text-muted-foreground hover:text-foreground hover:border-amber-400/20'
            )}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Flask API
          </button>
        </div>
        {mode === 'flask' && (
          <p className="text-xs font-mono text-amber-400/70 px-2">
            127.0.0.1:5000/simulate — CORS шаардлагатай
          </p>
        )}
      </div>

      {/* Run count warning */}
      {runCount >= 50 && (
        <div className="text-xs text-amber-400/80 font-mono px-3 py-2 rounded-md bg-amber-400/5 border border-amber-400/20">
          ⚠ Дээд хязгаарт (50) хүрлээ. Шинэ ажиллуулахын өмнө арилгана уу.
        </div>
      )}
    </div>
  );
}
