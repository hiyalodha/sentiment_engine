import React, { useState, useRef, useCallback } from "react";
import { analyzeText } from "./api";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  Radar, RadarChart, PolarGrid, PolarAngleAxis,
} from "recharts";
import {
  Brain, Zap, Target, BarChart3, Activity, Shield,
  TrendingUp, AlertCircle, CheckCircle, MinusCircle,
  History, Upload, X, FileText, ChevronRight, Trash2,
} from "lucide-react";

/* ─── constants ──────────────────────────────────────────────── */
const SENTIMENT_CONFIG = {
  Positive: { color: "#22c55e", bg: "from-emerald-600 to-teal-700",   icon: CheckCircle,  glow: "#22c55e33", badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  Negative: { color: "#f43f5e", bg: "from-rose-600    to-pink-700",   icon: AlertCircle,  glow: "#f43f5e33", badge: "bg-rose-500/15    text-rose-400    border-rose-500/30"    },
  Neutral:  { color: "#f59e0b", bg: "from-amber-500   to-orange-600", icon: MinusCircle,  glow: "#f59e0b33", badge: "bg-amber-500/15   text-amber-400   border-amber-500/30"   },
};
const BAR_COLORS  = ["#22c55e", "#6366f1", "#f43f5e"];
const RADAR_COLOR = "#818cf8";
const MAX_HISTORY = 20;

/* ─── helpers ────────────────────────────────────────────────── */
const Card = ({ children, className = "" }) => (
  <div className={`bg-slate-900/60 backdrop-blur border border-slate-800/80 rounded-3xl ${className}`}>
    {children}
  </div>
);

const SectionTitle = ({ icon: Icon, children, action }) => (
  <div className="flex items-center justify-between mb-4">
    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
      {Icon && <Icon size={13} className="text-indigo-400" />}
      {children}
    </p>
    {action}
  </div>
);

const DarkTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 shadow-xl">
      {label && <p className="text-slate-400 mb-1">{label}</p>}
      <p>{payload[0]?.value?.toFixed ? payload[0].value.toFixed(1) : payload[0].value}%</p>
    </div>
  );
};

