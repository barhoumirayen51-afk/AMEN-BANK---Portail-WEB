import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/use-auth';

function passwordStrength(pw) {
  const checks = [
    pw.length >= 8,
    /[A-Z]/.test(pw),
    /[a-z]/.test(pw),
    /\d/.test(pw),
    /[!@#$%^&*()\-_=+\[\]{};:'",.<>/?\\|`~]/.test(pw),
  ];
  const score = checks.filter(Boolean).length;
  if (score <= 2) return { label: 'Faible', color: '#ef4444', pct: '20%' };
  if (score === 3) return { label: 'Moyen', color: '#f59e0b', pct: '50%' };
  if (score === 4) return { label: 'Fort', color: '#22c55e', pct: '75%' };
  return { label: 'Très fort', color: '#00843D', pct: '100%' };
}

function isValidPhone(phone) {
  const c = phone.replace(/[\s\-\.\(\)+]/g, '').replace(/^216/, '');
  return /^[2-9]\d{7}$/.test(c);
}

const INPUT =
  'w-full px-4 py-3 rounded-xl text-sm text-white placeholder-white/30 outline-none transition-all bg-white/5 border border-white/10 focus:border-[#00843D]/50 focus:ring-4 focus:ring-[#00843D]/10';

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { login, signup, error } = useAuth();
  const navigate = useNavigate();

  const switchMode = () => {
    setIsLogin(!isLogin);
    setPhoneError('');
    setEmail(''); setPassword('');
    setFullName(''); setAddress(''); setPhoneNumber('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLogin && phoneNumber && !isValidPhone(phoneNumber)) {
      setPhoneError('Format invalide — 8 chiffres, ex : 71234567');
      return;
    }
    setPhoneError('');
    setSubmitting(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await signup(fullName, email, password, 'Consultant', address, phoneNumber);
      }
      navigate('/dashboard', { replace: true });
    } catch { /* géré par le contexte */ }
    finally { setSubmitting(false); }
  };

  const strength = passwordStrength(password);

  return (
    <div
      className="min-h-screen w-full overflow-y-auto flex flex-col items-center justify-center py-6 px-4 relative"
      style={{ background: '#081a27' }}
    >
      {/* Décors d'arrière-plan */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(0,132,61,0.18), transparent 70%)' }} />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(12,74,110,0.25), transparent 70%)' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(0,132,61,0.04), transparent 70%)' }} />
      </div>

      <div className="relative z-10 w-full max-w-6xl flex flex-col md:flex-row-reverse items-center justify-center gap-12 md:gap-24">

        {/* ── Section Logo & Slogan (Droite) ── */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left">
          <img
            src="/logo-amen.png"
            alt="Amen Bank"
            className="h-40 md:h-64 w-auto drop-shadow-2xl object-contain mb-8 animate-fade-in"
            onError={(e) => { e.target.src = '/logo-amen.svg'; }}
          />
          <div className="space-y-2">
            <h1 className="text-4xl md:text-7xl font-black text-white tracking-tighter leading-none">
              AMEN BANK
            </h1>
            <p className="text-sm md:text-xl font-semibold tracking-[0.25em] text-[#00A84D] uppercase opacity-90">
              le partenaire de ton succès
            </p>
          </div>
        </div>

        {/* ── Section Formulaire (Gauche) ── */}
        <div className="w-full max-w-md">
          <div
            className="rounded-3xl p-8 shadow-2xl transition-all duration-500"
            style={{
              background: 'rgba(255,255,255,0.04)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.10)',
              boxShadow: '0 25px 50px rgba(0,0,0,0.4)',
            }}
          >
            <h2 className="text-2xl font-bold text-white mb-1">
              {isLogin ? 'Connexion' : 'Créer un compte'}
            </h2>
            <p className="text-sm mb-6" style={{ color: 'rgba(255,255,255,0.45)' }}>
              {isLogin ? 'Accédez à votre espace analytique' : 'Rejoignez le portail Amen Bank'}
            </p>

            {/* Erreur */}
            {error && (
              <div className="mb-4 p-3 rounded-xl text-xs font-medium flex items-center gap-2"
                style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}>
                <span>⚠</span>{error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* ─ Champs inscription uniquement ─ */}
              {!isLogin && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest mb-1.5 text-white/40">Nom Complet *</label>
                    <input type="text" required value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Mohamed Ben Ali" className={INPUT} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-widest mb-1.5 text-white/40">Adresse *</label>
                      <input type="text" required value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Tunis, TN" className={INPUT} />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-widest mb-1.5 text-white/40">Téléphone *</label>
                      <input type="tel" required value={phoneNumber}
                        onChange={(e) => { setPhoneNumber(e.target.value); setPhoneError(''); }}
                        placeholder="71234567" maxLength={8}
                        className={INPUT + (phoneError ? ' !border-red-400/60' : '')} />
                      {phoneError && <p className="mt-1 text-[10px] text-red-400">{phoneError}</p>}
                    </div>
                  </div>
                </>
              )}

              {/* ─ Email ─ */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest mb-1.5 text-white/40">Email Professionnel *</label>
                <input type="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@amenbank.com.tn" className={INPUT} />
              </div>

              {/* ─ Mot de passe ─ */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest mb-1.5 text-white/40">Mot de passe *</label>
                <div className="relative">
                  <input type={showPwd ? 'text' : 'password'} required value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" className={INPUT} />
                  <button type="button" onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/60 transition-colors">
                    {showPwd
                      ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                      : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                    }
                  </button>
                </div>

                {!isLogin && password && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-white/30">Sécurité :</span>
                      <span className="text-[10px] font-bold" style={{ color: strength.color }}>{strength.label}</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500"
                        style={{ width: strength.pct, background: strength.color }} />
                    </div>
                  </div>
                )}
              </div>

              {/* ─ Bouton ─ */}
              <button type="submit" disabled={submitting}
                className="w-full py-4 mt-2 rounded-2xl text-sm font-bold text-white transition-all duration-300 hover:scale-[1.02] hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #00843D, #00A84D)', boxShadow: '0 8px 25px rgba(0,132,61,0.3)' }}>
                {submitting
                  ? <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Initialisation...
                  </span>
                  : (isLogin ? 'Accéder au Portail' : 'Finaliser l\'inscription')}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button onClick={switchMode}
                className="text-xs font-semibold text-white/40 hover:text-[#00A84D] transition-colors">
                {isLogin ? "Nouveau collaborateur ? Créer un accès" : 'Déjà membre ? Se connecter ici'}
              </button>
            </div>
          </div>

          <p className="text-center text-[10px] mt-8 text-white/20 tracking-widest uppercase">
            © {new Date().getFullYear()} Amen Bank — Sécurité de l'Information & Analytique
          </p>
        </div>
      </div>
    </div>
  );
}
