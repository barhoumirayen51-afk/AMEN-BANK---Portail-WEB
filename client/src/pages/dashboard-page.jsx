import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/use-auth';
import Navbar from '../components/navbar';
import {
   Users, CreditCard, Activity, Building2, TrendingUp, Smartphone,
   BarChart3, LayoutDashboard, ChevronRight, MapPin, Target, Clock, ShieldCheck, Database
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function DashboardPage() {
   const { token, user } = useAuth();
   const [stats, setStats] = useState(null);
   const [currentTime, setCurrentTime] = useState(new Date());

   useEffect(() => {
      // Clock timer
      const timer = setInterval(() => setCurrentTime(new Date()), 1000);
      
      if (token) {
         const fetchData = async () => {
            try {
               const res = await fetch(`${API_URL}/stats/summary`, {
                  headers: { Authorization: `Bearer ${token}` }
               });
               const data = await res.json();
               setStats(data);
            } catch (error) {
               console.error('Error fetching summary:', error);
            }
         };
         fetchData();
      }

      return () => clearInterval(timer);
   }, [token]);

   const kpis = [
      { label: 'Total Comptes', value: stats?.nb_comptes?.toLocaleString() || 0, icon: Users },
      { label: 'Transactions', value: stats?.nb_transactions?.toLocaleString() || 0, icon: Activity },
      { label: 'Crédits', value: stats?.nb_credits?.toLocaleString() || 0, icon: CreditCard },
      { label: 'Agences', value: stats?.nb_agences || 0, icon: Building2 },
      { label: 'Flux Total', value: `${((stats?.montant_total || 0) / 1000000000).toFixed(1)} Md`, icon: TrendingUp },
      { label: 'Digital', value: `${stats?.taux_adoption_digital || 0}%`, icon: Smartphone },
   ];

   const modules = [
      {
         title: 'TABLEAUX DE BORD',
         path: '/analytics',
         icon: BarChart3,
         color: '#0C4A6E'
      },
      {
         title: 'PRÉVISIONS 2026',
         path: '/previsions',
         icon: Target,
         color: '#00843D'
      },
      {
         title: 'GESTION CLIENTS',
         path: '/clients',
         icon: Users,
         color: '#0C4A6E'
      },
      {
         title: 'RÉSEAU AGENCES',
         path: '/agences',
         icon: MapPin,
         color: '#00843D'
      }
   ];

   return (
      <div className="min-h-screen bg-slate-50 font-sans selection:bg-[#00843D]/10">
         <Navbar />

         <main className="max-w-[1400px] mx-auto px-6 py-10 space-y-12">
            
            {/* TOP BAR: GREETING & CLOCK */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 pb-8">
               <div className="space-y-1">
                  <h1 className="text-3xl font-black text-[#0C4A6E] tracking-tight">
                     Bienvenue, <span className="text-[#00843D]">{user?.fullName || 'Utilisateur'}</span>
                  </h1>
                  <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em]">Session de pilotage — Amen Bank</p>
               </div>
               <div className="flex items-center gap-6">
                  <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-2xl shadow-sm border border-slate-100">
                     <Clock className="text-[#00843D]" size={18} />
                     <span className="text-xl font-black text-[#0C4A6E] tabular-nums">
                        {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                     </span>
                  </div>
                  <div className="hidden lg:flex flex-col text-right">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{currentTime.toLocaleDateString('fr-FR', { weekday: 'long' })}</span>
                     <span className="text-sm font-black text-[#0C4A6E]">{currentTime.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  </div>
               </div>
            </div>

            {/* INSTITUTIONAL HERO SECTION */}
            <div className="relative overflow-hidden bg-[#0C4A6E] rounded-[3rem] p-12 text-white shadow-2xl shadow-[#0C4A6E]/20 group">
               <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-white/10 to-transparent pointer-events-none" />
               <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#00843D]/20 rounded-full blur-3xl" />
               
               <div className="relative z-10 max-w-2xl space-y-6">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md">
                     <ShieldCheck size={14} className="text-[#00843D]" />
                     <span className="text-[10px] font-black uppercase tracking-widest">Institution Financière d'Excellence</span>
                  </div>
                  <h2 className="text-4xl font-black leading-tight">
                     Amen Bank : L'Excellence au Service de la <span className="text-[#00843D]">Transformation Numérique</span>
                  </h2>
                  <p className="text-white/70 text-lg font-medium leading-relaxed">
                     Pionnière de l'innovation en Tunisie, Amen Bank met à votre disposition ce portail décisionnel pour transformer vos données en leviers de croissance stratégique.
                  </p>
               </div>
            </div>

            {/* MINIMALIST KPI BAR */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
               {kpis.map((kpi, idx) => (
                  <div key={idx} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center gap-2 transition-all hover:shadow-md">
                     <div className="text-slate-300 mb-1"><kpi.icon size={18} /></div>
                     <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{kpi.label}</span>
                     <span className="text-xl font-black text-[#0C4A6E] tracking-tight">{kpi.value}</span>
                  </div>
               ))}
            </div>

            {/* SELECTION GRID (LAUNCHPADS) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
               {modules.map((module, idx) => (
                  <Link 
                     to={module.path} 
                     key={idx}
                     className="group bg-white rounded-[2.5rem] border border-slate-200 p-10 shadow-sm hover:shadow-2xl transition-all duration-500 flex flex-col items-center text-center gap-6"
                  >
                     <div className="w-20 h-20 rounded-3xl bg-slate-50 text-slate-400 group-hover:bg-[#00843D]/10 group-hover:text-[#00843D] transition-all duration-500 flex items-center justify-center">
                        <module.icon size={32} />
                     </div>
                     <div className="space-y-1">
                        <h3 className="text-lg font-black text-[#0C4A6E] tracking-tight group-hover:text-[#00843D] transition-colors">{module.title}</h3>
                     </div>
                     <div className="mt-2 px-8 py-3 rounded-xl bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-400 border border-slate-100 group-hover:bg-[#00843D] group-hover:text-white group-hover:border-[#00843D] transition-all">
                        Accéder
                     </div>
                  </Link>
               ))}
            </div>

            {/* SYSTEM STATUS BAR */}
            <div className="flex items-center justify-center gap-8 py-6 px-10 bg-white rounded-full border border-slate-100 shadow-sm w-fit mx-auto opacity-70">
               <div className="flex items-center gap-2">
                  <Database size={14} className="text-[#00843D]" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sources : Core Banking System</span>
               </div>
               <div className="w-px h-4 bg-slate-200" />
               <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#00843D] animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Système Opérationnel</span>
               </div>
            </div>

         </main>

         <footer className="max-w-[1400px] mx-auto px-6 py-12 text-center border-t border-slate-200/50 mt-12 opacity-50">
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#0C4A6E]">© {new Date().getFullYear()} Amen Bank — Portail Décisionnel Corporate</p>
         </footer>
      </div>
   );
}