const SentimentDot = ({ sentiment }) => {
  const colors = { Positive: "bg-emerald-500", Negative: "bg-rose-500", Neutral: "bg-amber-500" };
  return <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${colors[sentiment] ?? "bg-slate-500"}`} />;
};

/* ═══════════════════════════════════════════════════════════════
   MAIN APP
═══════════════════════════════════════════════════════════════ */
export default function App() {
  const [input, setInput]             = useState("");
  const [data, setData]               = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState(null);
  const [history, setHistory]         = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [dragOver, setDragOver]       = useState(false);
  const [fileInfo, setFileInfo]       = useState(null);
  const fileInputRef                  = useRef(null);

  /* ── file reading ─────────────────────────────────────────── */
  const readFile = useCallback((file) => {
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    const allowed = ["txt", "csv", "md", "log", "json"];
    if (!allowed.includes(ext)) {
      setError(`Unsupported file ".${ext}". Allowed: .txt .csv .md .json .log`);
      return;
    }
    setError(null);
    setFileInfo({ name: file.name, size: (file.size / 1024).toFixed(1) });
    const reader = new FileReader();
    reader.onload = (e) => setInput(e.target.result.slice(0, 5000));
    reader.readAsText(file);
  }, []);

  const handleFileChange = (e) => readFile(e.target.files[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    readFile(e.dataTransfer.files[0]);
  };

  const clearFile = () => {
    setFileInfo(null);
    setInput("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  /* ── analysis ─────────────────────────────────────────────── */
  const handleAnalyze = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    const result = await analyzeText(input);
    if (!result) {
      setError("Could not reach the backend. Make sure FastAPI is running on port 8000.");
    } else {
      setData(result);
      setHistory((prev) => [
        {
          id: Date.now(),
          snippet: input.slice(0, 80).trim() + (input.length > 80 ? "…" : ""),
          result,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          fileName: fileInfo?.name ?? null,
        },
        ...prev.slice(0, MAX_HISTORY - 1),
      ]);
    }
    setLoading(false);
  };

  const loadFromHistory = (entry) => {
    setData(entry.result);
    setShowHistory(false);
  };

  const cfg           = data ? SENTIMENT_CONFIG[data.sentiment] ?? SENTIMENT_CONFIG.Neutral : null;
  const SentimentIcon = cfg?.icon;

  /* ── render ───────────────────────────────────────────────── */
  return (
    <div
      className="min-h-screen bg-[#030712] text-slate-300 font-sans selection:bg-indigo-500/30 overflow-x-hidden"
      style={{ fontFamily: "'DM Mono', 'Fira Code', monospace" }}
    >
      {/* ambient glows */}
      <div className="fixed top-[-15%] left-[-5%]  w-[45%] h-[45%] rounded-full blur-[160px] bg-indigo-700/10 pointer-events-none" />
      <div className="fixed bottom-[-15%] right-[-5%] w-[45%] h-[45%] rounded-full blur-[160px] bg-violet-700/10 pointer-events-none" />

      {/* ══ HISTORY SIDEBAR ══════════════════════════════════════ */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex">
          {/* backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowHistory(false)}
          />
          {/* panel slides in from right */}
          <div className="relative ml-auto w-full max-w-sm bg-slate-950 border-l border-slate-800 h-full flex flex-col shadow-2xl">
            {/* panel header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-2">
                <History size={15} className="text-indigo-400" />
                <span className="text-xs font-black text-white uppercase tracking-widest">History</span>
                {history.length > 0 && (
                  <span className="text-[10px] bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-full font-black">
                    {history.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {history.length > 0 && (
                  <button
                    onClick={() => setHistory([])}
                    className="text-[10px] text-slate-600 hover:text-rose-400 transition-colors font-black uppercase tracking-widest flex items-center gap-1"
                  >
                    <Trash2 size={11} /> Clear all
                  </button>
                )}
                <button onClick={() => setShowHistory(false)} className="text-slate-600 hover:text-white transition-colors">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* panel list */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center gap-3 text-slate-700">
                  <History size={36} className="opacity-20" />
                  <p className="text-xs font-black uppercase tracking-widest">No analyses yet</p>
                  <p className="text-[10px] text-slate-800">Run your first analysis to see it here</p>
                </div>
              ) : (
                history.map((entry) => {
                  const ec = SENTIMENT_CONFIG[entry.result.sentiment] ?? SENTIMENT_CONFIG.Neutral;
                  return (
                    <button
                      key={entry.id}
                      onClick={() => loadFromHistory(entry)}
                      className="w-full text-left bg-slate-900/60 hover:bg-slate-800/60 border border-slate-800 hover:border-slate-700 rounded-2xl px-4 py-3 transition-all group"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <SentimentDot sentiment={entry.result.sentiment} />
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border ${ec.badge}`}>
                            {entry.result.sentiment}
                          </span>
                          <span className="text-[10px] text-slate-600 font-bold">
                            {(entry.result.confidence * 100).toFixed(0)}%
                          </span>
                          {entry.fileName && (
                            <span className="text-[10px] text-indigo-500 font-bold flex items-center gap-1">
                              <FileText size={10} /> {entry.fileName}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                          <span className="text-[10px] text-slate-600">{entry.timestamp}</span>
                          <ChevronRight size={12} className="text-slate-700 group-hover:text-indigo-400 transition-colors" />
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2 mt-1">{entry.snippet}</p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══ PAGE CONTENT ════════════════════════════════════════ */}
      <div className="max-w-[1400px] mx-auto px-6 py-10 relative z-10">

        {/* ── HEADER ────────────────────────────────────────────── */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-12">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-xl shadow-indigo-500/30">
              <Brain className="text-white w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white leading-none tracking-tighter">
                SENTIMENT<span className="text-indigo-400">ENGINE</span>
              </h1>
              <p className="text-[10px] uppercase tracking-[0.25em] text-slate-600 mt-1 flex items-center gap-1">
                <Shield size={10} /> Hybrid NLP Intelligence Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* History button */}
            <button
              onClick={() => setShowHistory(true)}
              className="relative flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-400 hover:text-indigo-400 transition-all text-xs font-black uppercase tracking-widest"
            >
              <History size={14} /> History
              {history.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-indigo-600 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                  {history.length > 9 ? "9+" : history.length}
                </span>
              )}
            </button>

            {/* Live metrics */}
            {data && (
              <div className="flex gap-3">
                <div className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-center min-w-[90px]">
                  <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Latency</p>
                  <p className="text-indigo-400 font-black text-sm mt-0.5">{data.latency}</p>
                </div>
                <div className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-center min-w-[90px]">
                  <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Compound</p>
                  <p className="text-slate-200 font-black text-sm mt-0.5">{data.compound}</p>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* ── MAIN GRID ─────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* LEFT COLUMN */}
          <div className="lg:col-span-7 space-y-6">

            <Card className="p-8">
              <SectionTitle
                icon={Activity}
                action={
                  <button
                    onClick={() => { setInput(""); setData(null); setError(null); clearFile(); }}
                    className="text-[10px] text-slate-600 hover:text-indigo-400 font-black uppercase tracking-widest transition-colors"
                  >
                    Clear
                  </button>
                }
              >
                Data Stream
              </SectionTitle>

              {/* ── File Upload Zone ── */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`mb-4 border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
                  dragOver ? "border-indigo-500 bg-indigo-500/5" : "border-slate-800 hover:border-slate-700"
                }`}
                onClick={() => !fileInfo && fileInputRef.current?.click()}
              >
                {fileInfo ? (
                  <div className="flex items-center justify-between px-5 py-3">
                    <div className="flex items-center gap-3">
                      <FileText size={16} className="text-indigo-400 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-black text-slate-300">{fileInfo.name}</p>
                        <p className="text-[10px] text-slate-600">{fileInfo.size} KB · text loaded into editor</p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); clearFile(); }}
                      className="text-slate-600 hover:text-rose-400 transition-colors p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-3 px-5 py-4 text-slate-600 hover:text-slate-400 transition-colors">
                    <Upload size={15} />
                    <span className="text-[11px] font-black uppercase tracking-widest">
                      Drop file or click to upload
                    </span>
                    <span className="text-[10px] text-slate-700 font-bold">.txt .csv .md .json .log</span>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,.md,.log,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              <textarea
                className="w-full h-48 bg-slate-950/60 text-slate-200 text-base leading-relaxed p-5 rounded-2xl border border-slate-800 focus:border-indigo-500/60 focus:outline-none resize-none placeholder:text-slate-700 transition-colors"
                placeholder="Paste customer reviews, tweets, survey responses, or any text…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />

              <div className="flex justify-end mt-2 mb-4">
                <span className="text-[10px] text-slate-600 font-bold">{input.length} chars</span>
              </div>

              <button
                onClick={handleAnalyze}
                disabled={loading || !input.trim()}
                className="w-full py-4 rounded-2xl font-black uppercase tracking-[0.15em] text-sm transition-all duration-200
                           bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-600/20
                           disabled:opacity-25 disabled:cursor-not-allowed active:scale-[0.98]
                           flex items-center justify-center gap-3"
              >
                {loading
                  ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Decrypting…</>
                  : <><Zap size={18} /> Analyze Intelligence</>
                }
              </button>

              {error && (
                <p className="mt-4 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3 font-bold">
                  {error}
                </p>
              )}
            </Card>

            {/* Signals + Aspects */}
            {data && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6">
                  <SectionTitle icon={Target}>High-Impact Signals</SectionTitle>
                  {data.signals.length > 0 ? (
                    <div className="space-y-2">
                      {data.signals.map((s, i) => (
                        <div key={i} className="flex items-center justify-between bg-slate-950/60 border border-white/5 rounded-xl px-4 py-2.5">
                          <span className="text-slate-300 text-sm italic">"{s.word}"</span>
                          <span className={`text-[11px] font-black px-2 py-0.5 rounded-lg border ${
                            s.impact > 0 ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                          }`}>
                            {s.impact > 0 ? "+" : ""}{s.impact.toFixed(3)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-xs italic">No strong signal words found.</p>
                  )}
                </Card>

                <Card className="p-6">
                  <SectionTitle icon={BarChart3}>Aspect Sentiment</SectionTitle>
                  {data.aspects.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {data.aspects.map((a, i) => (
                        <div key={i} className={`px-3 py-2 rounded-xl text-[11px] font-black uppercase border ${
                          a.sentiment === "Positive"
                            ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/5"
                            : "border-rose-500/30 text-rose-400 bg-rose-500/5"
                        }`}>
                          {a.sentiment === "Positive" ? "✓" : "✗"} {a.term}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-xs italic mt-2">
                      No business aspects detected (quality, price, service, delivery, design).
                    </p>
                  )}
                </Card>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="lg:col-span-5 space-y-6">
            {data ? (
              <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">

                {/* Verdict */}
                <div
                  className={`bg-gradient-to-br ${cfg.bg} p-8 rounded-3xl shadow-2xl relative overflow-hidden`}
                  style={{ boxShadow: `0 25px 60px ${cfg.glow}` }}
                >
                  <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/60 mb-2">Core Verdict</p>
                      <h2 className="text-6xl font-black text-white tracking-tighter leading-none">
                        {data.sentiment.toUpperCase()}
                      </h2>
                    </div>
                    {SentimentIcon && <SentimentIcon size={64} className="text-white/30" />}
                  </div>
                  <div className="mt-2">
                    <div className="flex justify-between text-[11px] font-black text-white/60 mb-2">
                      <span>{data.subjectivity} Analysis</span>
                      <span>{(data.confidence * 100).toFixed(0)}% Confidence</span>
                    </div>
                    <div className="w-full bg-black/20 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-white/80 rounded-full transition-all duration-1000 ease-out"
                        style={{ width: `${data.confidence * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Polarity Bar Chart */}
                <Card className="p-6 h-[240px]">
                  <SectionTitle icon={TrendingUp}>Polarity Distribution (%)</SectionTitle>
                  <ResponsiveContainer width="100%" height="80%">
                    <BarChart data={data.raw_scores} margin={{ top: 0, right: 4, left: -24, bottom: 0 }}>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11, fontWeight: "bold" }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: "#334155", fontSize: 10 }} domain={[0, 100]} />
                      <Tooltip content={<DarkTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                      <Bar dataKey="value" radius={[8, 8, 4, 4]} barSize={36}>
                        {data.raw_scores.map((_, index) => (
                          <Cell key={index} fill={BAR_COLORS[index]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Card>

                {/* Emotion Radar */}
                <Card className="p-6 h-[280px]">
                  <SectionTitle icon={Activity}>Emotional Spectrum</SectionTitle>
                  <ResponsiveContainer width="100%" height="90%">
                    <RadarChart data={data.emotions} outerRadius="70%">
                      <PolarGrid stroke="#1e293b" strokeDasharray="3 3" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: "#64748b", fontSize: 10, fontWeight: "bold" }} />
                      <Radar
                        name="Intensity"
                        dataKey="A"
                        stroke={RADAR_COLOR}
                        fill={RADAR_COLOR}
                        fillOpacity={0.35}
                        strokeWidth={2}
                        dot={{ fill: RADAR_COLOR, r: 3 }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </Card>

              </div>
            ) : (
              <div className="min-h-[560px] border-2 border-dashed border-slate-800 rounded-3xl flex flex-col items-center justify-center p-12 text-center">
                <div className="w-20 h-20 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-6 shadow-xl">
                  <Activity className="text-slate-700 animate-pulse" size={36} />
                </div>
                <h3 className="text-lg font-black text-slate-500 mb-2 tracking-tight">Neural Link Inactive</h3>
                <p className="text-sm text-slate-700 leading-relaxed max-w-[220px]">
                  Feed text to the engine to generate a full sentiment intelligence report.
                </p>
                <div className="mt-8 flex flex-col gap-2 text-[10px] text-slate-700 font-bold uppercase tracking-widest">
                  <span>✦ Sentiment + Confidence</span>
                  <span>✦ Emotional Spectrum</span>
                  <span>✦ Polarity Distribution</span>
                  <span>✦ Aspect-Based Analysis</span>
                  <span>✦ High-Impact Signals</span>
                  <span>✦ Real-Time Latency</span>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}