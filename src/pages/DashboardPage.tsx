import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '../lib/AuthContext';
import { db, auth } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Folder, 
  Clock, 
  LogOut, 
  Zap, 
  Trash2, 
  ChevronRight, 
  Search, 
  Loader2, 
  Box, 
  Layout, 
  X, 
  Shield, 
  Star, 
  Cpu, 
  Globe,
  Settings,
  Bell,
  Grid,
  List,
  Edit3,
  Activity,
  BarChart3,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
  MoreHorizontal,
  Copy,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Komponen tooltip sederhana
const Tooltip = ({ children, content }: { children: React.ReactNode; content: string }) => (
  <div className="relative group/tooltip">
    {children}
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1 bg-black/90 border border-white/10 rounded-lg text-[10px] font-bold uppercase tracking-wider text-white whitespace-nowrap opacity-0 group-hover/tooltip:opacity-100 transition pointer-events-none z-50">
      {content}
    </div>
  </div>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'vibes' | 'security' | 'activity'>('vibes');
  const [showModal, setShowModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    const q = query(collection(db, 'projects'), where('ownerId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const projs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setProjects(projs);
      setIsLoading(false);
    }, (error) => {
      console.error("Nexus Sync Error:", error);
      setIsLoading(false);
    });
    return () => unsub();
  }, [user]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim() || !user) return;
    
    setIsCreating(true);
    try {
      const docRef = await addDoc(collection(db, 'projects'), {
        name: newProjectName.trim(),
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        files: [
          { name: 'App.tsx', content: `// Welcome to the Matrix: ${newProjectName}\n\nexport default function App() {\n  return (\n    <div className="p-12 bg-[#0d0f12] text-white min-h-screen flex flex-col items-center justify-center font-sans">\n      <h1 className="text-6xl font-black italic tracking-tighter uppercase mb-6 drop-shadow-[0_0_20px_rgba(97,175,239,0.4)]">Hello ${newProjectName}!</h1>\n      <p className="text-slate-400 text-lg">Initial neural link established successfully.</p>\n    </div>\n  );\n}`, language: 'typescript' },
          { name: 'globals.css', content: '@import "tailwindcss";\n\nbody { background: #000; color: #fff; margin: 0; }', language: 'css' },
          { name: 'README.md', content: `# ${newProjectName}\n\nProject initialized by VibeCraft Nexus Core protocol.`, language: 'markdown' }
        ]
      });
      navigate(`/editor/${docRef.id}`);
    } catch (err) {
      console.error("Project Init Error:", err);
    } finally {
      setIsCreating(false);
      setShowModal(false);
      setNewProjectName('');
    }
  };

  const deleteProject = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Permanently deconstruct this matrix? (Action cannot be reversed)')) {
      try {
        await deleteDoc(doc(db, 'projects', id));
      } catch (err) {
        console.error("Deconstruction Failed:", err);
      }
    }
  };

  const startRename = (e: React.MouseEvent, project: any) => {
    e.stopPropagation();
    setEditingProjectId(project.id);
    setEditName(project.name);
  };

  const handleRename = async (e: React.FormEvent, projectId: string) => {
    e.preventDefault();
    if (!editName.trim()) return;
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        name: editName.trim(),
        updatedAt: serverTimestamp()
      });
      setEditingProjectId(null);
      setEditName('');
    } catch (err) {
      console.error("Rename failed:", err);
    }
  };

  const duplicateProject = async (e: React.MouseEvent, project: any) => {
    e.stopPropagation();
    if (!user) return;
    try {
      await addDoc(collection(db, 'projects'), {
        name: `${project.name} (Copy)`,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        files: project.files || []
      });
    } catch (err) {
      console.error("Duplicate failed:", err);
    }
  };

  const filteredAndSortedProjects = useMemo(() => {
    return projects
      .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => {
        if (sortBy === 'newest') return (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0);
        if (sortBy === 'oldest') return (a.updatedAt?.seconds || 0) - (b.updatedAt?.seconds || 0);
        return (a.name || '').localeCompare(b.name || '');
      });
  }, [projects, searchQuery, sortBy]);

  const stats = useMemo(() => [
    { label: 'Active Constructs', value: projects.length, icon: Box, color: 'text-accent' },
    { label: 'Neural Cycles', value: '42.8 T', icon: Zap, color: 'text-purple' },
    { label: 'Cloud Storage', value: '0.8 GB', icon: Globe, color: 'text-green', progress: 12 },
    { label: 'Link Stability', value: '99.9%', icon: Shield, color: 'text-orange' }
  ], [projects.length]);

  const loginSessions = [
    { device: 'macOS Chrome 124.0', location: 'Singapore (AWS_ZONE_1)', time: 'Active Now', current: true },
    { device: 'iOS Safari 17.4', location: 'Jakarta, ID', time: '4 hours ago', current: false },
    { device: 'Windows Edge 122.0', location: 'Singapore', time: 'Last detected: Yesterday', current: false },
  ];

  const recentActivities = [
    { type: 'create', project: 'Neural Core', time: '2 min ago', user: 'You' },
    { type: 'edit', project: 'VibeCraft UI', time: '15 min ago', user: 'You' },
    { type: 'deploy', project: 'API Gateway', time: '1 hour ago', user: 'System' },
    { type: 'security', project: 'Vault Access', time: '3 hours ago', user: 'You' },
  ];

  return (
    <div className="min-h-screen bg-[#000] text-text-main flex flex-col font-sans relative selection:bg-accent/30 selection:text-white overflow-x-hidden">
      {/* Visual Accents */}
      <div className="fixed top-0 right-0 -z-10 w-[1200px] h-[1200px] bg-accent/5 rounded-full blur-[250px] -translate-y-1/2 translate-x-1/2" />
      <div className="fixed bottom-0 left-0 -z-10 w-[900px] h-[900px] bg-purple/10 rounded-full blur-[200px] translate-y-1/2 -translate-x-1/2" />

      {/* Nav */}
      <nav className="h-16 md:h-20 border-b border-white/5 bg-[#000]/60 backdrop-blur-3xl flex items-center justify-between px-4 md:px-10 sticky top-0 z-[60]">
        <div className="flex items-center space-x-4 md:space-x-10">
          <div className="flex items-center space-x-2 md:space-x-3 cursor-pointer group" onClick={() => navigate('/dashboard')}>
            <div className="w-8 h-8 md:w-10 md:h-10 bg-accent rounded-lg md:rounded-xl flex items-center justify-center shadow-[0_0_25px_rgba(97,175,239,0.3)] group-hover:scale-110 transition-transform">
              <Zap className="text-bg-dark w-5 h-5 md:w-6 md:h-6 fill-bg-dark" />
            </div>
            <span className="font-black text-xl md:text-2xl tracking-tighter text-white uppercase italic truncate max-w-[120px] sm:max-w-none">VibeCraft</span>
          </div>
          
          <div className="hidden md:flex items-center space-x-2">
            {['vibes', 'security', 'activity'].map(tab => (
              <button 
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={cn(
                  "px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] transition-all rounded-full border border-transparent",
                  activeTab === tab ? "text-accent border-accent/20 bg-accent/5" : "text-text-muted hover:text-white"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-2 md:space-x-6">
          <Tooltip content="Notifications">
            <button className="p-2 text-text-muted hover:text-white transition-colors relative">
              <Bell className="w-4 h-4 md:w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-accent rounded-full animate-pulse" />
            </button>
          </Tooltip>
          <div className="hidden sm:block h-8 w-px bg-white/10" />
          <div className="hidden sm:flex items-center space-x-3 px-4 py-2 bg-white/5 border border-white/5 rounded-full">
            <div className="w-2 h-2 bg-green rounded-full animate-pulse shadow-[0_0_12px_rgba(152,195,121,0.6)]" />
            <span className="text-[10px] font-black text-white/80 uppercase tracking-widest">{user?.email?.split('@')[0]}</span>
          </div>
          <Tooltip content="Sign Out">
            <button 
              onClick={() => auth.signOut()}
              className="w-10 h-10 bg-red/10 border border-red/20 rounded-xl flex items-center justify-center text-red hover:bg-red hover:text-white transition-all shadow-[0_0_20px_rgba(239,83,80,0.1)] scale-90 md:scale-100"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </Tooltip>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-12 space-y-12 md:space-y-16">
        <AnimatePresence mode="wait">
          {activeTab === 'vibes' ? (
            <motion.div 
              key="vibes" 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -20 }}
              className="space-y-16"
            >
              {/* Hero */}
              <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 md:gap-12">
                <div className="space-y-6 md:space-y-8 flex-1 text-center lg:text-left">
                  <div className="flex flex-wrap gap-3 justify-center lg:justify-start">
                    <span className="px-3 md:px-4 py-1.5 bg-accent/10 border border-accent/20 rounded-full text-accent text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-accent/5">Nexus Console v3.5</span>
                    <span className="px-3 md:px-4 py-1.5 bg-purple/10 border border-purple/20 rounded-full text-purple text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                      <Cpu className="w-3.5 h-3.5" /> Neural Link Active
                    </span>
                  </div>
                  <div className="space-y-4">
                    <h1 className="text-5xl sm:text-7xl md:text-8xl lg:text-8xl font-black text-white tracking-tighter italic leading-none uppercase">
                      The <span className="text-accent underline decoration-[4px] md:decoration-[8px] underline-offset-[8px] md:underline-offset-[12px] decoration-accent/20">Matrix</span>
                    </h1>
                    <p className="text-text-muted font-medium text-lg md:text-2xl max-w-2xl leading-relaxed mx-auto lg:mx-0 font-sans">
                      Initialize new neural constructs and manage existing vibes in the global cloud mesh.
                    </p>
                  </div>
                </div>
                
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowModal(true)}
                  className="w-full sm:w-64 lg:w-72 sm:h-64 lg:h-72 aspect-square bg-accent text-bg-dark rounded-[2.5rem] md:rounded-[3.5rem] font-black text-2xl md:text-3xl shadow-[0_45px_100px_rgba(97,175,239,0.25)] relative overflow-hidden group flex flex-col items-center justify-center space-y-4 md:space-y-6 border-[6px] md:border-[8px] border-white/5 mx-auto lg:mx-0"
                >
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-700" />
                  <div className="w-16 h-16 md:w-20 md:h-20 bg-bg-dark rounded-2xl md:rounded-3xl flex items-center justify-center relative shadow-2xl">
                    <Plus className="w-8 h-8 md:w-10 md:h-10 text-accent transition-transform group-hover:rotate-180 duration-500" />
                  </div>
                  <span className="relative italic tracking-tighter uppercase">Initiate</span>
                </motion.button>
              </header>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
                {stats.map((s, i) => (
                  <motion.div 
                    key={s.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-white/5 border border-white/5 p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] space-y-4 md:space-y-5 hover:bg-white/[0.08] transition-all hover:border-white/10 group"
                  >
                    <div className={cn("w-12 h-12 md:w-14 md:h-14 rounded-xl md:rounded-2xl flex items-center justify-center bg-black/40 border border-white/5 group-hover:scale-110 transition-transform", s.color)}>
                      <s.icon className="w-6 h-6 md:w-7 md:h-7" />
                    </div>
                    <div>
                      <p className="text-[9px] md:text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-1">{s.label}</p>
                      <p className="text-3xl md:text-4xl font-black text-white italic tracking-tighter">{s.value}</p>
                      {s.progress && (
                        <div className="mt-3 w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-accent rounded-full" style={{ width: `${s.progress}%` }} />
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Toolbar */}
              <div className="flex flex-col lg:flex-row gap-4 md:gap-8 items-center bg-white/[0.02] p-3 md:p-4 rounded-[2rem] md:rounded-[3rem] border border-white/5">
                <div className="relative flex-1 group w-full">
                  <Search className="absolute left-6 md:left-8 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-text-muted group-focus-within:text-accent transition-colors" />
                  <input 
                    type="text" 
                    placeholder="Scan construct repository..." 
                    className="w-full bg-black/40 border border-white/5 rounded-2xl md:rounded-[2rem] p-4 md:p-6 pl-14 md:pl-16 focus:outline-none focus:border-accent/40 transition-all text-xs md:text-sm font-bold shadow-2xl"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex bg-black/40 p-1.5 md:p-2 rounded-2xl md:rounded-[2rem] border border-white/5 w-full lg:w-auto overflow-x-auto no-scrollbar">
                  <button 
                    onClick={() => setSortBy('newest')}
                    className={cn("whitespace-nowrap flex-1 lg:flex-none px-6 md:px-8 py-3 md:py-4 rounded-xl md:rounded-[1.5rem] text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all", sortBy === 'newest' ? "bg-accent text-bg-dark shadow-xl" : "text-text-muted hover:text-white")}
                  >
                    Recent
                  </button>
                  <button 
                    onClick={() => setSortBy('name')}
                    className={cn("whitespace-nowrap flex-1 lg:flex-none px-6 md:px-8 py-3 md:py-4 rounded-xl md:rounded-[1.5rem] text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all", sortBy === 'name' ? "bg-accent text-bg-dark shadow-xl" : "text-text-muted hover:text-white")}
                  >
                    Identity
                  </button>
                  <div className="flex ml-2">
                    <Tooltip content="Grid View">
                      <button 
                        onClick={() => setViewMode('grid')}
                        className={cn("p-3 rounded-xl transition-all", viewMode === 'grid' ? "bg-accent/20 text-accent" : "text-text-muted hover:text-white")}
                      >
                        <Grid className="w-5 h-5" />
                      </button>
                    </Tooltip>
                    <Tooltip content="List View">
                      <button 
                        onClick={() => setViewMode('list')}
                        className={cn("p-3 rounded-xl transition-all", viewMode === 'list' ? "bg-accent/20 text-accent" : "text-text-muted hover:text-white")}
                      >
                        <List className="w-5 h-5" />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>

              {/* Projects Matrix */}
              <LayoutGroup>
                {isLoading ? (
                  <div className={cn(
                    "grid gap-6 md:gap-10",
                    viewMode === 'grid' ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
                  )}>
                    {Array(6).fill(0).map((_, i) => (
                      <div key={i} className={cn(
                        "bg-white/5 animate-pulse",
                        viewMode === 'grid' ? "h-64 md:h-80 rounded-[2rem] md:rounded-[3rem]" : "h-24 rounded-2xl"
                      )} />
                    ))}
                  </div>
                ) : filteredAndSortedProjects.length === 0 ? (
                  <div className="col-span-full py-52 bg-white/[0.01] border-4 border-dashed border-white/5 rounded-[4rem] flex flex-col items-center justify-center text-center space-y-8">
                    <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center animate-pulse">
                      <Cpu className="w-12 h-12 text-text-muted opacity-20" />
                    </div>
                    <div className="space-y-4">
                      <h2 className="text-white font-black text-4xl italic tracking-tighter uppercase">Abyssal Silence</h2>
                      <p className="text-text-muted font-medium text-xl">The matrix is currently empty. Initiate your first construct.</p>
                    </div>
                    <button 
                      onClick={() => setShowModal(true)}
                      className="px-12 py-6 bg-accent text-bg-dark font-black rounded-[2rem] hover:brightness-110 active:scale-95 transition-all shadow-2xl"
                    >
                      INITIALIZE NEXUS
                    </button>
                  </div>
                ) : (
                  <motion.div 
                    layout
                    className={cn(
                      "gap-6 md:gap-10",
                      viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col space-y-4"
                    )}
                  >
                    {filteredAndSortedProjects.map((project, i) => (
                      viewMode === 'grid' ? (
                        <motion.div
                          key={project.id}
                          layoutId={project.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ delay: i * 0.05 }}
                          className="group bg-[#16191e] border border-white/5 p-8 md:p-12 rounded-[2.5rem] md:rounded-[3.5rem] cursor-pointer hover:border-accent/40 hover:shadow-[0_40px_80px_rgba(0,0,0,0.8)] transition-all duration-700 relative flex flex-col h-64 md:h-80 overflow-hidden"
                          onClick={() => navigate(`/editor/${project.id}`)}
                        >
                          <div className="absolute inset-0 bg-gradient-to-br from-accent/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                          
                          <div className="absolute top-6 md:top-10 right-6 md:right-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-all translate-y-4 group-hover:translate-y-0 z-10">
                            <Tooltip content="Rename">
                              <button 
                                onClick={(e) => startRename(e, project)} 
                                className="w-10 h-10 md:w-14 md:h-14 bg-white/10 border border-white/20 text-white hover:bg-white/20 rounded-xl md:rounded-2xl flex items-center justify-center transition-all"
                              >
                                <Edit3 className="w-4 h-4 md:w-5 md:h-5" />
                              </button>
                            </Tooltip>
                            <Tooltip content="Duplicate">
                              <button 
                                onClick={(e) => duplicateProject(e, project)} 
                                className="w-10 h-10 md:w-14 md:h-14 bg-white/10 border border-white/20 text-white hover:bg-white/20 rounded-xl md:rounded-2xl flex items-center justify-center transition-all"
                              >
                                <Copy className="w-4 h-4 md:w-5 md:h-5" />
                              </button>
                            </Tooltip>
                            <Tooltip content="Delete">
                              <button 
                                onClick={(e) => deleteProject(e, project.id)} 
                                className="w-10 h-10 md:w-14 md:h-14 bg-red/10 border border-red/20 text-red hover:bg-red hover:text-white rounded-xl md:rounded-2xl flex items-center justify-center transition-all"
                              >
                                <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                              </button>
                            </Tooltip>
                          </div>
   
                          <div className="w-16 h-16 md:w-24 md:h-24 bg-white/5 rounded-2xl md:rounded-[2.5rem] flex items-center justify-center mb-6 md:mb-10 relative border border-white/5 group-hover:border-accent/20 transition-all group-hover:scale-105">
                            <Folder className="w-8 h-8 md:w-12 md:h-12 text-accent" />
                          </div>
                          
                          {editingProjectId === project.id ? (
                            <form onSubmit={(e) => handleRename(e, project.id)} className="relative z-20" onClick={(e) => e.stopPropagation()}>
                              <input
                                autoFocus
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                onBlur={() => setEditingProjectId(null)}
                                className="w-full bg-black/60 border border-accent rounded-xl p-2 text-xl font-black text-white italic tracking-tighter uppercase outline-none"
                              />
                            </form>
                          ) : (
                            <h3 className="text-xl md:text-3xl font-black text-white italic tracking-tighter group-hover:text-accent transition-colors leading-none mb-3 md:mb-4 relative line-clamp-1 uppercase">
                              {project.name}
                            </h3>
                          )}
                          
                          <div className="mt-auto flex items-center justify-between pt-6 md:pt-8 border-t border-white/5 relative">
                            <div className="flex items-center space-x-2 md:space-x-3 text-[9px] md:text-[11px] font-black text-text-muted uppercase tracking-widest">
                              <Clock className="w-3.5 h-3.5 md:w-4 h-4 text-accent/60" />
                              <span className="truncate">{project.updatedAt?.seconds ? new Date(project.updatedAt.seconds * 1000).toLocaleDateString() : 'Syncing...'}</span>
                            </div>
                            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-accent group-hover:text-bg-dark transition-all">
                              <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
                            </div>
                          </div>
                        </motion.div>
                      ) : (
                        // List view
                        <motion.div
                          key={project.id}
                          layoutId={project.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          className="group bg-[#16191e] border border-white/5 p-4 md:p-6 rounded-2xl cursor-pointer hover:border-accent/40 hover:bg-[#1a1e24] transition-all flex items-center gap-4 md:gap-8"
                          onClick={() => navigate(`/editor/${project.id}`)}
                        >
                          <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center border border-white/5 group-hover:border-accent/20 transition-all">
                            <Folder className="w-6 h-6 text-accent" />
                          </div>
                          <div className="flex-1 min-w-0">
                            {editingProjectId === project.id ? (
                              <form onSubmit={(e) => handleRename(e, project.id)} className="relative z-20" onClick={(e) => e.stopPropagation()}>
                                <input
                                  autoFocus
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  onBlur={() => setEditingProjectId(null)}
                                  className="w-full bg-black/60 border border-accent rounded-lg p-1 text-lg font-black text-white italic tracking-tighter uppercase outline-none"
                                />
                              </form>
                            ) : (
                              <h3 className="text-lg md:text-xl font-black text-white italic tracking-tighter group-hover:text-accent transition-colors line-clamp-1 uppercase">
                                {project.name}
                              </h3>
                            )}
                            <div className="flex items-center space-x-2 text-[9px] font-black text-text-muted uppercase tracking-widest mt-1">
                              <Clock className="w-3 h-3 text-accent/60" />
                              <span>{project.updatedAt?.seconds ? new Date(project.updatedAt.seconds * 1000).toLocaleDateString() : 'Syncing...'}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Tooltip content="Rename">
                              <button onClick={(e) => startRename(e, project)} className="p-2 hover:bg-white/10 rounded-lg text-text-muted hover:text-white">
                                <Edit3 className="w-4 h-4" />
                              </button>
                            </Tooltip>
                            <Tooltip content="Duplicate">
                              <button onClick={(e) => duplicateProject(e, project)} className="p-2 hover:bg-white/10 rounded-lg text-text-muted hover:text-white">
                                <Copy className="w-4 h-4" />
                              </button>
                            </Tooltip>
                            <Tooltip content="Delete">
                              <button onClick={(e) => deleteProject(e, project.id)} className="p-2 hover:bg-red/10 rounded-lg text-text-muted hover:text-red">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </Tooltip>
                            <ChevronRight className="w-5 h-5 text-text-muted group-hover:text-accent transition-colors ml-2" />
                          </div>
                        </motion.div>
                      )
                    ))}
                  </motion.div>
                )}
              </LayoutGroup>
            </motion.div>
          ) : activeTab === 'security' ? (
            <motion.div 
              key="security" 
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, x: -20 }}
              className="space-y-16"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                <section className="space-y-10">
                  <div className="space-y-4">
                    <h2 className="text-6xl font-black text-white italic tracking-tighter uppercase">Link Integrity</h2>
                    <p className="text-text-muted font-medium text-xl leading-relaxed">Secure your neural connection with advanced biometric and encryption protocols.</p>
                  </div>

                  <div className="bg-white/5 border border-white/5 rounded-[3rem] p-10 space-y-10">
                    <div className="flex items-center justify-between group">
                      <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-purple/10 border border-purple/20 rounded-2xl flex items-center justify-center text-purple shadow-lg">
                          <Shield className="w-8 h-8" />
                        </div>
                        <div>
                          <p className="text-white text-xl font-bold uppercase tracking-tight italic">Elite Security (MFA)</p>
                          <p className="text-sm text-text-muted font-medium mt-1">Biometric or hardware RSA link integration</p>
                        </div>
                      </div>
                      <button className="px-8 py-3 bg-purple text-white font-black rounded-2xl text-[11px] hover:brightness-110 transition-all uppercase tracking-[0.2em] shadow-xl">Enable</button>
                    </div>

                    <div className="h-px bg-white/5" />

                    <div className="flex items-center justify-between opacity-40">
                      <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-accent/10 border border-accent/20 rounded-2xl flex items-center justify-center text-accent">
                          <Star className="w-8 h-8" />
                        </div>
                        <div>
                          <p className="text-white text-xl font-bold uppercase tracking-tight italic">Quantum Vault</p>
                          <p className="text-sm text-text-muted font-medium mt-1">Zero-knowledge proof repository encryption</p>
                        </div>
                      </div>
                      <div className="text-[10px] font-black text-accent uppercase tracking-widest py-2 px-4 bg-accent/5 rounded-full">Protocol Pending</div>
                    </div>
                  </div>
                </section>

                <section className="space-y-10">
                  <div className="space-y-4">
                    <h2 className="text-6xl font-black text-white italic tracking-tighter uppercase">Verified Nodes</h2>
                    <p className="text-text-muted font-medium text-xl">Manage all endpoints currently connected to your master interface.</p>
                  </div>

                  <div className="space-y-6">
                    {loginSessions.map((session, i) => (
                      <div key={i} className="bg-white/5 border border-white/5 p-8 rounded-[2.5rem] flex items-center justify-between group hover:bg-white/[0.08] transition-all relative overflow-hidden">
                        {session.current && <div className="absolute top-0 left-0 w-1 h-full bg-accent" />}
                        <div className="flex items-center gap-6">
                          <div className={cn("w-3 h-3 rounded-full", session.current ? "bg-green animate-pulse shadow-[0_0_15px_rgba(152,195,121,0.8)]" : "bg-text-muted/20")} />
                          <div>
                            <p className="text-white font-black text-lg italic tracking-tight uppercase">{session.device}</p>
                            <p className="text-[11px] text-text-muted font-bold uppercase tracking-[0.2em] mt-1">{session.location} • {session.time}</p>
                          </div>
                        </div>
                        {!session.current && (
                          <button className="text-red text-[11px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all hover:underline underline-offset-4">Revoke Access</button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="activity" 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -20 }}
              className="space-y-16"
            >
              <div className="space-y-4">
                <h2 className="text-6xl font-black text-white italic tracking-tighter uppercase">Activity Stream</h2>
                <p className="text-text-muted font-medium text-xl">Real-time neural event monitoring.</p>
              </div>

              <div className="bg-white/5 border border-white/5 rounded-[3rem] p-8 md:p-12 divide-y divide-white/5">
                {recentActivities.map((act, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="py-6 first:pt-0 last:pb-0 flex items-center gap-6"
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center",
                      act.type === 'create' ? "bg-green/10 text-green" :
                      act.type === 'edit' ? "bg-accent/10 text-accent" :
                      act.type === 'deploy' ? "bg-purple/10 text-purple" :
                      "bg-orange/10 text-orange"
                    )}>
                      {act.type === 'create' ? <Plus className="w-5 h-5" /> :
                       act.type === 'edit' ? <Edit3 className="w-5 h-5" /> :
                       act.type === 'deploy' ? <ExternalLink className="w-5 h-5" /> :
                       <Shield className="w-5 h-5" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-bold">
                        <span className="text-accent">{act.user}</span> {act.type}ed <span className="italic">{act.project}</span>
                      </p>
                      <p className="text-[11px] font-black text-text-muted uppercase tracking-widest mt-1">{act.time}</p>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-green/60" />
                  </motion.div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white/5 border border-white/5 rounded-[2.5rem] p-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <BarChart3 className="w-6 h-6 text-accent" />
                    <h3 className="text-white font-black text-xl uppercase italic">Deployment Frequency</h3>
                  </div>
                  <div className="h-40 flex items-end gap-2">
                    {[40, 70, 45, 90, 60, 80, 50].map((h, i) => (
                      <div key={i} className="flex-1 bg-accent/20 rounded-t-lg relative group">
                        <motion.div 
                          initial={{ height: 0 }}
                          animate={{ height: `${h}%` }}
                          transition={{ delay: i * 0.05 }}
                          className="absolute bottom-0 w-full bg-accent rounded-t-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-white/5 border border-white/5 rounded-[2.5rem] p-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <HardDrive className="w-6 h-6 text-purple" />
                    <h3 className="text-white font-black text-xl uppercase italic">Storage Allocation</h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1">
                        <span className="text-text-muted">Projects</span>
                        <span className="text-white">0.5 GB / 2 GB</span>
                      </div>
                      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full w-1/4 bg-accent rounded-full" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1">
                        <span className="text-text-muted">Assets</span>
                        <span className="text-white">0.3 GB / 1 GB</span>
                      </div>
                      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full w-[30%] bg-purple rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-[#000]/80 backdrop-blur-2xl">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="w-full max-w-xl bg-[#16191e] border border-white/10 p-12 rounded-[4rem] shadow-[0_60px_150px_rgba(0,0,0,0.9)] relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-accent/30" />
              <div className="flex items-center justify-between mb-12">
                <div className="space-y-2">
                  <h2 className="text-5xl font-black text-white italic tracking-tighter uppercase leading-none">New Link</h2>
                  <p className="text-[11px] text-text-muted font-bold uppercase tracking-[0.3em] opacity-60">Initializing Neural Construct</p>
                </div>
                <button onClick={() => setShowModal(false)} className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center text-text-muted hover:text-white transition-all hover:rotate-90">
                  <X className="w-7 h-7" />
                </button>
              </div>
              <form onSubmit={handleCreateProject} className="space-y-10">
                <div className="space-y-6">
                  <label className="block text-[11px] font-black text-text-muted uppercase tracking-[0.4em] ml-2">Construct Identity</label>
                  <input
                    autoFocus
                    required
                    placeholder="e.g. Project Genesis"
                    className="w-full bg-black/60 border border-white/10 rounded-3xl p-8 text-xl text-white focus:outline-none focus:border-accent transition-all font-black italic tracking-tighter placeholder:text-text-muted/10"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                  />
                </div>
                <div className="flex gap-6">
                  <button 
                    type="button" 
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-6 bg-white/5 text-text-muted font-black rounded-3xl hover:bg-white/10 transition-all text-[11px] uppercase tracking-widest"
                  >
                    Abort
                  </button>
                  <button 
                    type="submit"
                    disabled={isCreating}
                    className="flex-[2] py-6 bg-accent text-bg-dark font-black rounded-3xl hover:brightness-110 active:scale-95 transition-all text-xl italic tracking-tighter shadow-2xl flex items-center justify-center gap-4 group"
                  >
                    {isCreating ? <Loader2 className="w-8 h-8 animate-spin" /> : <Zap className="w-8 h-8 group-hover:fill-bg-dark group-hover:scale-125 transition-all" />}
                    <span>{isCreating ? 'SYNCING...' : 'INITIATE LINK'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer Details */}
      <footer className="h-20 border-t border-white/5 flex items-center justify-between px-12 bg-black/[0.4]">
        <div className="flex items-center space-x-6">
          <p className="text-[10px] font-black text-text-muted/40 uppercase tracking-[0.3em]">Nexus v3.5.21_stable</p>
          <div className="h-4 w-px bg-white/5" />
          <p className="text-[10px] font-black text-accent uppercase tracking-[0.3em]">All Neural Links Secure</p>
        </div>
        <div className="flex items-center space-x-2 text-[10px] font-black text-text-muted/30 uppercase tracking-[0.3em]">
          <span>Encryption Protocol: AES-XTS-256</span>
          <Shield className="w-3.5 h-3.5" />
        </div>
      </footer>
    </div>
  );
}