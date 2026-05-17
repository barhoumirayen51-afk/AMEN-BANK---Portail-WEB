import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/use-auth';
import { LayoutDashboard, MapPin, Users, LogOut, ShieldCheck, TrendingUp, BarChart3 } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Accueil', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Tableau de bord', path: '/analytics', icon: BarChart3 },
    { label: 'Prévisions', path: '/previsions', icon: TrendingUp },
    { label: 'Agences', path: '/agences', icon: MapPin },
    { label: 'Clients', path: '/clients', icon: Users },
  ];

  if (user?.jobRole === 'Administrateur') {
    navItems.push({ label: 'Administration', path: '/admin', icon: ShieldCheck });
  }

  return (
    <nav className="sticky top-0 z-50 w-full px-6 py-5">
      <div 
        className="mx-auto max-w-[1400px] rounded-[1.5rem] border border-slate-200/60 px-8 py-4 flex items-center justify-between transition-all duration-300 shadow-[0_20px_50px_rgba(0,0,0,0.05)] bg-white/80 backdrop-blur-xl"
      >
        {/* Logo & Brand - Official Amen Bank Style */}
        <Link to="/dashboard" className="flex items-center gap-4 group">
          <div className="bg-white p-1.5 rounded-xl shadow-sm transition-all duration-500 group-hover:shadow-md border border-slate-100 ring-4 ring-slate-50 group-hover:ring-[#00843D]/5">
            <img 
              src="/logo-amen.png" 
              alt="Amen Bank" 
              className="h-8 w-auto object-contain" 
              onError={(e) => e.target.src='/logo-amen.svg'} 
            />
          </div>
          <div className="flex flex-col -space-y-1">
            <span className="text-[#0C4A6E] font-black tracking-tighter text-xl leading-none">
              AMEN <span className="text-[#00843D]">BANK</span>
            </span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] opacity-80">Portal Analytique</span>
          </div>
        </Link>

        {/* Navigation Links - Professional Segmented Control style */}
        <div className="hidden md:flex items-center gap-1 bg-slate-50 p-1.5 rounded-2xl border border-slate-100 shadow-inner">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2.5 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-400 ${
                  isActive 
                    ? 'text-white bg-[#0C4A6E] shadow-xl shadow-[#0C4A6E]/20' 
                    : 'text-slate-400 hover:text-[#0C4A6E] hover:bg-white'
                }`}
              >
                <Icon size={16} />
                <span className="hidden xl:block">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* User Profile & Logout - Clean Professional look */}
        <div className="flex items-center gap-6">
          <div className="hidden lg:flex flex-col items-end pr-4 border-r border-slate-100">
            <span className="text-[#0C4A6E] text-sm font-black tracking-tight">{user?.fullName}</span>
            <span className={`text-[9px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-[0.15em] mt-0.5 ${
              user?.jobRole === 'Administrateur' 
                ? 'bg-[#00843D] text-white shadow-sm shadow-[#00843D]/20' 
                : 'bg-slate-100 text-slate-400'
            }`}>
              {user?.jobRole}
            </span>
          </div>
          
          <button
            onClick={handleLogout}
            className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-slate-400 hover:text-red-500 hover:border-red-100 hover:bg-red-50 transition-all duration-300 shadow-sm"
            title="Déconnexion Sécurisée"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </nav>
  );
}
