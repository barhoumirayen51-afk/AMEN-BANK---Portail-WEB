import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/use-auth';
import Navbar from '../components/navbar';
import {
  Search, User, CreditCard, PieChart, Activity, ChevronLeft, ChevronRight,
  Eye, Briefcase, MapPin, DollarSign, Shield, Smartphone, Users, ChevronDown,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

// ─── segment config ────────────────────────────────────────────────────────
const SEGMENT_CONFIG = {
  'Client VIP': {
    emoji: '💎',
    border: '#0C4A6E',
    bg: '#EFF6FF',
    badge: 'bg-[#0C4A6E] text-white',
    light: 'bg-[#EFF6FF] border-[#0C4A6E]',
  },
  'Client Actif': {
    emoji: '⚡',
    border: '#00843D',
    bg: '#F0FDF4',
    badge: 'bg-[#00843D] text-white',
    light: 'bg-[#F0FDF4] border-[#00843D]',
  },
  'Client Épargne': {
    emoji: '🏦',
    border: '#D97706',
    bg: '#FFFBEB',
    badge: 'bg-[#D97706] text-white',
    light: 'bg-[#FFFBEB] border-[#D97706]',
  },
  'Client Inactif': {
    emoji: '💤',
    border: '#DC2626',
    bg: '#FFF1F2',
    badge: 'bg-[#DC2626] text-white',
    light: 'bg-[#FFF1F2] border-[#DC2626]',
  },
};

function segmentBadge(seg) {
  const cfg = SEGMENT_CONFIG[seg];
  if (!cfg) return (
    <span className="px-3 py-1 rounded-lg bg-[#0C4A6E]/5 text-[#0C4A6E] text-[10px] font-black uppercase tracking-wider border border-[#0C4A6E]/10">
      {seg || '—'}
    </span>
  );
  return (
    <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${cfg.badge}`}>
      {cfg.emoji} {seg}
    </span>
  );
}

const FILTERS = [
  { label: 'Tous les clients', value: '' },
  { label: '💎 VIP', value: 'Client VIP' },
  { label: '⚡ Actif', value: 'Client Actif' },
  { label: '🏦 Épargne', value: 'Client Épargne' },
  { label: '💤 Inactif', value: 'Client Inactif' },
];

export default function ClientsPage() {
  const { token } = useAuth();

  // ─── existing list state ────────────────────────────────────────────────
  const [clients, setClients] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchId, setSearchId] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // ─── new segmentation state ─────────────────────────────────────────────
  const [segmentProfiles, setSegmentProfiles] = useState([]);
  const [activeFilter, setActiveFilter] = useState('');
  const [mlProfile, setMlProfile] = useState(null);
  const [recommandations, setRecommandations] = useState(null);
  const [mlLoading, setMlLoading] = useState(false);

  // ─── fetch segment profiles once ────────────────────────────────────────
  useEffect(() => {
    if (!token) return;
    fetch(`${API_URL}/clients/segments`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : [])
      .then(data => setSegmentProfiles(data))
      .catch(() => {});
  }, [token]);

  // ─── fetch paged clients (with optional segment filter) ─────────────────
  const fetchClients = (p, seg = activeFilter) => {
    setLoading(true);
    const qs = seg ? `&segment=${encodeURIComponent(seg)}` : '';
    fetch(`${API_URL}/clients/list?page=${p}&limit=10${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        setClients(data.clients || []);
        setTotal(data.total || 0);
        setTotalPages(data.pages || 1);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchClients(page, activeFilter);
  }, [page, token, activeFilter]);

  // reset to page 1 when filter changes
  const handleFilterChange = (val) => {
    setActiveFilter(val);
    setPage(1);
    setSelectedClient(null);
  };

  // ─── fetch client details (DWH) ─────────────────────────────────────────
  const fetchClientDetails = async (id) => {
    setDetailsLoading(true);
    setMlProfile(null);
    setRecommandations(null);
    try {
      const res = await fetch(`${API_URL}/stats/client/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Client non trouvé');
      const data = await res.json();
      setSelectedClient(data);
      // Fetch ML profile in parallel
      fetchMlProfile(id, data.segment);
    } catch (err) {
      alert(err.message);
    } finally {
      setDetailsLoading(false);
    }
  };

  // ─── fetch ML profile + recommandations ─────────────────────────────────
  const fetchMlProfile = async (customerId, dwhSegment) => {
    setMlLoading(true);
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const mlRes = await fetch(`${API_URL}/clients/segment/${customerId}`, { headers });
      if (mlRes.ok) {
        const ml = await mlRes.json();
        // API returns null when CSV is missing or client not found
        if (ml) {
          setMlProfile(ml);
          const seg = ml.segment || dwhSegment;
          if (seg) {
            const recRes = await fetch(
              `${API_URL}/clients/recommandations/${encodeURIComponent(seg)}`,
              { headers },
            );
            if (recRes.ok) setRecommandations(await recRes.json());
          }
        } else if (dwhSegment) {
          // No ML profile but DWH segment available — still fetch recommandations
          const recRes = await fetch(
            `${API_URL}/clients/recommandations/${encodeURIComponent(dwhSegment)}`,
            { headers },
          );
          if (recRes.ok) setRecommandations(await recRes.json());
        }
      }
    } catch (_) {
      // ML data is supplemental — silently ignore errors
    } finally {
      setMlLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchId) fetchClientDetails(searchId);
  };

  // ─── derive display segment (prefer ML) ─────────────────────────────────
  const displaySegment = mlProfile?.segment || selectedClient?.segment;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans selection:bg-[#00843D]/10">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-500">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row gap-8 items-center justify-between">
          <div className="space-y-1 text-center md:text-left">
            <h1 className="text-3xl font-black tracking-tight text-[#0C4A6E]">
              Portefeuille &amp; <span className="text-[#00843D]">Segments Clients</span>
            </h1>
            <p className="text-slate-400 text-xs uppercase tracking-widest font-black">
              Comportement bancaire et profils clients
            </p>
          </div>

          <form onSubmit={handleSearch} className="relative w-full max-w-md group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#00843D] transition-colors" size={20} />
            <input
              type="text"
              placeholder="Entrez l'ID client (ex: C00001)..."
              className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-40 outline-none focus:border-[#00843D]/50 focus:ring-4 focus:ring-[#00843D]/5 transition-all shadow-sm placeholder:text-slate-300 font-medium"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#00843D] text-white text-[10px] font-black uppercase tracking-widest px-6 py-3 rounded-xl hover:brightness-110 transition-all shadow-lg shadow-[#00843D]/20"
            >
              RECHERCHER
            </button>
          </form>
        </div>

        {/* ── SECTION A — Segment KPI cards ──────────────────────────────── */}
        {segmentProfiles.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {segmentProfiles.map((prof) => {
              const cfg = SEGMENT_CONFIG[prof.segment] || {};
              return (
                <div
                  key={prof.segment}
                  className="rounded-2xl p-5 border-2 shadow-md cursor-pointer transition-all hover:shadow-xl"
                  style={{ borderColor: cfg.border, background: cfg.bg }}
                  onClick={() => handleFilterChange(prof.segment)}
                >
                  <p className="text-2xl mb-1">{cfg.emoji}</p>
                  <p className="text-2xl font-black text-[#0C4A6E]">
                    {prof.nb_clients?.toLocaleString('fr-FR')}
                  </p>
                  <p className="text-xs font-black text-slate-600 mt-0.5">{prof.segment}</p>
                  <p className="text-[10px] text-slate-400 font-bold mt-1">
                    {typeof prof.pct_clients === 'number'
                      ? prof.pct_clients.toFixed(1)
                      : prof.pct_clients}%
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

          {/* ── TABLE SECTION ─────────────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-5">

            {/* ── SECTION B — Filter buttons ───────────────────────────────── */}
            <div className="flex gap-2 flex-wrap bg-slate-100 p-1.5 rounded-2xl border border-slate-200/50 inline-flex">
              {FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => handleFilterChange(f.value)}
                  className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
                    activeFilter === f.value
                      ? 'bg-white text-[#0C4A6E] shadow-lg border border-slate-100'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* ── SECTION C — Table ─────────────────────────────────────────── */}
            <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-xl">
              <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-lg font-black text-[#0C4A6E] flex items-center gap-2">
                  <Users size={20} className="text-[#00843D]" />
                  Base Clientèle
                </h2>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-white px-3 py-1 rounded-full border border-slate-100">
                  {total.toLocaleString('fr-FR')} Clients
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/30">
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Client</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Profil</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Agence</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Risque</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {loading ? (
                      <tr>
                        <td colSpan="5" className="px-8 py-24 text-center">
                          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-[#00843D] border-t-transparent" />
                        </td>
                      </tr>
                    ) : !loading && clients.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-8 py-16 text-center">
                          <p className="text-slate-400 font-black text-sm">
                            {activeFilter
                              ? `Aucun client trouvé pour le segment « ${activeFilter} »`
                              : 'Aucun client trouvé'}
                          </p>
                          {activeFilter && (
                            <p className="text-slate-300 text-xs mt-1">
                              Les noms de segments doivent correspondre exactement à ceux de la base de données.
                            </p>
                          )}
                        </td>
                      </tr>
                    ) : clients.map(client => (
                      <tr key={client.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-[#00843D]/5 flex items-center justify-center text-[#00843D] font-black text-sm border border-[#00843D]/10">
                              {client.full_name?.charAt(0)}
                            </div>
                            <div>
                              <p className="font-black text-[#0C4A6E] text-sm">{client.full_name}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{client.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          {segmentBadge(client.segment)}
                        </td>
                        <td className="px-8 py-5">
                          <p className="text-xs font-bold text-slate-500">{client.agency_name}</p>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${
                            client.risk === 'Elevé' ? 'bg-red-50 text-red-500'
                            : client.risk === 'Moyen' ? 'bg-orange-50 text-orange-500'
                            : 'bg-green-50 text-green-600'
                          }`}>
                            {client.risk}
                          </span>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <button
                            onClick={() => fetchClientDetails(client.id)}
                            className="p-3 rounded-xl bg-slate-50 text-slate-400 hover:bg-[#00843D] hover:text-white transition-all shadow-sm hover:shadow-lg group-hover:scale-105"
                          >
                            <Eye size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}
              <div className="p-6 flex items-center justify-between border-t border-slate-50 bg-slate-50/30">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                  Page <span className="text-[#0C4A6E] font-black">{page}</span> / {totalPages}
                </p>
                <div className="flex gap-3">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-[#00843D] hover:border-[#00843D] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage(p => p + 1)}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-[#00843D] hover:border-[#00843D] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── DETAIL CARD SECTION ────────────────────────────────────────── */}
          <div className="lg:col-span-1">
            {!selectedClient ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white border-2 border-slate-100 border-dashed rounded-[3rem] min-h-[500px]">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <User size={36} className="text-slate-200" />
                </div>
                <h3 className="text-[#0C4A6E] font-black text-lg">Profil Analytique</h3>
                <p className="text-slate-400 text-sm mt-3 leading-relaxed">
                  Sélectionnez un client dans la liste pour consulter ses données financières
                </p>
              </div>
            ) : detailsLoading ? (
              <div className="h-full flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#00843D] border-t-transparent" />
              </div>
            ) : (
              <div className="space-y-6">

                {/* CLIENT MAIN INFO */}
                <div className="bg-white border border-slate-100 p-8 rounded-[3rem] space-y-8 relative overflow-hidden group shadow-xl">
                  <div className="absolute -top-12 -right-12 w-40 h-40 bg-[#0C4A6E]/5 rounded-full blur-3xl group-hover:bg-[#0C4A6E]/10 transition-all duration-700" />

                  <div className="flex justify-between items-start relative z-10">
                    <div className="flex items-center gap-5">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00843D] to-[#16A34A] flex items-center justify-center text-white text-3xl font-black shadow-xl shadow-[#00843D]/20">
                        {selectedClient.full_name?.charAt(0)}
                      </div>
                      <div className="space-y-1">
                        <h2 className="text-2xl font-black text-[#0C4A6E] leading-tight">{selectedClient.full_name}</h2>
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{selectedClient.id}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 relative z-10">
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2 shadow-inner">
                      <div className="flex items-center gap-2 text-slate-400">
                        <Shield size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Risque</span>
                      </div>
                      <p className={`text-xl font-black ${selectedClient.risk === 'Elevé' ? 'text-red-500' : 'text-[#00843D]'}`}>
                        {selectedClient.risk}
                      </p>
                    </div>
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2 shadow-inner">
                      <div className="flex items-center gap-2 text-slate-400">
                        <Smartphone size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Score Digital</span>
                      </div>
                      <p className="text-xl font-black text-[#00843D]">
                        {selectedClient.score}<span className="text-slate-300 text-sm ml-1">/100</span>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 relative z-10 px-1">
                    <div className="flex items-center justify-between text-sm py-3 border-b border-slate-50">
                      <span className="text-slate-400 font-bold flex items-center gap-2"><MapPin size={16} /> Agence</span>
                      <span className="font-black text-[#0C4A6E]">{selectedClient.agency_name}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm py-3 border-b border-slate-50">
                      <span className="text-slate-400 font-bold flex items-center gap-2"><DollarSign size={16} /> Revenu</span>
                      <span className="font-black text-[#0C4A6E]">{selectedClient.income?.toLocaleString('fr-FR')} TND</span>
                    </div>
                    <div className="flex items-center justify-between text-sm py-3">
                      <span className="text-slate-400 font-bold flex items-center gap-2"><PieChart size={16} /> Segment</span>
                      {segmentBadge(selectedClient.segment)}
                    </div>
                  </div>

                  {/* ACCOUNTS */}
                  <div className="space-y-5 pt-4 relative z-10">
                    <div className="flex items-center gap-2 text-[#00843D]">
                      <CreditCard size={18} />
                      <p className="text-[11px] font-black uppercase tracking-[0.2em]">Comptes Détenus</p>
                    </div>
                    <div className="space-y-3">
                      {selectedClient.accounts?.map(acc => (
                        <div key={acc.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:bg-white hover:shadow-lg transition-all duration-300">
                          <div className="space-y-1">
                            <p className="text-xs font-black text-[#0C4A6E]">{acc.type}</p>
                            <p className="text-[9px] text-slate-300 font-bold">{acc.id}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-black text-[#0C4A6E]">{acc.balance.toLocaleString('fr-FR')} <span className="text-[10px] font-bold text-slate-300 ml-1">{acc.currency}</span></p>
                            <span className="text-[9px] font-black text-green-500 uppercase tracking-widest">{acc.state}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* TRANSACTIONS */}
                  <div className="space-y-5 pt-4 relative z-10">
                    <div className="flex items-center gap-2 text-[#0C4A6E]">
                      <Activity size={18} />
                      <p className="text-[11px] font-black uppercase tracking-[0.2em]">Flux Financiers</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-inner">
                        <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1">Nb Trans.</p>
                        <p className="text-xl font-black text-[#0C4A6E]">{selectedClient.transactions?.nb}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-inner">
                        <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1">Vol. Total</p>
                        <p className="text-xl font-black text-[#0C4A6E]">{selectedClient.transactions?.total.toLocaleString('fr-FR')} <span className="text-[10px] text-slate-300 ml-0.5">TND</span></p>
                      </div>
                    </div>
                  </div>

                  {/* SUBSCRIPTIONS */}
                  <div className="space-y-5 pt-4 relative z-10">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Briefcase size={18} />
                      <p className="text-[11px] font-black uppercase tracking-[0.2em]">Produits Souscrits</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedClient.subscriptions?.map((sub, i) => (
                        <div key={i} className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 text-[10px] font-black text-[#0C4A6E] uppercase tracking-wider hover:bg-[#00843D] hover:text-white hover:border-[#00843D] transition-all cursor-default shadow-sm">
                          {sub.produit} <span className="opacity-40 ml-1">({new Date(sub.activation_date).getFullYear()})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── SECTION D — ML Profil Client ─────────────────────────── */}
                {mlLoading ? (
                  <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0C4A6E] border-t-transparent" />
                  </div>
                ) : mlProfile && (
                  <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 space-y-6 shadow-xl">

                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-black text-[#0C4A6E] uppercase tracking-[0.2em]">
                        Profil Client
                      </p>
                      {segmentBadge(displaySegment)}
                    </div>

                    {/* ML metrics */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between py-3 border-b border-slate-50 text-sm">
                        <span className="text-slate-400 font-bold">Vol. transactions</span>
                        <span className="font-black text-[#0C4A6E]">
                          {mlProfile.montant_transactions?.toLocaleString('fr-FR')} TND
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-3 border-b border-slate-50 text-sm">
                        <span className="text-slate-400 font-bold">Nb produits souscrits</span>
                        <span className="font-black text-[#0C4A6E]">{mlProfile.nb_produits}</span>
                      </div>
                      <div className="flex items-center justify-between py-3 text-sm">
                        <span className="text-slate-400 font-bold">Score engagement</span>
                        <span className="font-black text-[#0C4A6E]">
                          {Math.round(mlProfile.score_digital)}<span className="text-slate-300 text-xs ml-1">/100</span>
                        </span>
                      </div>
                    </div>

                    {/* Recommandations */}
                    {recommandations && recommandations.actions?.length > 0 && (
                      <div className="pt-2 space-y-3">
                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                          <ChevronDown size={14} className="text-[#00843D]" />
                          Actions Recommandées
                        </p>
                        <div className="space-y-2">
                          {recommandations.actions.map((action, i) => (
                            <div key={i} className="flex items-start gap-3 p-3 bg-[#00843D]/5 border border-[#00843D]/10 rounded-xl">
                              <span className="text-[#00843D] font-black text-sm mt-0.5">→</span>
                              <span className="text-sm text-slate-700 font-medium">{action}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>
            )}
          </div>
        </div>

        {/* SECTION: GRAPHES DE SEGMENTATION CLUSTERING */}
        <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <PieChart size={24} className="text-[#00843D]" />
            <div>
              <h2 className="text-xl font-black text-[#0C4A6E]">Analyse Scientifique du Clustering (K-Means)</h2>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                Visualisation mathématique de la segmentation comportementale des clients (K=4)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
              <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Visualisation K-Means (PCA)</p>
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <img src="/ml/kmeans_visualisation.png" alt="Visualisation K-Means" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
              </div>
              <p className="text-[10px] text-slate-400 font-bold">Projection en 2D via Analyse en Composantes Principales (ACP).</p>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
              <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Méthode du Coude &amp; Silhouette</p>
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <img src="/ml/elbow_silhouette.png" alt="Méthode du Coude" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
              </div>
              <p className="text-[10px] text-slate-400 font-bold">Détermination de K=4 optimal via silhouette et inertie.</p>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
              <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Radar de Distribution des Clusters</p>
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <img src="/ml/radar_segments.png" alt="Radar de segments" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
              </div>
              <p className="text-[10px] text-slate-400 font-bold">Caractéristiques comportementales moyennes de chaque segment.</p>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-4 shadow-sm space-y-2">
              <p className="text-xs font-black text-[#0C4A6E] uppercase tracking-wider">Dispersion des Segments (Boxplots)</p>
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <img src="/ml/boxplots_segments.png" alt="Boxplots de segments" className="w-full h-auto object-contain hover:scale-105 transition-all duration-500" />
              </div>
              <p className="text-[10px] text-slate-400 font-bold">Écarts et distributions des variables clés par cluster.</p>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
