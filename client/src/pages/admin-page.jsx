import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/use-auth';
import Navbar from '../components/navbar';
import { 
  Users, UserPlus, Trash2, Shield, Mail, Briefcase, 
  Search, Filter, ChevronRight, AlertCircle, CheckCircle2, ShieldCheck, UserCheck
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function AdminPage() {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  
  // Registration state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [jobRole, setJobRole] = useState('Consultant');
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const fetchUsers = async () => {
    setLoading(true);
    setFetchError(false);
    try {
      const res = await fetch(`${API_URL}/auth/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Accès refusé ou erreur serveur");
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      setFetchError(true);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMsg({ text: '', type: '' });
    try {
      const res = await fetch(`${API_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, jobRole })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Erreur lors de la création");
      
      setMsg({ text: 'Collaborateur enregistré avec succès.', type: 'success' });
      setFullName(''); setEmail(''); setPassword('');
      fetchUsers();
    } catch (err) {
      setMsg({ text: err.message, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (id === currentUser?.id) {
      alert("Action impossible : Vous ne pouvez pas révoquer vos propres accès.");
      return;
    }
    if (!confirm("Confirmer la suppression définitive de cet utilisateur ?")) return;

    try {
      const res = await fetch(`${API_URL}/auth/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setUsers(users.filter(u => u.id !== id));
      } else {
        const data = await res.json();
        alert(data.detail || "Erreur lors de la suppression");
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (currentUser?.jobRole !== 'Administrateur') {
    return (
      <div className="min-h-screen bg-[#F1F5F9] flex flex-col">
        <Navbar />
        <main className="flex-grow flex items-center justify-center">
          <div className="bg-white p-12 rounded-[2.5rem] shadow-2xl border border-slate-200 text-center max-w-lg space-y-6">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto">
               <AlertCircle size={40} className="text-red-500" />
            </div>
            <h2 className="text-3xl font-black text-[#0C4A6E]">Accès Restreint</h2>
            <p className="text-slate-500 font-medium">Cette section est réservée exclusivement aux administrateurs système d'Amen Bank.</p>
            <button 
              onClick={() => window.location.href = '/dashboard'}
              className="px-8 py-3 bg-[#0C4A6E] text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-xl shadow-[#0C4A6E]/20"
            >
              Retour au Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#0C4A6E] font-sans selection:bg-[#00843D]/10 overflow-y-auto">
      <Navbar />

      <main className="max-w-[1400px] mx-auto px-6 py-10 space-y-10 animate-in fade-in duration-700">
        
        {/* ADMIN HEADER */}
        <div className="bg-white border-l-8 border-[#0C4A6E] rounded-3xl p-10 shadow-2xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-64 h-64 bg-[#0C4A6E]/5 rounded-full blur-[80px] -mr-20 -mt-20" />
           <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="space-y-3">
                 <div className="flex items-center gap-2 px-4 py-1 rounded-full bg-[#0C4A6E]/10 text-[#0C4A6E] text-[10px] font-black uppercase tracking-widest border border-[#0C4A6E]/20">
                    <ShieldCheck size={14} />
                    Contrôle des Accès
                 </div>
                 <h1 className="text-4xl font-black tracking-tighter text-[#0C4A6E]">Console d' <span className="text-[#00843D]">Administration</span></h1>
                 <p className="text-slate-500 text-lg font-medium">Gérez les habilitations et les comptes des collaborateurs de la plateforme analytique.</p>
              </div>
              <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 flex items-center gap-4">
                 <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-[#00843D] shadow-md border border-slate-100">
                    <UserCheck size={24} />
                 </div>
                 <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Utilisateurs actifs</span>
                    <span className="text-2xl font-black text-[#0C4A6E]">{users.length}</span>
                 </div>
              </div>
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* USER REGISTRATION FORM */}
          <div className="lg:col-span-4">
            <div className="bg-white border border-slate-200 p-8 rounded-[2.5rem] shadow-xl space-y-8 sticky top-32">
               <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
                 <div className="w-12 h-12 rounded-2xl bg-[#00843D]/10 text-[#00843D] flex items-center justify-center shadow-inner">
                    <UserPlus size={24} />
                 </div>
                 <h2 className="text-xl font-black text-[#0C4A6E]">Enregistrement</h2>
               </div>

               <form onSubmit={handleCreateUser} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nom du Collaborateur</label>
                    <input 
                      type="text" required value={fullName} onChange={e => setFullName(e.target.value)}
                      placeholder="Ex: Mohamed Ben Ali"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 outline-none focus:border-[#00843D] focus:bg-white transition-all text-sm font-bold shadow-inner"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Adresse Email</label>
                    <input 
                      type="email" required value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="nom.prenom@amenbank.com.tn"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 outline-none focus:border-[#00843D] focus:bg-white transition-all text-sm font-bold shadow-inner"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Mot de Passe Sécurisé</label>
                    <input 
                      type="password" required value={password} onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 outline-none focus:border-[#00843D] focus:bg-white transition-all text-sm font-bold shadow-inner"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Droit d'Accès</label>
                    <div className="relative">
                       <select 
                        value={jobRole} onChange={e => setJobRole(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 outline-none focus:border-[#00843D] focus:bg-white transition-all text-sm font-bold appearance-none cursor-pointer shadow-inner"
                       >
                         <option value="Consultant">Consultant Analytique</option>
                         <option value="Administrateur">Administrateur Système</option>
                       </select>
                       <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300">
                          <Filter size={16} />
                       </div>
                    </div>
                  </div>

                  {msg.text && (
                    <div className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-4 animate-in fade-in slide-in-from-bottom-2 ${
                      msg.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-600 border border-red-200'
                    }`}>
                      {msg.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                      {msg.text}
                    </div>
                  )}

                  <button 
                    disabled={isSubmitting}
                    className="w-full py-5 bg-[#00843D] text-white rounded-2xl font-black text-xs hover:brightness-110 active:scale-95 transition-all shadow-2xl shadow-[#00843D]/30 disabled:opacity-50 uppercase tracking-widest"
                  >
                    {isSubmitting ? 'Traitement...' : 'VALIDER L\'INSCRIPTION'}
                  </button>
               </form>
            </div>
          </div>

          {/* USERS REPOSITORY */}
          <div className="lg:col-span-8">
             <div className="bg-white border border-slate-200 rounded-[3rem] overflow-hidden shadow-2xl">
                <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
                   <div className="space-y-1">
                      <h2 className="text-2xl font-black text-[#0C4A6E]">Répertoire des Comptes</h2>
                      <p className="text-slate-400 text-xs font-black uppercase tracking-widest">Visualisation globale des accès</p>
                   </div>
                   <div className="flex items-center gap-4">
                      <div className="relative group">
                         <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#0C4A6E] transition-colors" size={18} />
                         <input 
                           type="text" placeholder="Filtrer..."
                           className="bg-white border border-slate-200 rounded-xl py-2.5 pl-12 pr-6 outline-none focus:border-[#0C4A6E] text-xs font-bold transition-all shadow-sm"
                         />
                      </div>
                   </div>
                </div>
                
                <div className="divide-y divide-slate-50">
                  {loading ? (
                    <div className="p-32 text-center">
                       <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#0C4A6E] border-t-transparent shadow-xl"></div>
                       <p className="mt-6 text-slate-300 font-black text-xs uppercase tracking-widest">Chargement sécurisé...</p>
                    </div>
                  ) : fetchError ? (
                    <div className="p-32 text-center space-y-6">
                       <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto border border-red-100">
                          <AlertCircle size={32} className="text-red-500" />
                       </div>
                       <div className="space-y-2">
                          <h3 className="text-xl font-black text-[#0C4A6E]">Erreur de communication</h3>
                          <p className="text-slate-400 font-medium max-w-sm mx-auto">Impossible de joindre le serveur d'authentification. Vérifiez votre connexion API.</p>
                       </div>
                       <button 
                         onClick={fetchUsers}
                         className="px-8 py-3 bg-slate-100 text-[#0C4A6E] rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                       >
                         Réessayer
                       </button>
                    </div>
                  ) : users.map(u => (
                    <div key={u.id} className="p-8 flex flex-col md:flex-row items-center justify-between hover:bg-slate-50/50 transition-all group">
                       <div className="flex items-center gap-8 mb-6 md:mb-0">
                          <div className="w-16 h-16 rounded-[1.25rem] bg-slate-50 border border-slate-100 flex items-center justify-center group-hover:border-[#00843D]/30 group-hover:shadow-lg group-hover:scale-105 transition-all duration-500 shadow-inner">
                             <Shield size={28} className="text-slate-300 group-hover:text-[#00843D] transition-all" />
                          </div>
                          <div className="space-y-2">
                             <div className="flex items-center gap-4">
                                <h3 className="font-black text-xl text-[#0C4A6E]">{u.fullName}</h3>
                                {u.id === currentUser?.id && (
                                   <span className="px-3 py-0.5 rounded-full bg-[#00843D] text-white text-[9px] font-black uppercase tracking-widest">Moi</span>
                                )}
                             </div>
                             <div className="flex flex-wrap items-center gap-6 text-sm text-slate-400 font-bold">
                                <span className="flex items-center gap-2"><Mail size={16} className="text-[#00843D]/40" /> {u.email}</span>
                                <span className={`flex items-center gap-2 uppercase tracking-widest text-[10px] ${u.jobRole === 'Administrateur' ? 'text-[#00843D]' : 'text-slate-300'}`}>
                                   <ShieldCheck size={14} /> {u.jobRole}
                                </span>
                             </div>
                          </div>
                       </div>

                       <div className="flex items-center gap-6">
                          <button 
                            onClick={() => handleDeleteUser(u.id)}
                            className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-white border border-slate-100 text-slate-300 hover:text-red-500 hover:border-red-100 hover:bg-red-50 hover:shadow-xl transition-all duration-500 shadow-sm"
                          >
                            <Trash2 size={20} />
                            <span className="text-[10px] font-black uppercase tracking-widest">Révoquer</span>
                          </button>
                          <div className="p-3 rounded-xl bg-slate-50 text-slate-200 group-hover:text-[#0C4A6E]/20 transition-all">
                             <ChevronRight size={24} />
                          </div>
                       </div>
                    </div>
                  ))}
                </div>
             </div>
          </div>

        </div>

      </main>

      <footer className="max-w-[1400px] mx-auto px-6 py-12 text-center opacity-30 select-none">
         <p className="text-[10px] font-black tracking-[0.4em] text-[#0C4A6E] uppercase">Console de Sécurité — Amen Bank — Restriction d'accès de Niveau 3</p>
      </footer>
    </div>
  );
}
