import { useState } from 'react';
import Navbar from '../components/navbar';
import { ExternalLink, ChevronLeft, BarChart3, Activity, CreditCard, Users, Smartphone, AlertTriangle } from 'lucide-react';

const POWERBI_TABS = [
   {
      id: 'global',
      label: 'Vue Globale',
      icon: BarChart3,
      url: 'https://app.powerbi.com/view?r=eyJrIjoiNWQ1ZTA5M2MtZTIyNi00ZGYwLTkyM2MtYjIyZTJhNTljMWViIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9'
   },
   {
      id: 'clients',
      label: 'CLIENTS',
      icon: Users,
      url: 'https://app.powerbi.com/view?r=eyJrIjoiNWQ1ZTA5M2MtZTIyNi00ZGYwLTkyM2MtYjIyZTJhNTljMWViIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9&pageName=05d60ba80288ec05a9a4'
   },
   {
      id: 'transactions',
      label: 'Transactions & Ressources',
      icon: Activity,
      url: 'https://app.powerbi.com/view?r=eyJrIjoiNWQ1ZTA5M2MtZTIyNi00ZGYwLTkyM2MtYjIyZTJhNTljMWViIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9&pageName=a1b9e7943e071d688087'
   },
   {
      id: 'credits',
      label: 'Crédits & Produits',
      icon: CreditCard,
      url: 'https://app.powerbi.com/view?r=eyJrIjoiNWQ1ZTA5M2MtZTIyNi00ZGYwLTkyM2MtYjIyZTJhNTljMWViIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9&pageName=2e8a275ba032ed9019e9'
   },
   {
      id: 'agences',
      label: 'AGENCES',
      icon: Smartphone,
      url: 'https://app.powerbi.com/view?r=eyJrIjoiNWQ1ZTA5M2MtZTIyNi00ZGYwLTkyM2MtYjIyZTJhNTljMWViIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9&pageName=3b957e990869d631c6d5'
   },
   {
      id: 'predictive',
      label: 'Analyse Prédictive',
      icon: AlertTriangle,
      url: 'https://app.powerbi.com/view?r=eyJrIjoiNWQ1ZTA5M2MtZTIyNi00ZGYwLTkyM2MtYjIyZTJhNTljMWViIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9&pageName=ff87b418ec1a5698150a'
   },
];

export default function AnalyticsPage() {
   const [activeTab, setActiveTab] = useState('global');
   const currentDashboard = POWERBI_TABS.find(t => t.id === activeTab);

   return (
      <div className="min-h-screen bg-[#F8FAFC]">
         <Navbar />

         <main className="max-w-[1600px] mx-auto px-6 py-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* HEADER & NAVIGATION */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
               <div className="flex items-center gap-4">
                  <a 
                     href="/dashboard" 
                     className="p-3 rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-[#00843D] hover:border-[#00843D]/20 transition-all shadow-sm"
                  >
                     <ChevronLeft size={20} />
                  </a>
                  <div>
                     <h1 className="text-3xl font-black text-[#0C4A6E] tracking-tight">Portail <span className="text-[#00843D]">Analytique</span></h1>
                     <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Tableaux de bord interactifs — Amen Bank</p>
                  </div>
               </div>

               {/* TAB SWITCHER */}
               <div className="flex flex-wrap gap-2 p-1.5 bg-white border border-slate-200 rounded-[1.5rem] shadow-sm">
                  {POWERBI_TABS.map(tab => (
                     <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-300 ${activeTab === tab.id
                           ? 'bg-[#00843D] text-white shadow-lg shadow-[#00843D]/20'
                           : 'text-slate-400 hover:text-[#0C4A6E] hover:bg-slate-50'
                           }`}
                     >
                        <tab.icon size={14} />
                        <span className="hidden lg:block">{tab.label}</span>
                     </button>
                  ))}
               </div>
            </div>

            {/* FULL WIDTH DASHBOARD VIEWER */}
            <div className="relative w-full h-[850px] rounded-[3rem] overflow-hidden border border-slate-200 bg-white shadow-2xl shadow-slate-200/60 group">
               <div className="absolute inset-0 z-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
                  <img src="/logo-amen.png" alt="Branding" className="w-96 h-auto grayscale" />
               </div>
               <iframe
                  key={activeTab}
                  title={currentDashboard.label}
                  className="absolute inset-0 w-full h-full z-10 border-none"
                  src={currentDashboard.url}
                  allowFullScreen={true}
                  loading="lazy"
               />
               <div className="absolute bottom-12 right-12 z-20 opacity-0 group-hover:opacity-100 transition-all duration-700 translate-y-4 group-hover:translate-y-0 scale-95 group-hover:scale-100">
                  <a
                     href={currentDashboard.url}
                     target="_blank"
                     rel="noreferrer"
                     className="flex items-center gap-4 px-10 py-5 rounded-[2rem] bg-[#0C4A6E] text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl hover:bg-[#00843D] transition-all transform active:scale-95"
                  >
                     <ExternalLink size={18} />
                     Explorer en Plein Écran
                  </a>
               </div>
            </div>
         </main>
      </div>
   );
}
