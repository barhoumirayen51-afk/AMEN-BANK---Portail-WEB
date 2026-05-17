import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/use-auth';
import Navbar from '../components/navbar';
import { 
  BrainCircuit, TrendingUp, Info, AlertCircle, FileBarChart, 
  Target, Activity, ShieldCheck, Download, Filter, ChevronRight,
  TrendingDown, Zap, Calendar, Users, PieChart
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Legend, PieChart as RechartsPieChart, Pie, Cell
} from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function MLPage() {
  const { token } = useAuth();
  
  // Data states
  const [previsions, setPrevisions] = useState([]);
  const [segmentation, setSegmentation] = useState({ distribution: [], profils: [] });
  const [recommandations, setRecommandations] = useState([]);
  const [metrics, setMetrics] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [prevRes, segRes, recRes, metRes] = await Promise.all([
        fetch(`${API_URL}/ml/previsions`, { headers }),
        fetch(`${API_URL}/ml/segmentation`, { headers }),
        fetch(`${API_URL}/ml/recommandations`, { headers }),
        fetch(`${API_URL}/ml/metrics`, { headers })
      ]);

      if (!prevRes.ok || !segRes.ok || !recRes.ok || !metRes.ok) throw new Error("API Error");

      setPrevisions(await prevRes.json());
      setSegmentation(await segRes.json());
      setRecommandations(await recRes.json());
      setMetrics(await metRes.json());
      setError(false);
    } catch (err) {
      setError(true);
      console.error("ML Data Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const comptesData = useMemo(() => {
    if (!previsions || previsions.length === 0) return [];
    const groups = {};
    previsions.forEach(item => {
      const key = item.periode;
      if (!groups[key]) {
        groups[key] = { 
          periode: item.periode, 
          mois_nom: item.mois_nom,
          Historique: null,
          "Prévision 2026": null
        };
      }
      groups[key][item.type] = item.valeur;
    });
    return Object.values(groups).sort((a, b) => a.periode.localeCompare(b.periode));
  }, [previsions]);

  const SEGMENT_COLORS = {
    'Client VIP': '#0C4A6E',
    'Client Actif': '#00843D',
    'Client Épargne': '#D97706',
    'Client Inactif': '#DC2626'
  };

  const getPrioriteBorder = (priorite) => {
    switch(priorite) {
      case 'HAUTE': return 'border-l-4 border-l-[#DC2626]';
      case 'MOYENNE': return 'border-l-4 border-l-[#D97706]';
      case 'SURVEILLANCE': return 'border-l-4 border-l-[#00843D]';
      default: return 'border-l-4 border-l-slate-300';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] flex flex-col">
        <Navbar />
        <div className="flex-grow flex flex-col items-center justify-center space-y-4">
           <div className="w-12 h-12 border-4 border-[#0C4A6E] border-t-transparent rounded-full animate-spin"></div>
           <p className="text-[#0C4A6E] font-black text-xs uppercase tracking-widest">Chargement des données ML...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#0C4A6E] font-sans selection:bg-[#00843D]/10 overflow-y-auto pb-20">
      <Navbar />

      <main className="max-w-[1400px] mx-auto px-6 py-10 space-y-12 animate-in fade-in duration-1000">
        
        {/* HEADER SECTION */}
        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-gradient-to-br from-[#00843D]/5 to-[#0C4A6E]/5 rounded-full blur-[100px] pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-4 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0C4A6E]/10 text-[#0C4A6E] text-[10px] font-black uppercase tracking-[0.2em] border border-[#0C4A6E]/20">
                <BrainCircuit size={16} />
                Analyse Prédictive ML
              </div>
              <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#0C4A6E] leading-tight">
                XGBoost Forecasting <span className="text-[#00843D]">+</span> K-Means Clustering
              </h1>
            </div>
          </div>
        </div>

        {/* SECTION 1 — Métriques ML (4 KPI cards) */}
        {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-500 text-center group">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">XGBoost</p>
             <p className="text-3xl font-black text-[#00843D] tracking-tighter group-hover:scale-110 transition-transform">R²={metrics.xgboost.r2}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-500 text-center group">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">XGBoost</p>
             <p className="text-3xl font-black text-[#0C4A6E] tracking-tighter group-hover:scale-110 transition-transform">MAE={metrics.xgboost.mae}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-500 text-center group">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">KMeans</p>
             <p className="text-3xl font-black text-[#D97706] tracking-tighter group-hover:scale-110 transition-transform">K={metrics.kmeans.k}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-500 text-center group">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Segmentés</p>
             <p className="text-3xl font-black text-[#DC2626] tracking-tighter group-hover:scale-110 transition-transform">10K clients</p>
          </div>
        </div>
        )}

        {/* SECTION 2 — Prévisions XGBoost 2026 */}
        <div className="bg-white border border-slate-200 rounded-[3rem] p-10 shadow-xl space-y-8 relative overflow-hidden">
           <div className="flex items-center gap-4 border-b border-slate-100 pb-6 relative z-10">
              <div className="w-2 h-8 bg-[#00843D] rounded-full shadow-[0_0_15px_#00843D]" />
              <h2 className="text-2xl font-black text-[#0C4A6E]">Prévisions Nouveaux Comptes 2026</h2>
           </div>

           <div className="w-full h-[400px] relative z-10">
              {error || comptesData.length === 0 ? (
                <div className="w-full h-full rounded-2xl overflow-hidden flex items-center justify-center">
                  <p className="text-slate-400">Données indisponibles.</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comptesData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="mois_nom" angle={-45} textAnchor="end" height={80} interval={5} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <RechartsTooltip contentStyle={{ background: '#FFFFFF', border: 'none', borderRadius: '16px', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }} />
                    <Legend verticalAlign="top" height={36} wrapperStyle={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '10px' }}/>
                    <Line name="Historique" type="monotone" dataKey="Historique" stroke="#1F3864" strokeWidth={4} dot={false} connectNulls />
                    <Line name="Prévision 2026" type="monotone" dataKey="Prévision 2026" stroke="#E24B4A" strokeWidth={3} strokeDasharray="8 5" dot={{ r: 4 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              )}
           </div>

           <div className="pt-8 flex flex-col gap-8">
             <div className="rounded-3xl overflow-hidden border border-slate-100 shadow-md">
                <img src="/ml/plot_previsions_2026.png" alt="Prévisions Comptes 2026" className="w-full h-auto" />
             </div>
             <div>
                <div className="rounded-3xl overflow-hidden border border-slate-100 shadow-md">
                   <img src="/ml/xgboost_validation.png" alt="XGBoost Validation" className="w-full h-auto" />
                </div>
                <p className="text-center text-slate-500 text-sm mt-3 font-semibold">XGBoost vs Baseline — Test 2025</p>
             </div>
           </div>
        </div>

        {/* SECTION 3 — Segmentation Clients K-Means */}
        <div className="bg-white border border-slate-200 rounded-[3rem] p-10 shadow-xl space-y-8 relative">
           <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
              <div className="w-2 h-8 bg-[#0C4A6E] rounded-full shadow-[0_0_15px_#0C4A6E]" />
              <h2 className="text-2xl font-black text-[#0C4A6E]">Segmentation Clients — K-Means K=4</h2>
           </div>

           <div className="flex flex-col lg:flex-row gap-10">
              {/* LEFT: Donut chart */}
              <div className="w-full lg:w-[40%] flex flex-col items-center justify-center">
                 <div className="h-[300px] w-full">
                    {segmentation.distribution.length > 0 && (
                      <ResponsiveContainer width="100%" height="100%">
                         <RechartsPieChart>
                            <Pie
                               data={segmentation.distribution}
                               innerRadius={80}
                               outerRadius={110}
                               paddingAngle={5}
                               dataKey="nb_clients"
                            >
                               {segmentation.distribution.map((entry, index) => (
                                 <Cell key={`cell-${index}`} fill={SEGMENT_COLORS[entry.segment] || '#cccccc'} />
                               ))}
                            </Pie>
                            <RechartsTooltip />
                            <Legend />
                         </RechartsPieChart>
                      </ResponsiveContainer>
                    )}
                 </div>
              </div>

              {/* RIGHT: 4 segment cards */}
              <div className="w-full lg:w-[60%] grid grid-cols-1 md:grid-cols-2 gap-4">
                 {segmentation.profils.map((profil, idx) => (
                    <div key={idx} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 hover:shadow-lg transition-all">
                       <div className="flex justify-between items-center mb-4">
                          <h3 className="font-black text-lg" style={{ color: SEGMENT_COLORS[profil.segment] }}>{profil.segment}</h3>
                          <span className="text-xs font-bold px-3 py-1 bg-white rounded-full text-slate-600 shadow-sm">
                             {profil.pct_clients}% ({profil.nb_clients})
                          </span>
                       </div>
                       <div className="space-y-2 text-sm text-[#0C4A6E] font-medium">
                          <div className="flex justify-between">
                             <span className="text-slate-500">Revenu moyen:</span>
                             <span>{Number(profil.revenu).toFixed(0)} TND</span>
                          </div>
                          <div className="flex justify-between">
                             <span className="text-slate-500">Score digital:</span>
                             <span>{Number(profil.score_digital).toFixed(1)}/10</span>
                          </div>
                          <div className="flex justify-between">
                             <span className="text-slate-500">Produits max:</span>
                             <span>{Number(profil.nb_produits).toFixed(1)}</span>
                          </div>
                       </div>
                    </div>
                 ))}
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8">
              <div>
                 <div className="rounded-3xl overflow-hidden border border-slate-100 shadow-md bg-white">
                    <img src="/ml/kmeans_visualisation.png" alt="K-Means Visualisation" className="w-full h-auto object-contain" />
                 </div>
                 <p className="text-center text-slate-500 text-sm mt-3 font-semibold">PCA Scatter + Heatmap normalisée</p>
              </div>
              <div>
                 <div className="rounded-3xl overflow-hidden border border-slate-100 shadow-md bg-white">
                    <img src="/ml/elbow_silhouette.png" alt="Elbow Silhouette" className="w-full h-auto object-contain" />
                 </div>
                 <p className="text-center text-slate-500 text-sm mt-3 font-semibold">Elbow Method + Silhouette Score → K=4 optimal</p>
              </div>
           </div>
        </div>

        {/* SECTION 4 — Recommandations Commerciales */}
        <div className="bg-white border border-slate-200 rounded-[3rem] p-10 shadow-xl space-y-8">
           <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
              <div className="w-2 h-8 bg-[#D97706] rounded-full shadow-[0_0_15px_#D97706]" />
              <h2 className="text-2xl font-black text-[#0C4A6E]">Recommandations par Segment</h2>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {recommandations.map((rec, idx) => (
                 <div key={idx} className={`p-6 bg-slate-50 rounded-3xl shadow-sm hover:shadow-md transition-all ${getPrioriteBorder(rec.priorite)}`}>
                    <div className="flex justify-between items-start mb-4">
                       <div>
                          <h3 className="font-black text-xl text-[#0C4A6E]">{rec.segment}</h3>
                          <p className="text-xs font-bold text-slate-500 mt-1">{rec.nb_clients} clients ({rec.pct_clients}%)</p>
                       </div>
                       <div className="flex flex-col gap-2 items-end">
                          <span className="text-[10px] font-black px-3 py-1 rounded-full bg-white shadow-sm border border-slate-100 tracking-wider">
                             PR: {rec.priorite}
                          </span>
                          <span className="text-[10px] font-black px-3 py-1 rounded-full bg-white shadow-sm border border-slate-100 text-red-600 tracking-wider">
                             RSQ: {rec.risque}
                          </span>
                       </div>
                    </div>
                    <p className="text-sm italic text-slate-600 mb-4">{rec.description}</p>
                    <ul className="space-y-2">
                       {rec.actions.map((act, i) => (
                          <li key={i} className="text-sm text-[#0C4A6E] font-medium flex gap-2 items-start">
                             <span className="text-[#00843D] mt-1">•</span>
                             <span>{act}</span>
                          </li>
                       ))}
                    </ul>
                 </div>
              ))}
           </div>
        </div>

        {/* SECTION 5 — Méthodologie */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                 <BrainCircuit className="text-[#00843D]" size={24} />
                 <h3 className="font-black text-xl text-[#0C4A6E]">XGBoost</h3>
              </div>
              <ul className="space-y-4">
                 {[
                    "Algorithme: XGBoost",
                    "Données: 132 mois (2015-2025)",
                    "Train: Jan 2015 → Déc 2024 (120 mois)",
                    "Test: Jan 2025 → Déc 2025 (12 mois)",
                    "Prévision: Jan → Déc 2026 (12 mois)",
                    "Features: 6 variables"
                 ].map((item, i) => (
                    <li key={i} className="text-sm font-bold text-slate-600 flex items-center gap-3">
                       <div className="w-1.5 h-1.5 rounded-full bg-[#00843D]" />
                       {item}
                    </li>
                 ))}
              </ul>
           </div>
           
           <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                 <PieChart className="text-[#0C4A6E]" size={24} />
                 <h3 className="font-black text-xl text-[#0C4A6E]">K-Means</h3>
              </div>
              <ul className="space-y-4">
                 {[
                    "Algorithme: K-Means Clustering",
                    "Clients analysés: 10 000",
                    "Features: 6 variables comportementales",
                    "Méthode choix K: Elbow + Silhouette",
                    "K optimal: 4 segments",
                    "Silhouette Score: 0.1695"
                 ].map((item, i) => (
                    <li key={i} className="text-sm font-bold text-slate-600 flex items-center gap-3">
                       <div className="w-1.5 h-1.5 rounded-full bg-[#0C4A6E]" />
                       {item}
                    </li>
                 ))}
              </ul>
           </div>
        </div>

      </main>

      <footer className="max-w-[1400px] mx-auto px-6 py-12 text-center opacity-30 select-none border-t border-slate-200/50 mt-10">
         <p className="text-[10px] font-black tracking-[0.5em] text-[#0C4A6E] uppercase">Amen Bank Analytique — Prospective 2026</p>
      </footer>
    </div>
  );
}
