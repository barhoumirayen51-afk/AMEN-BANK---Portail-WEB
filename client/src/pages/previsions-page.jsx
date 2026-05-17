import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/use-auth';
import Navbar from '../components/navbar';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, ComposedChart
} from 'recharts';
import { TrendingUp, BarChart2, AlertCircle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

// Interpolate between two hex colors based on t ∈ [0,1]
function interpolateColor(hex1, hex2, t) {
  const parse = (h) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(hex1);
  const [r2, g2, b2] = parse(hex2);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${b})`;
}

const AVG_VALUE = 126;

function KpiCard({ value, label, sublabel, accent }) {
  return (
    <div className={`bg-white border-l-4 rounded-2xl p-6 shadow-md flex flex-col gap-1`} style={{ borderLeftColor: accent }}>
      <span className="text-3xl font-black text-[#0C4A6E]">{value}</span>
      <span className="text-xs font-black text-slate-500 uppercase tracking-widest">{label}</span>
      {sublabel && <span className="text-[10px] text-slate-400 font-medium">{sublabel}</span>}
    </div>
  );
}

const CustomTooltipLine = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const entry = payload[0]?.payload;
    const val = payload[0]?.value;
    return (
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-xl text-sm">
        <p className="font-black text-[#0C4A6E] mb-1">{entry?.label}</p>
        <p className="text-slate-600">
          <span className="font-bold">{val}</span>
          <span className="text-slate-400 ml-1">nouveaux comptes</span>
        </p>
      </div>
    );
  }
  return null;
};

const CustomTooltipBar = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const entry = payload[0]?.payload;
    return (
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-xl text-sm">
        <p className="font-black text-[#0C4A6E] mb-1">{entry?.label}</p>
        <p className="text-slate-600">
          <span className="font-bold">{entry?.valeur}</span>
          <span className="text-slate-400 ml-1">nouveaux comptes</span>
        </p>
      </div>
    );
  }
  return null;
};

export default function PrevisionsPage() {
  const { token } = useAuth();
  const [rawData, setRawData] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [validationData, setValidationData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeGalleryTab, setActiveGalleryTab] = useState('series');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setError(null);

    const headers = { Authorization: `Bearer ${token}` };

    Promise.all([
      fetch(`${API_URL}/previsions/comptes`, { headers }).then(r => {
        if (!r.ok) throw new Error(`Données non disponibles (${r.status})`);
        return r.json();
      }),
      fetch(`${API_URL}/previsions/metrics`, { headers }).then(r => r.json()),
      fetch(`${API_URL}/previsions/validation-2025`, { headers }).then(r => r.json()),
    ])
      .then(([data, m, v]) => {
        setRawData(data);
        setMetrics(m);
        setValidationData(v);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [token]);

  // Build unified chart dataset: one row per period with two nullable series
  const { combinedData, forecastData, boundaryLabel } = useMemo(() => {
    const combined = rawData.map(d => ({
      ...d,
      label: `${d.mois_nom} ${d.annee}`,
      historique: d.type === 'Historique' ? Number(d.valeur) : null,
      prevision: d.type === 'Prévision 2026' ? Number(d.valeur) : null,
    }));

    const forecast = rawData
      .filter(d => d.type === 'Prévision 2026')
      .map(d => ({ ...d, label: `${d.mois_nom} ${d.annee}` }));

    // Find the label of the first forecast point for the reference line
    const firstForecast = combined.find(d => d.prevision !== null);
    const boundary = firstForecast ? firstForecast.label : null;

    // Bar chart value range for color interpolation
    const vals = forecast.map(d => Number(d.valeur));
    const min = Math.min(...vals);
    const max = Math.max(...vals);

    const forecastColored = forecast.map(d => ({
      ...d,
      barColor: max > min
        ? interpolateColor('#FEE2E2', '#0C4A6E', (Number(d.valeur) - min) / (max - min))
        : '#0C4A6E',
    }));

    return { combinedData: combined, forecastData: forecastColored, boundaryLabel: boundary };
  }, [rawData]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans selection:bg-[#00843D]/10">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-10 animate-in fade-in duration-500">

        {/* HEADER */}
        <div className="space-y-1">
          <h1 className="text-3xl font-black tracking-tight text-[#0C4A6E]">
            Prévisions d&apos;<span className="text-[#00843D]">Activité 2026</span>
          </h1>
          <p className="text-slate-400 text-xs uppercase tracking-widest font-black">
            Analyse prospective — Amen Bank
          </p>
        </div>

        {/* KPI CARDS */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#00843D] border-t-transparent" />
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-center gap-4 text-red-700">
            <AlertCircle size={24} />
            <div>
              <p className="font-black">Données indisponibles</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              <KpiCard
                value={metrics?.prevision_moyenne}
                label="Moyenne / mois"
                sublabel="Nouveaux comptes 2026"
                accent="#0C4A6E"
              />
              <KpiCard
                value={metrics?.prevision_pic}
                label="Pic"
                sublabel={metrics?.mois_pic}
                accent="#00843D"
              />
              <KpiCard
                value={metrics?.prevision_creux}
                label="Creux"
                sublabel={metrics?.mois_creux}
                accent="#D97706"
              />
              <KpiCard
                value={metrics?.croissance_vs_2025}
                label="Croissance vs 2025"
                sublabel="Variation annuelle estimée"
                accent="#00843D"
              />
            </div>

            {/* MAIN LINE CHART */}
            <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-xl space-y-4">
              <div className="flex items-center gap-3">
                <TrendingUp size={22} className="text-[#00843D]" />
                <div>
                  <h2 className="text-lg font-black text-[#0C4A6E]">
                    Évolution et Projections des Ouvertures de Comptes
                  </h2>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                    2015 – 2026 · Historique &amp; Projections
                  </p>
                </div>
              </div>

              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={combinedData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis
                    dataKey="label"
                    interval={11}
                    tick={{ fontSize: 11, fill: '#94A3B8', fontWeight: 700 }}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#94A3B8', fontWeight: 700 }}
                    tickLine={false}
                    axisLine={false}
                    label={{
                      value: 'Nouveaux comptes',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 10,
                      style: { fontSize: 10, fill: '#94A3B8', fontWeight: 700 },
                    }}
                  />
                  <Tooltip content={<CustomTooltipLine />} />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    formatter={(value) => (
                      <span className="text-xs font-black text-slate-500">
                        {value === 'historique' ? 'Historique 2015-2025' : 'Projections 2026'}
                      </span>
                    )}
                  />
                  {boundaryLabel && (
                    <ReferenceLine
                      x={boundaryLabel}
                      stroke="#94A3B8"
                      strokeDasharray="6 4"
                      label={{
                        value: 'Début projections',
                        position: 'top',
                        fontSize: 10,
                        fill: '#94A3B8',
                        fontWeight: 700,
                      }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="historique"
                    name="historique"
                    stroke="#1F3864"
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls={false}
                    activeDot={{ r: 5, fill: '#1F3864', stroke: 'white', strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="prevision"
                    name="prevision"
                    stroke="#E24B4A"
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    dot={false}
                    connectNulls={false}
                    activeDot={{ r: 5, fill: '#E24B4A', stroke: 'white', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* BOTTOM ROW: BAR CHART + VALIDATION CHART */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

              {/* BAR CHART — 2026 monthly projections */}
              <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-xl space-y-4">
                <div className="flex items-center gap-3">
                  <BarChart2 size={20} className="text-[#0C4A6E]" />
                  <div>
                    <h3 className="text-base font-black text-[#0C4A6E]">Projections Mensuelles 2026</h3>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                      Ouvertures de comptes projetées
                    </p>
                  </div>
                </div>

                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={forecastData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="mois_nom"
                      tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }}
                      tickLine={false}
                      axisLine={{ stroke: '#E2E8F0' }}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<CustomTooltipBar />} />
                    <ReferenceLine
                      y={AVG_VALUE}
                      stroke="#D97706"
                      strokeDasharray="5 5"
                      label={{
                        value: `Moy. ${AVG_VALUE}`,
                        position: 'right',
                        fontSize: 10,
                        fill: '#D97706',
                        fontWeight: 700,
                      }}
                    />
                    <Bar dataKey="valeur" radius={[6, 6, 0, 0]}>
                      {forecastData.map((entry, index) => (
                        <Cell key={`bar-${index}`} fill={entry.barColor} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* VALIDATION CHART — Actual vs Predicted 2025 */}
              <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <AlertCircle size={20} className="text-[#00843D]" />
                    <div>
                      <h3 className="text-base font-black text-[#0C4A6E]">Validation du Modèle 2025</h3>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                        Performance Prédictive (Réel vs Prédit)
                      </p>
                    </div>
                  </div>
                  <div className="px-3 py-1 rounded-full bg-[#00843D]/10 text-[#00843D] text-[10px] font-black uppercase tracking-widest border border-[#00843D]/20">
                    Précision: 96.4%
                  </div>
                </div>

                <ResponsiveContainer width="100%" height={240}>
                  <ComposedChart data={validationData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="mois_nom"
                      tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }}
                      tickLine={false}
                      axisLine={{ stroke: '#E2E8F0' }}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ background: '#FFFFFF', border: 'none', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                      itemStyle={{ fontWeight: 'bold', fontSize: '11px' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{fontSize: '10px', fontWeight: 900, textTransform: 'uppercase'}} />
                    <Bar dataKey="reel" name="Réel" fill="#0C4A6E" radius={[4, 4, 0, 0]} barSize={20} />
                    <Line type="monotone" dataKey="predicted" name="Prédit" stroke="#00843D" strokeWidth={3} dot={{ r: 4, fill: '#00843D' }} />
                  </ComposedChart>
                </ResponsiveContainer>
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest text-center pt-2">
                  Validation du modèle sur l&apos;année 2025
                </p>
              </div>
            </div>

            {/* SECTION: GALERIE DE VISUALISATIONS DE MODÉLISATION */}
            <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <BarChart2 size={24} className="text-[#00843D]" />
                  <div>
                    <h2 className="text-xl font-black text-[#0C4A6E]">Galerie d&apos;Analyses &amp; Modélisations ML</h2>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                      Visualisations techniques issues de la modélisation prédictive
                    </p>
                  </div>
                </div>
              </div>

              {/* TABS */}
              <div className="flex flex-wrap gap-2 p-1.5 bg-slate-50 rounded-2xl border border-slate-100 w-fit">
                {[
                  { id: 'series', label: '📈 Séries Temporelles' },
                  { id: 'models', label: '🤖 Résultats Modèles' },
                  { id: 'perf', label: '🏆 Comparaison & Performance' }
                ].map(t => (
                  <button
                    key={t.id}
                    onClick={() => setActiveGalleryTab(t.id)}
                    className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      activeGalleryTab === t.id
                        ? 'bg-[#0C4A6E] text-white shadow-md'
                        : 'text-slate-400 hover:text-[#0C4A6E] hover:bg-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* IMAGES GRID */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {activeGalleryTab === 'series' && (
                  <>
                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Saisonnalité des Souscriptions</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/plot_saisonnalite.png" alt="Saisonnalité" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Profil saisonnier mensuel sur les données historiques.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Décomposition de la Série</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/decomposition_serie.png" alt="Décomposition" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Composantes de tendance, saisonnalité et résidus (STL).</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Test de Stationnarité (ADF)</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/adf_stationnarite.png" alt="Test ADF" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Vérification de la stationnarité via Augmented Dickey-Fuller.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Série Temporelle Différenciée</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/serie_differenciee.png" alt="Série Différenciée" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Transformation stationnaire par différenciation (d=1).</p>
                    </div>
                  </>
                )}

                {activeGalleryTab === 'models' && (
                  <>
                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Prévisions XGBoost 2026-2027</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/plot_comptes_2026_2027.png" alt="Comptes 2026-2027" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Horizons prédictifs à long terme pour les ouvertures de comptes.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Modèle Prédictif de Comptes</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/plot_comptes_previsions.png" alt="Comptes Prévisions" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Prévisions détaillées des souscriptions.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Courbe de Prévisions 2026</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/plot_previsions_2026.png" alt="Prévisions 2026" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Trajectoire finale modélisée pour l&apos;année en cours.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Souscriptions XGBoost</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/plot_xgb_souscriptions.png" alt="XGBoost Souscriptions" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Comportement modélisé par l&apos;algorithme XGBoost.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Résultats ARIMA</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/arima_results.png" alt="Résultats ARIMA" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Modélisation linéaire par processus autorégressif intégré.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Résultats SARIMA</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/sarima_results.png" alt="Résultats SARIMA" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Modélisation SARIMA prenant en compte la saisonnalité.</p>
                    </div>
                  </>
                )}

                {activeGalleryTab === 'perf' && (
                  <>
                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">XGBoost vs Baseline</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/plot_xgboost_vs_baseline.png" alt="XGBoost vs Baseline" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Comparatif de performance par rapport aux modèles basiques.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Validation XGBoost 2025</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/xgboost_validation.png" alt="Validation XGBoost" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Résultats du backtesting sur les données de test 2025.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Comparaison Générale des Modèles</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/comparaison_modeles.png" alt="Comparaison Modèles" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Métriques d&apos;erreur comparées (MAE, RMSE, R²).</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
                      <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Importance des Variables (Feature Importance)</p>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                        <img src="/ml/feature_importance.png" alt="Feature Importance" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">Impact de chaque variable explicative sur le modèle XGBoost.</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* METHODOLOGY CARD */}
            <div className="bg-[#0C4A6E]/5 border border-[#0C4A6E]/10 rounded-[2.5rem] p-8">
              <h3 className="text-sm font-black text-[#0C4A6E] uppercase tracking-widest mb-3">
                Méthodologie
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                Les projections sont basées sur <strong>10 années de données historiques (2015–2025)</strong> et
                intègrent les effets saisonniers propres au marché bancaire tunisien (Ramadan, période
                estivale). La précision a été validée sur l&apos;ensemble de l&apos;année 2025.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
