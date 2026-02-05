
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { 
  Activity, Zap, Compass, Cpu, AlertTriangle, Info, Satellite, CloudRain, Waves, Brain, ShieldAlert
} from 'lucide-react';
import { getAlgorithmAnalysis } from './services/geminiService';
import { PhysicsEngine, Point, PhysicsMetrics } from './engine/physics';

export default function App() {
  const [analysis, setAnalysis] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'map' | 'algorithm' | 'analytics'>('map');
  const [showField, setShowField] = useState(true);
  
  // Environment State
  const [rain, setRain] = useState(10);
  const [temp, setTemp] = useState(38);
  const [drought, setDrought] = useState(0.4);
  const [humidity, setHumidity] = useState(40);
  const [conflictPoints] = useState<Point[]>([{ x: 0.6, y: 0.6 }]);

  const engine = useMemo(() => new PhysicsEngine(60, 40), []);
  
  const fieldData = useMemo(() => {
    return engine.generateField(rain, temp, drought, humidity, conflictPoints);
  }, [rain, temp, drought, humidity, conflictPoints, engine]);

  const simulation = useMemo(() => {
    const start = { x: 0.1, y: 0.8 };
    const end = { x: 0.8, y: 0.2 };
    
    // 1. Solve Ideal Path (The Lagrangian Global Minimum)
    const ideal = engine.solveLagrangianPath(start, end);
    const idealStats = engine.computePhysics(ideal);
    
    // 2. Simulate Observed Path (Actual Cattle Movement with stress)
    const observed = ideal.map((p, i) => {
      // Force deviation near conflict
      const distConflict = Math.sqrt(Math.pow(p.x - 0.6, 2) + Math.pow(p.y - 0.6, 2));
      const force = distConflict < 0.3 ? (0.3 - distConflict) * 1.5 : 0;
      return { 
        x: p.x + (i > 10 && i < 30 ? force + (Math.random() - 0.5) * 0.1 : 0),
        y: p.y + (i > 10 && i < 30 ? force * 0.5 + (Math.random() - 0.5) * 0.1 : 0)
      };
    });
    const observedStats = engine.computePhysics(observed);

    // 3. Decision Metrics
    const actionDelta = Math.abs(observedStats.s - idealStats.s);
    const naturalness = Math.max(0, Math.min(100, 100 - (actionDelta * 15)));

    return { ideal, observed, idealStats, observedStats, naturalness, actionDelta };
  }, [fieldData, engine]);

  // Transform physics data for charting
  const pathChartData = useMemo(() => {
    return simulation.observedStats.t.map((t, i) => ({
      step: i,
      kinetic: t,
      potential: simulation.observedStats.v[i],
      lagrangian: simulation.observedStats.l[i]
    }));
  }, [simulation]);

  const runAnalysis = async () => {
    setLoading(true);
    try {
      const result = await getAlgorithmAnalysis(`
        Lagrangian Summary:
        - Total Action (S_ideal): ${simulation.idealStats.s.toFixed(2)}
        - Total Action (S_observed): ${simulation.observedStats.s.toFixed(2)}
        - Naturalness: ${simulation.naturalness.toFixed(1)}%
        - Environmental Factors: Rain ${rain}mm, Temp ${temp}C.
        - Decision: Is this a conflict displacement?
      `);
      setAnalysis(result || 'Analysis error.');
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { runAnalysis(); }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-200 font-sans selection:bg-emerald-500/30">
      {/* Sidebar */}
      <aside className="w-80 border-r border-slate-800 bg-slate-900/40 backdrop-blur-2xl flex flex-col">
        <div className="p-8 border-b border-slate-800">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-emerald-500 p-2 rounded-xl shadow-lg shadow-emerald-500/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-black text-lg tracking-tighter leading-none italic uppercase">CattleWatch</h1>
              <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest mt-1 opacity-80">Lagrangian AI Node</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-6 space-y-6 overflow-y-auto custom-scrollbar">
          <div className="space-y-1">
            <NavItem active={activeTab === 'map'} icon={<Compass />} label="Physics Map" onClick={() => setActiveTab('map')} />
            <NavItem active={activeTab === 'analytics'} icon={<Activity />} label="Energy Spectrum" onClick={() => setActiveTab('analytics')} />
            <NavItem active={activeTab === 'algorithm'} icon={<Cpu />} label="Kernel Spec" onClick={() => setActiveTab('algorithm')} />
          </div>

          <div className="pt-6 space-y-6">
            <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] px-4">Scalar Field Constants</p>
            
            <div className="space-y-6 px-4">
              <ControlSlider label="Rainfall (CHIRPS)" value={rain} min={0} max={100} onChange={setRain} unit="mm" color="blue" />
              <ControlSlider label="Humidity Index" value={humidity} min={0} max={100} onChange={setHumidity} unit="%" color="cyan" />
              <ControlSlider label="LST Temperature" value={temp} min={15} max={65} onChange={setTemp} unit="°C" color="orange" />
              <ControlSlider label="Drought Stress" value={drought} min={0} max={1} step={0.1} onChange={setDrought} unit="idx" color="rose" />
            </div>

            <div className="pt-4 border-t border-slate-800/50 px-4">
              <LayerToggle label="Visualize Potential (V)" active={showField} onChange={setShowField} />
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-slate-950">
        <header className="h-20 border-b border-slate-800/30 bg-slate-900/20 backdrop-blur-md flex items-center justify-between px-10">
          <div className="flex flex-col">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Least Action Decision Engine</h2>
            <p className="text-lg font-black text-slate-100 tracking-tight">Sudan Physics-Informed Anomaly Monitor</p>
          </div>
          <div className="flex items-center gap-4">
            <div className={`px-4 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-widest transition-all ${simulation.naturalness > 70 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'}`}>
              System Status: {simulation.naturalness > 70 ? 'NOMINAL' : 'ANOMALY DETECTED'}
            </div>
            <button onClick={runAnalysis} className="px-5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-lg hover:shadow-emerald-500/5">
              Sync AI Brain
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar space-y-10">
          {activeTab === 'map' && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
              <div className="lg:col-span-3 h-[620px] bg-slate-900 rounded-[3.5rem] border border-slate-800/50 overflow-hidden relative shadow-2xl group">
                <MapCanvas 
                  field={fieldData} 
                  paths={{ ideal: simulation.ideal, observed: simulation.observed }} 
                  showField={showField} 
                  gridSize={engine.gridSize} 
                />
                <div className="absolute top-8 left-8 bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700/50 shadow-xl pointer-events-none">
                   <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Legend</p>
                   <div className="space-y-2">
                     <div className="flex items-center gap-3"><div className="w-3 h-0.5 bg-emerald-500 border-dashed border-emerald-500"></div> <span className="text-[10px] text-slate-400">Action Minimum (S_min)</span></div>
                     <div className="flex items-center gap-3"><div className="w-3 h-1 bg-rose-500 rounded-full shadow-lg shadow-rose-500/50"></div> <span className="text-[10px] text-slate-400">Observed Migration (Actual)</span></div>
                   </div>
                </div>
              </div>
              
              <div className="space-y-6">
                <div className="bg-slate-900/60 border border-slate-800 p-8 rounded-[2.5rem] space-y-8 shadow-2xl ring-1 ring-slate-800">
                  <h3 className="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-3">
                    <Brain className="w-4 h-4" /> Lagrangian Verdict
                  </h3>
                  <div className="space-y-6">
                    <MetricMini label="Ideal Action (S)" value={`${simulation.idealStats.s.toFixed(2)}`} />
                    <MetricMini label="Actual Action (S')" value={`${simulation.observedStats.s.toFixed(2)}`} />
                    <div className="pt-2">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Naturalness Index</span>
                        <span className={`text-sm font-black ${simulation.naturalness < 70 ? 'text-rose-500' : 'text-emerald-500'}`}>{simulation.naturalness.toFixed(0)}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full transition-all duration-1000 ${simulation.naturalness < 70 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${simulation.naturalness}%` }}></div>
                      </div>
                    </div>
                  </div>
                  <div className="pt-6 border-t border-slate-800/50">
                    <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
                      <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <p className="text-[10px] text-slate-400 leading-relaxed font-medium italic">
                        The herd is violating the physical energy barrier near the conflict peak. Movement cost exceeds resource gain threshold by {simulation.actionDelta.toFixed(1)} units.
                      </p>
                    </div>
                  </div>
                </div>
                
                {simulation.naturalness < 70 && (
                  <div className="bg-rose-500/5 border border-rose-500/20 p-6 rounded-[2rem] shadow-xl ring-1 ring-rose-500/10">
                    <div className="flex items-center gap-3 mb-3 text-rose-500">
                      <ShieldAlert className="w-5 h-5 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Decision Verdict</span>
                    </div>
                    <p className="text-[11px] text-slate-300 font-semibold uppercase leading-tight">Forced Displacement: High Certainty</p>
                    <p className="text-[10px] text-slate-500 mt-2">Physical entropy suggests non-resource driven propulsion.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 gap-10">
               <div className="bg-slate-900/40 border border-slate-800 p-10 rounded-[3rem] shadow-2xl">
                  <div className="flex justify-between items-center mb-10">
                    <h3 className="text-xl font-black flex items-center gap-3"><Waves className="text-emerald-500" /> Energy Spectrum Analysis (L = T - V)</h3>
                    <div className="flex gap-6">
                       <LegendToggle color="#10b981" label="Kinetic (T)" />
                       <LegendToggle color="#f59e0b" label="Potential (V)" />
                       <LegendToggle color="#3b82f6" label="Lagrangian (L)" />
                    </div>
                  </div>
                  <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={pathChartData}>
                        <defs>
                          <linearGradient id="colorT" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                          <linearGradient id="colorV" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f59e0b" stopOpacity={0.1}/><stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/></linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
                        <XAxis dataKey="step" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                        <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '16px', fontSize: '12px'}} />
                        <Area type="monotone" dataKey="kinetic" stroke="#10b981" fill="url(#colorT)" strokeWidth={3} />
                        <Area type="monotone" dataKey="potential" stroke="#f59e0b" fill="url(#colorV)" strokeWidth={3} />
                        <Line type="monotone" dataKey="lagrangian" stroke="#3b82f6" strokeWidth={3} dot={false} strokeDasharray="4 4" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'algorithm' && (
            <div className="max-w-5xl mx-auto space-y-10">
              <div className="bg-emerald-500/[0.02] border border-emerald-500/10 p-16 rounded-[4.5rem] relative overflow-hidden shadow-2xl">
                 <Brain className="absolute top-10 right-10 w-64 h-64 opacity-[0.03]" />
                 <h2 className="text-4xl font-black text-emerald-400 mb-10 tracking-tighter uppercase italic">Lagrangian Inference Engine</h2>
                 <div className="prose prose-invert max-w-none text-slate-400 leading-relaxed whitespace-pre-wrap text-lg font-medium tracking-wide">
                    {loading ? (
                      <div className="flex flex-col items-center gap-6 py-20">
                        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-xl font-black animate-pulse uppercase tracking-widest text-emerald-500">Processing Least Action Derivations...</span>
                      </div>
                    ) : analysis}
                 </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function MapCanvas({ field, paths, showField, gridSize }: any) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Draw V Field
    if (showField) {
      const cellW = w / gridSize.cols;
      const cellH = h / gridSize.rows;
      for (let r = 0; r < gridSize.rows; r++) {
        for (let c = 0; c < gridSize.cols; c++) {
          const v = field[r][c];
          // Visual: Red (Repellor) -> Black (Neutral) -> Green (Attractor)
          const rColor = Math.max(0, Math.floor(v * 200 - 100));
          const gColor = Math.max(0, Math.floor((1.5 - v) * 150 - 50));
          const bColor = Math.max(0, Math.floor((1 - v) * 150));
          ctx.fillStyle = `rgba(${rColor}, ${gColor}, ${bColor}, 0.5)`;
          ctx.fillRect(c * cellW, r * cellH, cellW + 1, cellH + 1);
        }
      }
    }

    // 2. Ideal Path
    ctx.beginPath();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    paths.ideal.forEach((p: Point, i: number) => {
      if (i === 0) ctx.moveTo(p.x * w, p.y * h);
      else ctx.lineTo(p.x * w, p.y * h);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Observed Path (Glow effect)
    ctx.beginPath();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 5;
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'rgba(244, 63, 94, 0.6)';
    ctx.lineCap = 'round';
    paths.observed.forEach((p: Point, i: number) => {
      if (i === 0) ctx.moveTo(p.x * w, p.y * h);
      else ctx.lineTo(p.x * w, p.y * h);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 4. Critical Entities
    const drawEnt = (p: Point, color: string, label: string, glow: string) => {
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 10, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowBlur = 15;
      ctx.shadowColor = glow;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'white';
      ctx.font = '900 11px Inter';
      ctx.fillText(label, p.x * w + 16, p.y * h + 4);
    };

    drawEnt({ x: 0.1, y: 0.8 }, '#3b82f6', 'MIGRATION START', '#3b82f6aa');
    drawEnt({ x: 0.8, y: 0.2 }, '#10b981', 'IOM RESOURCE NODE', '#10b981aa');
    drawEnt({ x: 0.6, y: 0.6 }, '#f43f5e', 'CONFLICT VECTOR', '#f43f5eaa');

  }, [field, paths, showField, gridSize]);

  return <canvas ref={canvasRef} width={1000} height={600} className="w-full h-full cursor-crosshair" />;
}

function NavItem({ active, icon, label, onClick }: any) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-300 ${active ? 'bg-emerald-500 text-white shadow-2xl shadow-emerald-500/30 translate-x-1' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'}`}>
      {React.cloneElement(icon, { className: "w-5 h-5" })}
      <span className="font-black text-[11px] uppercase tracking-widest">{label}</span>
    </button>
  );
}

function ControlSlider({ label, value, min, max, step = 1, onChange, unit, color }: any) {
  const accent = {
    blue: 'accent-blue-500', cyan: 'accent-cyan-500', orange: 'accent-orange-500', rose: 'accent-rose-500'
  }[color as string] || 'accent-emerald-500';

  return (
    <div className="space-y-3 group">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-black text-slate-500 group-hover:text-slate-400 uppercase tracking-widest transition-colors">{label}</span>
        <span className="text-[11px] font-black text-emerald-400 tabular-nums">{value}{unit}</span>
      </div>
      <input 
        type="range" min={min} max={max} step={step} value={value} 
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer ${accent} transition-all opacity-80 group-hover:opacity-100`}
      />
    </div>
  );
}

function LayerToggle({ label, active, onChange }: any) {
  return (
    <div className="flex items-center justify-between cursor-pointer group px-1" onClick={() => onChange(!active)}>
      <span className="text-[10px] font-black text-slate-500 group-hover:text-slate-300 uppercase tracking-widest transition-colors">{label}</span>
      <div className={`w-10 h-5 rounded-full relative transition-all duration-300 ${active ? 'bg-emerald-500 shadow-lg shadow-emerald-500/20' : 'bg-slate-800'}`}>
        <div className={`absolute top-1 w-3 h-3 rounded-full bg-white shadow-sm transition-all duration-300 ${active ? 'left-6' : 'left-1'}`}></div>
      </div>
    </div>
  );
}

function LegendToggle({ color, label }: any) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-3 h-3 rounded-full shadow-sm" style={{backgroundColor: color}}></div>
      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{label}</span>
    </div>
  );
}

function MetricMini({ label, value, status }: any) {
  return (
    <div className="flex justify-between items-center group">
      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-slate-400 transition-colors">{label}</span>
      <span className={`text-xs font-black tracking-tight ${status === 'warning' ? 'text-rose-500' : 'text-slate-100'}`}>{value}</span>
    </div>
  );
}
