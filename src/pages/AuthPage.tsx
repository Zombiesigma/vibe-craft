import React, { useState, useEffect } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Zap, Github, ArrowRight, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export default function AuthPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/dashboard');
    }
  }, [user, authLoading, navigate]);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await setDoc(doc(db, 'users', result.user.uid), {
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, 'users', result.user.uid), {
          uid: result.user.uid,
          email: result.user.email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) return null;

  return (
    <div className="min-h-screen bg-[#000] flex items-center justify-center p-4 md:p-6 relative font-sans overflow-x-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-[500px] md:w-[800px] h-[500px] md:h-[800px] bg-accent/5 rounded-full blur-[100px] md:blur-[150px] -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-[400px] md:w-[600px] h-[400px] md:h-[600px] bg-purple/5 rounded-full blur-[80px] md:blur-[120px] translate-y-1/2 -translate-x-1/2" />
      
      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="max-w-md w-full z-10 py-10"
      >
        <div className="bg-[#16191e]/80 backdrop-blur-3xl border border-white/5 p-8 md:p-12 rounded-[2.5rem] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.8)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent to-transparent opacity-50" />
          
          <div className="text-center mb-8 md:mb-10">
            <motion.div 
              whileHover={{ scale: 1.1, rotate: 5 }}
              whileTap={{ scale: 0.9 }}
              className="inline-flex p-4 md:p-5 bg-accent/10 rounded-2xl mb-6 md:mb-8 border border-accent/20 shadow-[0_0_40px_rgba(97,175,239,0.3)]"
            >
              <Zap className="w-10 h-10 md:w-12 md:h-12 text-accent fill-accent/20" />
            </motion.div>
            <h2 className="text-4xl md:text-5xl font-black text-white tracking-tighter italic uppercase mb-3 leading-tight">
              {isLogin ? 'Access Console' : 'Join Nexus'}
            </h2>
            <p className="text-text-muted text-[10px] md:text-xs font-black uppercase tracking-widest opacity-60">
              {isLogin 
                ? 'Resume Neural Session' 
                : 'Initialize Developer Identity'}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -10 }}
                className="mb-8 overflow-hidden"
              >
                <div className="bg-red/10 border border-red/20 text-red text-[11px] p-5 rounded-2xl flex items-start gap-4 font-bold uppercase tracking-widest leading-relaxed">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form className="space-y-6" onSubmit={handleEmailAuth}>
            <div className="space-y-5">
              <div className="group">
                <label className="block text-[11px] font-black text-text-muted uppercase mb-3 ml-1 tracking-[0.2em] group-focus-within:text-accent transition-colors">Credential Email</label>
                <input
                  type="email"
                  required
                  className="w-full bg-[#0d0f12] border border-white/5 rounded-2xl p-5 text-sm text-white focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all placeholder:text-text-muted/20 font-bold"
                  placeholder="name@matrix.net"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="group">
                <label className="block text-[11px] font-black text-text-muted uppercase mb-3 ml-1 tracking-[0.2em] group-focus-within:text-accent transition-colors">Neural Passphrase</label>
                <input
                  type="password"
                  required
                  className="w-full bg-[#0d0f12] border border-white/5 rounded-2xl p-5 text-sm text-white focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all placeholder:text-text-muted/20 font-bold"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 bg-accent text-bg-dark font-black rounded-2xl hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_16px_48px_rgba(97,175,239,0.3)] flex items-center justify-center gap-3 group border-b-4 border-accent/40"
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <>
                  <span className="italic tracking-tighter text-lg">{isLogin ? 'ENGAGE SYSTEM' : 'INITIALIZE'}</span>
                  <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="relative my-10">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
            <div className="relative flex justify-center text-[10px] uppercase font-black tracking-[0.3em] leading-none"><span className="px-6 bg-[#16191e] text-text-muted">Federated Link</span></div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <button 
              onClick={handleGoogleLogin}
              disabled={loading}
              className="flex items-center justify-center space-x-3 py-4 bg-[#0d0f12] border border-white/5 rounded-2xl hover:bg-white/5 transition-all text-[11px] font-black uppercase tracking-widest group"
            >
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>Google</span>
            </button>
            <button disabled className="flex items-center justify-center space-x-3 py-4 bg-[#0d0f12] border border-white/10 rounded-2xl opacity-40 cursor-not-allowed text-[11px] font-black uppercase tracking-widest">
              <Github className="w-5 h-5" />
              <span>GitHub</span>
            </button>
          </div>

          <div className="text-center mt-12 bg-white/[0.02] -mx-12 -mb-12 p-8 border-t border-white/5">
            <p className="text-[11px] text-text-muted font-black uppercase tracking-widest">
              {isLogin ? "New user recognized?" : "Identify returning unit?"}
              <button 
                onClick={() => setIsLogin(!isLogin)}
                className="ml-3 text-accent font-black hover:underline underline-offset-4 decoration-2"
              >
                {isLogin ? 'REGISTER IDENT' : 'ACCESS CONSOLE'}
              </button>
            </p>
          </div>
        </div>
        
        <div className="mt-10 flex items-center justify-center gap-3 text-[10px] text-text-muted/30 font-black uppercase tracking-[0.4em]">
          <ShieldCheck className="w-4 h-4" />
          <span>Encrypted Gateway Protocol • v3.5</span>
        </div>
      </motion.div>
    </div>
  );
}
