import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { useAuth } from '../hooks/use-auth';
import Navbar from '../components/navbar';
import { Search, MapPin, TrendingUp, TrendingDown, Activity, LayoutGrid } from 'lucide-react';
import { Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const ZONE_COORDS = {
  'Tunis': [36.8065, 10.1815],
  'Ariana': [36.8625, 10.1956],
  'Ben Arous': [36.7530, 10.2282],
  'Manouba': [36.8100, 10.0983],
  'Nabeul': [36.4561, 10.7376],
  'Bizerte': [37.2744, 9.8739],
  'Béja': [36.7256, 9.1817],
  'Jendouba': [36.5011, 8.7757],
  'Kef': [36.1676, 8.7147],
  'Siliana': [36.0853, 9.3708],
  'Sousse': [35.8256, 10.6369],
  'Monastir': [35.7643, 10.8113],
  'Mahdia': [35.5047, 11.0622],
  'Sfax': [34.7406, 10.7603],
  'Kairouan': [35.6781, 10.0963],
  'Kasserine': [35.1672, 8.8365],
  'Sidi Bouzid': [35.0382, 9.4849],
  'Gabès': [33.8833, 10.0969],
  'Médenine': [33.3549, 10.5055],
  'Tataouine': [32.9211, 10.4509],
  'Gafsa': [34.4250, 8.7842],
  'Tozeur': [33.9197, 8.1335],
  'Kébili': [33.7042, 8.9689],
  'Zaghouan': [36.4029, 10.1421],
  'Lac': [36.8325, 10.2350],
  'Grand Tunis': [36.8190, 10.1658],
  'Banlieue Nord': [36.9000, 10.1800]
};

const STATUT_COLORS = {
  'CRITIQUE': '#DC2626',
  'VIGILANCE': '#D97706',
  'STABLE': '#16A34A',
  'EXCELLENT': '#0C4A6E'
};

export default function AgencesPage() {
  const { token } = useAuth();
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedAgency, setSelectedAgency] = useState(null);
  const [agencyDetails, setAgencyDetails] = useState(null);
  const [, setDetailsLoading] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) {
      setLoading(false);
      return;
    }

    const headers = { Authorization: `Bearer ${storedToken}` };

    const fetchAgencesData = async () => {
      const res = await fetch(`${API_URL}/stats/agencies/all`, { headers });
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      setAgencies(Array.isArray(data) ? data : []);

      // Summary is supplemental — load in parallel, don't block
      fetch(`${API_URL}/stats/agences/summary`, { headers })
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d) setSummary(d); })
        .catch(() => {});
    };

    fetchAgencesData()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredAgencies = useMemo(() => {
    return agencies.filter(a => {
      const matchFilter = filter === 'ALL' || a.statut_risque === filter;
      const matchSearch = a.name.toLowerCase().includes(search.toLowerCase());
      return matchFilter && matchSearch;
    });
  }, [agencies, filter, search]);

  const fetchAgencyDetails = async (id) => {
    setDetailsLoading(true);
    try {
      const res = await fetch(`${API_URL}/stats/agency/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setAgencyDetails(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleAgencySelect = (agency) => {
    setSelectedAgency(agency);
    fetchAgencyDetails(agency.id);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans selection:bg-[#00843D]/10">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-500">
        
        {/* HEADER & SEARCH */}
        <div className="flex flex-col md:flex-row gap-8 items-center justify-between">
          <div className="space-y-1 text-center md:text-left">
            <h1 className="text-3xl font-black tracking-tight text-[#0C4A6E]">Analyse des <span className="text-[#00843D]">Agences</span></h1>
            <p className="text-slate-400 text-xs uppercase tracking-widest font-black">Pilotage de la performance et gestion des risques</p>
          </div>

          <div className="relative w-full max-w-md group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#00843D] transition-colors" size={20} />
            <input
              type="text"
              placeholder="Rechercher une agence par nom..."
              className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-[#00843D]/50 focus:ring-4 focus:ring-[#00843D]/5 transition-all shadow-sm placeholder:text-slate-300 font-medium"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* KPI SUMMARY CARDS */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[
              { value: summary.nb_agences, label: 'Agences', sub: 'Réseau national', accent: '#0C4A6E' },
              { value: summary.nb_zones, label: 'Zones', sub: 'Couverture régionale', accent: '#00843D' },
              { value: `${summary.ressources_moy}M`, label: 'Ressources Moy.', sub: 'Moyenne par agence (TND)', accent: '#D97706' },
              { value: `${summary.ressources_max}M`, label: 'Ressources Max', sub: 'Meilleure agence (TND)', accent: '#0C4A6E' },
            ].map(card => (
              <div
                key={card.label}
                className="bg-white rounded-2xl p-5 border-l-4 shadow-md"
                style={{ borderLeftColor: card.accent }}
              >
                <p className="text-2xl font-black text-[#0C4A6E]">{card.value}</p>
                <p className="text-xs font-black text-slate-500 uppercase tracking-widest mt-1">{card.label}</p>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5">{card.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* MAP & FILTERS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* MAP CONTAINER */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex gap-2 flex-wrap bg-slate-100 p-1.5 rounded-2xl border border-slate-200/50 inline-flex">
              {['ALL', 'CRITIQUE', 'VIGILANCE', 'STABLE', 'EXCELLENT'].map(lvl => (
                <button
                  key={lvl}
                  onClick={() => setFilter(lvl)}
                  className={`px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
                    filter === lvl 
                      ? 'bg-white text-[#00843D] shadow-lg shadow-slate-200 border border-slate-100' 
                      : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'
                  }`}
                >
                  {lvl === 'ALL' ? 'Toutes' : lvl}
                </button>
              ))}
            </div>

            <div className="h-[550px] rounded-[2.5rem] overflow-hidden border border-slate-200 relative shadow-2xl bg-white">
              {loading && (
                <div className="absolute inset-0 z-[2000] bg-white/60 backdrop-blur-sm flex items-center justify-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#00843D] border-t-transparent"></div>
                </div>
              )}
              <MapContainer center={[33.8869, 9.5375]} zoom={7} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {filteredAgencies.map(agency => {
                  const pos = ZONE_COORDS[agency.zone] || [36.8065, 10.1815];
                  const color = STATUT_COLORS[agency.statut_risque] || '#16A34A';
                  return (
                    <CircleMarker
                      key={agency.id}
                      center={pos}
                      radius={12}
                      pathOptions={{ fillColor: color, color: 'white', weight: 3, fillOpacity: 0.9 }}
                    >
                      <Popup className="custom-popup">
                        <div className="p-4 space-y-3 min-w-[220px]">
                          <h3 className="font-black text-[#0C4A6E] text-xl leading-none">{agency.name}</h3>
                          <div className="flex items-center justify-between gap-4 py-2 border-y border-slate-50">
                            <span className="text-[10px] uppercase font-black text-slate-300">Statut:</span>
                            <span className="px-3 py-1 rounded-full text-[9px] font-black text-white" style={{ background: color }}>{agency.statut_risque}</span>
                          </div>
                          <button 
                            onClick={() => handleAgencySelect(agency)}
                            className="w-full bg-[#00843D] text-white text-[10px] font-black uppercase tracking-widest py-3 rounded-xl hover:brightness-110 transition-all shadow-lg shadow-[#00843D]/20"
                          >
                            DÉTAILS ANALYTIQUES
                          </button>
                        </div>
                      </Popup>
                    </CircleMarker>
                  );
                })}
              </MapContainer>

              {/* LEGEND */}
              <div className="absolute bottom-6 right-6 z-[1000] bg-white/90 backdrop-blur-md p-6 rounded-[2rem] border border-slate-100 space-y-3 shadow-2xl">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                  <LayoutGrid size={12} /> Légende Risque
                </p>
                {Object.entries(STATUT_COLORS).map(([lvl, color]) => (
                  <div key={lvl} className="flex items-center gap-3">
                    <div className="w-3.5 h-3.5 rounded-full shadow-inner border border-white" style={{ background: color }}></div>
                    <span className="text-xs font-black text-[#0C4A6E]/70 uppercase tracking-wider">{lvl}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* DETAIL CARD SECTION */}
          <div className="lg:col-span-1">
            {!selectedAgency ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white border-2 border-slate-100 border-dashed rounded-[3rem] min-h-[400px]">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <MapPin size={36} className="text-slate-200" />
                </div>
                <h3 className="text-[#0C4A6E] font-black text-lg">Sélectionnez une agence</h3>
                <p className="text-slate-400 text-sm mt-3 leading-relaxed">Utilisez la carte ou la recherche pour consulter les indicateurs de performance</p>
              </div>
            ) : (
              <div className="space-y-8">
                
                {/* AGENCY MAIN INFO */}
                <div className="bg-white border border-slate-100 p-8 rounded-[3rem] space-y-8 relative overflow-hidden group shadow-xl">
                  <div className="absolute -top-12 -right-12 w-40 h-40 bg-[#00843D]/5 rounded-full blur-3xl group-hover:bg-[#00843D]/10 transition-all duration-700"></div>
                  
                  <div className="flex justify-between items-start relative z-10">
                    <div className="space-y-2">
                      <h2 className="text-2xl font-black text-[#0C4A6E] leading-tight">{agencyDetails?.name}</h2>
                      <div className="flex items-center gap-2 text-slate-400 text-sm font-bold">
                        <MapPin size={16} className="text-[#00843D]" />
                        <span>Zone: {agencyDetails?.zone}</span>
                      </div>
                    </div>
                    <span 
                      className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-white shadow-xl"
                      style={{ background: STATUT_COLORS[agencyDetails?.risk?.status] || '#16A34A' }}
                    >
                      {agencyDetails?.risk?.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 relative z-10">
                    <div className="bg-slate-50 p-4 rounded-2xl text-center space-y-1 border border-slate-100 shadow-sm">
                      <p className="text-2xl font-black text-[#00843D]">{agencyDetails?.nb_clients}</p>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Clients</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl text-center space-y-1 border border-slate-100 shadow-sm">
                      <p className="text-2xl font-black text-[#0C4A6E]">{agencyDetails?.nb_comptes}</p>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Comptes</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl text-center space-y-1 border border-slate-100 shadow-sm">
                      <p className="text-2xl font-black text-[#0C4A6E]">{agencyDetails?.ressources_moy?.toFixed(1)}M</p>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Ress. TND</p>
                    </div>
                  </div>

                  {/* RISK SCORE SECTION */}
                  <div className="space-y-5 relative z-10">
                    <div className="flex justify-between items-end px-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Score Risque Global</p>
                      <p className="text-2xl font-black text-[#0C4A6E]">{agencyDetails?.risk?.score}<span className="text-slate-300 text-sm ml-1">/100</span></p>
                    </div>
                    <div className="h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-50 p-0.5">
                      <div 
                        className="h-full rounded-full transition-all duration-1000 shadow-lg"
                        style={{ 
                          width: `${agencyDetails?.risk?.score}%`, 
                          background: STATUT_COLORS[agencyDetails?.risk?.status] || '#16A34A'
                        }}
                      />
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                       {['MoM', 'Atteinte', 'Digital'].map((label) => {
                         const val = label === 'MoM' ? agencyDetails?.risk?.mom : label === 'Atteinte' ? agencyDetails?.risk?.atteinte : agencyDetails?.risk?.digital;
                         return (
                           <div key={label} className="bg-slate-50/50 p-3 rounded-xl text-center space-y-1 border border-slate-100">
                             <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{label}</p>
                             <p className="text-sm font-black text-[#0C4A6E]">{val}</p>
                           </div>
                         );
                       })}
                    </div>
                  </div>

                  {/* ML PROJECTIONS */}
                  {agencyDetails?.projection?.proj > 0 && (
                    <div className="pt-8 border-t border-slate-100 space-y-5 relative z-10">
                       <div className="flex items-center gap-2 text-[#00843D]">
                         <Activity size={20} />
                         <p className="text-[11px] font-black uppercase tracking-[0.2em]">Prévisions ML (6 mois)</p>
                       </div>
                       <div className="flex items-center justify-between p-6 bg-[#00843D]/5 border border-[#00843D]/10 rounded-[2rem]">
                         <div className="space-y-1">
                           <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Projection Ressources</p>
                           <div className="flex items-center gap-3">
                             <span className="text-xl font-black text-slate-400">{agencyDetails?.projection?.actuel}M</span>
                             <span className="text-slate-300 font-bold">→</span>
                             <span className="text-2xl font-black text-[#00843D]">{agencyDetails?.projection?.proj}M</span>
                           </div>
                         </div>
                         <div className={`flex flex-col items-end gap-1 font-black ${agencyDetails?.projection?.evol >= 0 ? 'text-[#00843D]' : 'text-red-500'}`}>
                           <div className="flex items-center gap-1">
                             {agencyDetails?.projection?.evol >= 0 ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
                             <span className="text-lg">{Math.abs(agencyDetails?.projection?.evol)}%</span>
                           </div>
                           <span className="text-[9px] uppercase tracking-widest opacity-50">Evolution</span>
                         </div>
                       </div>
                    </div>
                  )}

                  {/* HISTORY CHART */}
                  <div className="h-44 w-full pt-6 relative z-10">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-6">Tendance Ressources (12 mois)</p>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={agencyDetails?.history || []}>
                        <Line type="monotone" dataKey="current_resources" stroke="#00843D" strokeWidth={5} dot={false} activeDot={{ r: 6, fill: '#00843D', stroke: 'white', strokeWidth: 3 }} />
                        <Tooltip 
                          contentStyle={{ background: '#FFFFFF', border: 'none', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                          labelStyle={{ fontWeight: 'black', color: '#00843D' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                </div>

              </div>
            )}
          </div>
        </div>

      </main>
      
      <style>{`
        .custom-popup .leaflet-popup-content-wrapper {
          background: #FFFFFF;
          border-radius: 2rem;
          border: none;
          padding: 0;
          overflow: hidden;
          box-shadow: 0 30px 60px rgba(0,0,0,0.15);
        }
        .custom-popup .leaflet-popup-content {
          margin: 0;
        }
        .custom-popup .leaflet-popup-tip {
          background: #FFFFFF;
        }
        .leaflet-container {
          background: #F8FAFC !important;
          font-family: inherit;
        }
      `}</style>
    </div>
  );
}
