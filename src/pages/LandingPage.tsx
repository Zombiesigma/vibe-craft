import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Zap, Shield, Box, Layout, Cpu, Globe, ArrowRight, Github } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const features = [
    { icon: Cpu, title: 'AI Neural Core', description: 'Next-gen Gemini 3 integration for code generation, refactoring, and real-time explanation.' },
    { icon: Globe, title: 'Cloud Matrix', description: 'Fully managed infrastructure. Code, build, and deploy from any device in the world.' },
    { icon: Shield, title: 'Vault Security', description: 'Enterprise-grade encryption and multi-layer authentication for your creative assets.' },
    { icon: Box, title: 'Vibe Box', description: 'Isolated sandboxed environments supporting 100+ languages and frameworks out of the box.' }
  ];

  return (
    <div className="relative w-full bg-[#000] text-white font-sans selection:bg-accent/30 selection:text-white">
      {/* Dynamic Background - fixed tapi tidak menghalangi scroll */}
      <div className="fixed inset-0 -z-20 bg-[radial-gradient(circle_at_50%_30%,#1a1528_0%,transparent_70%)] opacity-80" />
      <div className="fixed top-0 right-0 -z-10 w-[1000px] h-[1000px] bg-accent/10 rounded-full blur-[200px] -translate-y-1/2 translate-x-1/2 animate-pulse" />
      <div className="fixed bottom-0 left-0 -z-10 w-[800px] h-[800px] bg-purple/10 rounded-full blur-[150px] translate-y-1/2 -translate-x-1/2" />

      {/* Navbar */}
      <nav className="h-20 border-b border-white/5 bg-black/60 backdrop-blur-xl flex items-center justify-between px-6 md:px-10 sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(97,175,239,0.4)]">
            <Zap className="text-bg-dark w-6 h-6 fill-bg-dark" />
          </div>
          <span className="font-black text-xl md:text-2xl tracking-tighter text-white uppercase italic">VibeCraft</span>
        </div>
        <div className="hidden md:flex items-center space-x-8">
          <a href="#features" className="text-[11px] font-black uppercase tracking-widest text-text-muted hover:text-white transition-colors">Features</a>
          <a href="#pricing" className="text-[11px] font-black uppercase tracking-widest text-text-muted hover:text-white transition-colors">Pricing</a>
          <button 
            onClick={() => navigate('/auth')}
            className="px-6 py-2 bg-white/5 border border-white/10 rounded-full text-[11px] font-black uppercase tracking-widest hover:bg-white/10 transition-all"
          >
            Launch Console
          </button>
        </div>
        <button 
          onClick={() => navigate('/auth')}
          className="md:hidden p-2 text-accent"
        >
          <ArrowRight className="w-6 h-6" />
        </button>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 md:px-10 py-20 md:py-32 text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="space-y-8 md:space-y-10"
        >
          <div className="inline-flex items-center space-x-3 px-4 py-2 bg-accent/10 border border-accent/20 rounded-full text-accent shadow-[0_0_30px_rgba(97,175,239,0.2)]">
            <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest">Public Beta v3.5 Available Now</span>
            <div className="w-1.5 h-1.5 bg-accent rounded-full animate-ping" />
          </div>

          <h1 className="text-5xl md:text-8xl lg:text-9xl font-black tracking-tighter leading-[0.9] italic uppercase">
            Coding <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-purple to-pink animate-gradient-x">Transformed</span>
          </h1>

          <p className="text-lg md:text-xl text-text-muted max-w-2xl mx-auto font-medium leading-relaxed px-4">
            VibeCraft is the state-of-the-art AI-native cloud IDE. 
            Write massive codebases from your browser with neural intelligence, 
            multi-layer security, and instant global deployment.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 md:gap-6 pt-6 md:pt-10 px-4">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/auth')}
              className="w-full sm:w-auto px-8 md:px-12 py-5 md:py-6 bg-accent text-bg-dark font-black text-lg md:text-xl rounded-2xl shadow-[0_20px_50px_rgba(97,175,239,0.3)] flex items-center justify-center space-x-3 hover:brightness-110 transition-all border-b-4 border-accent/50 group"
            >
              <span>START CODING</span>
              <ArrowRight className="w-5 h-5 md:w-6 md:h-6 group-hover:translate-x-2 transition-transform" />
            </motion.button>
            <button className="w-full sm:w-auto px-8 md:px-12 py-5 md:py-6 bg-white/5 border border-white/10 rounded-2xl font-black text-lg md:text-xl hover:bg-white/10 transition-all flex items-center justify-center space-x-3">
              <Github className="w-5 h-5 md:w-6 md:h-6" />
              <span>GITHUB LOGIN</span>
            </button>
          </div>
        </motion.div>

        {/* Browser Mockup */}
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 1 }}
          className="mt-24 md:mt-40 relative group px-2 md:px-0"
        >
          <div className="absolute inset-0 bg-accent/10 blur-[80px] md:blur-[100px] -z-10 opacity-30 group-hover:opacity-100 transition-opacity duration-1000" />
          <div className="bg-[#16191e] border border-white/10 rounded-[1.5rem] md:rounded-[2.5rem] overflow-hidden shadow-2xl">
            <div className="h-8 md:h-10 bg-[#0d0f12] border-b border-white/5 flex items-center px-4 md:px-6 gap-1.5 md:gap-2">
              <div className="w-2 md:w-3 h-2 md:h-3 rounded-full bg-red/40" />
              <div className="w-2 md:w-3 h-2 md:h-3 rounded-full bg-orange/40" />
              <div className="w-2 md:w-3 h-2 md:h-3 rounded-full bg-green/40" />
              <div className="mx-auto bg-white/5 px-4 md:px-10 py-0.5 md:py-1 rounded-full text-[8px] md:text-[10px] text-text-muted font-bold tracking-widest uppercase truncate max-w-[200px] md:max-w-none">vibecraft.app/vibe-stream-v3</div>
            </div>
            <img 
              src="https://picsum.photos/seed/vibecraft-editor/1920/1080?blur=1" 
              alt="VibeCraft Editor Preview" 
              className="w-full h-auto opacity-80" 
              referrerPolicy="no-referrer"
            />
          </div>
        </motion.div>
      </main>

      {/* Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 md:px-10 py-24 md:py-40 border-t border-white/5 space-y-16">
        <div className="text-center md:text-left max-w-2xl">
          <h2 className="text-4xl md:text-6xl font-black italic tracking-tighter text-white uppercase mb-6">Built for <span className="text-accent underline decoration-accent/20">Scale</span></h2>
          <p className="text-text-muted text-lg font-medium">Enterprise infrastructure, neural interfaces, and global clouds converged into a single unified workspace.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {features.map((f, i) => (
            <motion.div 
              key={i}
              whileHover={{ y: -10 }}
              className="space-y-6 p-8 bg-white/[0.02] border border-white/5 rounded-[2rem] hover:bg-white/5 transition-colors"
            >
              <div className="w-14 h-14 md:w-16 md:h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-accent">
                <f.icon className="w-7 h-7 md:w-8 md:h-8" />
              </div>
              <h3 className="text-xl md:text-2xl font-black italic tracking-tighter text-white uppercase">{f.title}</h3>
              <p className="text-text-muted text-sm md:text-base font-medium leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-20 bg-black">
        <div className="max-w-7xl mx-auto px-10 flex flex-col md:flex-row items-center justify-between gap-10">
          <div className="flex items-center space-x-3">
            <Zap className="text-accent w-8 h-8" />
            <span className="font-black text-xl tracking-tighter text-white uppercase italic">VibeCraft AI</span>
          </div>
          <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Designed for eternity • © 2026 VibeCraft Nexus</p>
          <div className="flex space-x-8">
            <a href="#" className="text-text-muted hover:text-white transition-colors">Privacy</a>
            <a href="#" className="text-text-muted hover:text-white transition-colors">Terms</a>
            <a href="#" className="text-text-muted hover:text-white transition-colors">Status</a>
          </div>
        </div>
      </footer>
    </div>
  );
}