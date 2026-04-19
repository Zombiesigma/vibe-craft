import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Code2,
  Files,
  Search,
  GitBranch,
  Box,
  X,
  Plus,
  Zap,
  Shield,
  Layout,
  Cpu,
  RefreshCw,
  Maximize2,
  Trash2,
  Download,
  Mic,
  MicOff,
  Eye,
  History,
  CheckCircle2,
  AlertCircle,
  Users,
  ChevronLeft,
  Terminal as TerminalIcon,
  PanelLeft,
  PanelRight,
  Monitor,
  Rocket,
  Settings as SettingsIcon,
  MessageSquare,
  Sparkles,
  Command,
  MoreVertical,
  Minus,
  Loader2,
  Folder,
  FolderOpen,
  File,
  Save,
  Upload,
  Volume2,
  VolumeX,
  FolderPlus,
  Github,
  SplitSquareVertical,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Editor from '@monaco-editor/react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { parseDiff, Diff, Hunk } from 'react-diff-view';
import 'react-diff-view/style/index.css';
import * as jsdiff from 'diff';
import { io, Socket } from 'socket.io-client';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { generateCodeSuggestion, explainCode, generateRefactor } from '../services/geminiService';
import { db } from '../lib/firebase';
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { useParams, useNavigate } from 'react-router-dom';
import { Octokit } from '@octokit/rest';

// Utility untuk merge className Tailwind
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Tipe data untuk file
interface FileNode {
  name: string;
  content: string;
  language: string;
}

// Tipe untuk pesan chat
interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

// Konfigurasi GitHub dari environment variables
const GITHUB_TOKEN = import.meta.env.VITE_GITHUB_TOKEN;
const GITHUB_OWNER = import.meta.env.VITE_GITHUB_OWNER;
const GITHUB_REPO = import.meta.env.VITE_GITHUB_REPO;
const GITHUB_BRANCH = import.meta.env.VITE_GITHUB_BRANCH || 'main';

// Inisialisasi Octokit jika token tersedia
const octokit = GITHUB_TOKEN ? new Octokit({ auth: GITHUB_TOKEN }) : null;

export default function EditorPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  // --- State Layout & UI ---
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [terminalVisible, setTerminalVisible] = useState(true);
  const [aiChatVisible, setAiChatVisible] = useState(true);
  const [zenMode, setZenMode] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'files' | 'search' | 'git' | 'settings'>('files');
  const [livePreview, setLivePreview] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [autoSyncGit, setAutoSyncGit] = useState(true);
  const [splitEditor, setSplitEditor] = useState(false);
  const [secondaryFile, setSecondaryFile] = useState<string | null>(null);
  const [aiModel, setAiModel] = useState<'gemini' | 'claude' | 'gpt-4'>('gemini');

  // --- State Data & AI ---
  const [files, setFiles] = useState<FileNode[]>([]);
  const [activeFile, setActiveFile] = useState<string>('');
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [baseFiles, setBaseFiles] = useState<FileNode[]>([]);
  const [pendingChanges, setPendingChanges] = useState<{ name: string; content: string }[]>([]);
  const [autoApply, setAutoApply] = useState(false);
  const [showDiff, setShowDiff] = useState<string | null>(null);
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FileNode[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['/']));

  // --- State Chat AI ---
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: 'system',
      content: 'Neural Link Established. Vibe Assistant ready for protocol execution.',
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  // --- State Voice & Terminal ---
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  // --- Refs ---
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const editorRef = useRef<any>(null);
  const secondaryEditorRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- File saat ini (memoized) ---
  const currentFile = useMemo(
    () => files.find((f) => f.name === activeFile) || files[0] || { name: 'App.tsx', content: '', language: 'typescript' },
    [files, activeFile]
  );

  const secondaryFileData = useMemo(
    () => (secondaryFile ? files.find((f) => f.name === secondaryFile) : null),
    [files, secondaryFile]
  );

  // --- Firebase: Load project files ---
  useEffect(() => {
    if (!projectId) return;
    const unsub = onSnapshot(
      doc(db, 'projects', projectId),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.files) {
            setFiles(data.files);
            if (baseFiles.length === 0) setBaseFiles(data.files);
            if (data.files.length > 0) {
              const firstFile = data.files[0].name;
              setActiveFile(firstFile);
              setOpenTabs([firstFile]);
            }
          }
        }
      },
      (error) => {
        console.error('Firestore Error:', error);
      }
    );
    return () => unsub();
  }, [projectId, baseFiles.length]);

  // --- Simpan perubahan ke Firebase ---
  const persistToFirebase = useCallback(
    async (newFiles: FileNode[]) => {
      if (!projectId) return;
      try {
        await setDoc(
          doc(db, 'projects', projectId),
          {
            files: newFiles,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (e) {
        console.error('Sync Failure:', e);
      }
    },
    [projectId]
  );

  // --- Fungsi untuk push ke GitHub ---
  const pushToGitHub = useCallback(
    async (filesToCommit: FileNode[], commitMessage: string = 'Update project files') => {
      if (!octokit || !GITHUB_OWNER || !GITHUB_REPO) {
        console.warn('GitHub integration not configured. Check .env variables.');
        return;
      }

      try {
        const { data: refData } = await octokit.git.getRef({
          owner: GITHUB_OWNER,
          repo: GITHUB_REPO,
          ref: `heads/${GITHUB_BRANCH}`,
        });
        const latestCommitSha = refData.object.sha;

        const { data: commitData } = await octokit.git.getCommit({
          owner: GITHUB_OWNER,
          repo: GITHUB_REPO,
          commit_sha: latestCommitSha,
        });
        const baseTreeSha = commitData.tree.sha;

        const treeItems = await Promise.all(
          filesToCommit.map(async (file) => {
            const { data: blobData } = await octokit.git.createBlob({
              owner: GITHUB_OWNER,
              repo: GITHUB_REPO,
              content: file.content,
              encoding: 'utf-8',
            });
            return {
              path: file.name,
              mode: '100644' as const,
              type: 'blob' as const,
              sha: blobData.sha,
            };
          })
        );

        const { data: newTree } = await octokit.git.createTree({
          owner: GITHUB_OWNER,
          repo: GITHUB_REPO,
          base_tree: baseTreeSha,
          tree: treeItems,
        });

        const { data: newCommit } = await octokit.git.createCommit({
          owner: GITHUB_OWNER,
          repo: GITHUB_REPO,
          message: `[VibeCraft] ${commitMessage}`,
          tree: newTree.sha,
          parents: [latestCommitSha],
        });

        await octokit.git.updateRef({
          owner: GITHUB_OWNER,
          repo: GITHUB_REPO,
          ref: `heads/${GITHUB_BRANCH}`,
          sha: newCommit.sha,
        });

        console.log('✅ Successfully pushed to GitHub');
        setChatMessages((prev) => [
          ...prev,
          {
            role: 'system',
            content: `✅ Synced to GitHub: ${commitMessage}`,
            timestamp: new Date(),
          },
        ]);
      } catch (error: any) {
        console.error('GitHub push error:', error);
        setChatMessages((prev) => [
          ...prev,
          {
            role: 'system',
            content: `❌ GitHub sync failed: ${error.message}`,
            timestamp: new Date(),
          },
        ]);
      }
    },
    []
  );

  // --- Handler perubahan editor ---
  const handleEditorChange = (val: string | undefined, fileName: string) => {
    if (val === undefined) return;
    const next = files.map((f) => (f.name === fileName ? { ...f, content: val } : f));
    setFiles(next);
    persistToFirebase(next);

    if (autoSyncGit) {
      const timeoutId = setTimeout(() => {
        const changedFile = next.find((f) => f.name === fileName);
        if (changedFile) {
          pushToGitHub([changedFile], `Update ${fileName}`);
        }
      }, 2000);
      return () => clearTimeout(timeoutId);
    }
  };

  // --- Buka file (tab) ---
  const openFile = useCallback((fileName: string, asSecondary: boolean = false) => {
    if (asSecondary) {
      setSecondaryFile(fileName);
    } else {
      setActiveFile(fileName);
      setOpenTabs((prev) => (prev.includes(fileName) ? prev : [...prev, fileName]));
    }
  }, []);

  // --- Tutup tab (tidak menghapus file) ---
  const closeTab = useCallback((fileName: string) => {
    setOpenTabs((prev) => prev.filter((t) => t !== fileName));
    if (activeFile === fileName) {
      const remaining = openTabs.filter((t) => t !== fileName);
      setActiveFile(remaining.length > 0 ? remaining[remaining.length - 1] : '');
    }
    if (secondaryFile === fileName) {
      setSecondaryFile(null);
    }
  }, [activeFile, openTabs]);

  // --- Toggle folder expand/collapse ---
  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  // --- Buat file baru ---
  const handleCreateFile = () => {
    if (!newItemName.trim()) return;
    const name = newItemName.trim();
    const lang = name.endsWith('.js')
      ? 'javascript'
      : name.endsWith('.css')
      ? 'css'
      : name.endsWith('.tsx') || name.endsWith('.ts')
      ? 'typescript'
      : name.endsWith('.html')
      ? 'html'
      : 'plaintext';
    const next = [...files, { name, content: '', language: lang }];
    setFiles(next);
    openFile(name);
    persistToFirebase(next);
    setIsCreatingFile(false);
    setNewItemName('');

    if (autoSyncGit) {
      pushToGitHub([{ name, content: '', language: lang }], `Create ${name}`);
    }
  };

  // --- Buat folder baru ---
  const handleCreateFolder = () => {
    if (!newItemName.trim()) return;
    const folderPath = newItemName.trim().replace(/\/$/, '');
    const gitkeepPath = `${folderPath}/.gitkeep`;
    const folderExists = files.some((f) => f.name.startsWith(folderPath + '/'));
    if (folderExists) {
      alert('Folder already exists');
      return;
    }
    const next = [...files, { name: gitkeepPath, content: '', language: 'plaintext' }];
    setFiles(next);
    persistToFirebase(next);
    setIsCreatingFolder(false);
    setNewItemName('');

    // Expand parent folder
    const parentPath = folderPath.substring(0, folderPath.lastIndexOf('/')) || '/';
    setExpandedFolders((prev) => new Set(prev).add(parentPath));

    if (autoSyncGit) {
      pushToGitHub([{ name: gitkeepPath, content: '', language: 'plaintext' }], `Create folder ${folderPath}`);
    }
  };

  // --- Hapus file atau folder ---
  const handleDeleteItem = (itemName: string, isFolder: boolean = false) => {
    let next: FileNode[];
    if (isFolder) {
      next = files.filter((f) => !f.name.startsWith(itemName + '/'));
    } else {
      next = files.filter((f) => f.name !== itemName);
    }
    setFiles(next);
    // Tutup tab yang terkait
    if (isFolder) {
      setOpenTabs((prev) => prev.filter((t) => !t.startsWith(itemName + '/')));
      if (activeFile.startsWith(itemName + '/')) {
        setActiveFile(next.length > 0 ? next[0].name : '');
      }
      if (secondaryFile?.startsWith(itemName + '/')) {
        setSecondaryFile(null);
      }
    } else {
      closeTab(itemName);
    }
    persistToFirebase(next);

    if (autoSyncGit) {
      pushToGitHub(next, `Delete ${isFolder ? 'folder' : 'file'} ${itemName}`);
    }
  };

  // --- Upload file ---
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles) return;
    const newFiles: FileNode[] = [];
    for (let i = 0; i < uploadedFiles.length; i++) {
      const file = uploadedFiles[i];
      const content = await file.text();
      const name = file.webkitRelativePath || file.name;
      const lang = name.endsWith('.js')
        ? 'javascript'
        : name.endsWith('.css')
        ? 'css'
        : name.endsWith('.tsx') || name.endsWith('.ts')
        ? 'typescript'
        : name.endsWith('.html')
        ? 'html'
        : 'plaintext';
      newFiles.push({ name, content, language: lang });
    }
    const fileMap = new Map(files.map((f) => [f.name, f]));
    newFiles.forEach((f) => fileMap.set(f.name, f));
    const next = Array.from(fileMap.values());
    setFiles(next);
    if (!activeFile && next.length > 0) openFile(next[0].name);
    persistToFirebase(next);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (autoSyncGit) {
      pushToGitHub(newFiles, `Upload ${newFiles.length} file(s)`);
    }
  };

  // --- Pencarian file ---
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const query = searchQuery.toLowerCase();
    const results = files.filter(
      (f) => f.name.toLowerCase().includes(query) || f.content.toLowerCase().includes(query)
    );
    setSearchResults(results);
  }, [searchQuery, files]);

  // --- Voice Recognition ---
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setVoiceSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage((prev) => prev + ' ' + transcript);
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  // --- Struktur folder untuk Explorer ---
  const getExplorerTree = () => {
    const tree: Record<string, { files: FileNode[]; subfolders: Set<string> }> = {
      '/': { files: [], subfolders: new Set() },
    };
    files.forEach((f) => {
      const parts = f.name.split('/');
      if (parts.length === 1) {
        tree['/'].files.push(f);
      } else {
        let currentPath = '';
        for (let i = 0; i < parts.length - 1; i++) {
          const parentPath = currentPath || '/';
          const folderName = parts[i];
          const fullFolderPath = currentPath ? `${currentPath}/${folderName}` : folderName;

          if (!tree[parentPath]) {
            tree[parentPath] = { files: [], subfolders: new Set() };
          }
          tree[parentPath].subfolders.add(fullFolderPath);

          if (!tree[fullFolderPath]) {
            tree[fullFolderPath] = { files: [], subfolders: new Set() };
          }

          currentPath = fullFolderPath;
        }
        const folderPath = parts.slice(0, -1).join('/') || '/';
        if (!tree[folderPath]) {
          tree[folderPath] = { files: [], subfolders: new Set() };
        }
        tree[folderPath].files.push(f);
      }
    });
    return tree;
  };

  // --- Git Changes ---
  const getGitChanges = () => {
    const changes: { name: string; type: 'modified' | 'added' | 'deleted' }[] = [];
    files.forEach((f) => {
      const base = baseFiles.find((b) => b.name === f.name);
      if (!base) changes.push({ name: f.name, type: 'added' });
      else if (base.content !== f.content) changes.push({ name: f.name, type: 'modified' });
    });
    baseFiles.forEach((b) => {
      if (!files.find((f) => f.name === b.name)) changes.push({ name: b.name, type: 'deleted' });
    });
    return changes;
  };

  // --- Render Diff ---
  const renderDiff = (fileName: string) => {
    const oldFile = baseFiles.find((f) => f.name === fileName);
    const newFile = files.find((f) => f.name === fileName);
    const oldContent = oldFile?.content || '';
    const newContent = newFile?.content || '';
    const patch = jsdiff.createPatch(fileName, oldContent, newContent);
    const [diff] = parseDiff(patch);
    if (!diff) return <div className="p-10 text-center text-[#858585]">No changes detected in module.</div>;
    return (
      <div className="bg-[#1e1e1e] p-4 rounded-lg overflow-x-auto custom-scrollbar border border-[#2b2b2b]">
        <h4 className="text-[11px] font-bold text-[#4fc1ff] mb-4 uppercase tracking-widest flex items-center gap-2">
          <GitBranch className="w-4 h-4" />
          Neural Diff: {fileName}
        </h4>
        <Diff viewType="unified" diff={diff}>
          {(hunks) => hunks.map((hunk) => <Hunk key={hunk.content} hunk={hunk} />)}
        </Diff>
      </div>
    );
  };

  // --- Parse perubahan dari AI ---
  const parseAIChanges = (content: string) => {
    const changes: { name: string; content: string }[] = [];
    const fileRegex = /### FILE: ([\w.\/-]+)\s+```[\w]*\n([\s\S]*?)```/g;
    let match;
    while ((match = fileRegex.exec(content)) !== null) {
      changes.push({ name: match[1], content: match[2].trim() });
    }
    return changes;
  };

  // --- Terapkan perubahan ke file ---
  const applyChanges = (changes: { name: string; content: string }[]) => {
    let next = [...files];
    changes.forEach((change) => {
      const index = next.findIndex((f) => f.name === change.name);
      const lang = change.name.endsWith('.js')
        ? 'javascript'
        : change.name.endsWith('.css')
        ? 'css'
        : change.name.endsWith('.tsx') || change.name.endsWith('.ts')
        ? 'typescript'
        : change.name.endsWith('.html')
        ? 'html'
        : 'plaintext';
      if (index !== -1) {
        next[index] = { ...next[index], content: change.content };
      } else {
        next.push({ name: change.name, content: change.content, language: lang });
      }
    });
    setFiles(next);
    persistToFirebase(next);
    setPendingChanges([]);

    if (autoSyncGit) {
      pushToGitHub(
        changes.map((c) => ({ ...c, language: 'plaintext' })),
        'Apply AI suggested changes'
      );
    }
  };

  // --- Kirim pesan ke AI ---
  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;
    const q = inputMessage.trim();
    setChatMessages((prev) => [...prev, { role: 'user', content: q, timestamp: new Date() }]);
    setInputMessage('');
    setIsProcessingAI(true);
    try {
      // Panggil service dengan parameter model
      const suggestion = await generateCodeSuggestion(currentFile.content, q, aiModel);
      const changes = parseAIChanges(suggestion);
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: suggestion || 'Thinking...', timestamp: new Date() },
      ]);
      if (changes.length > 0) {
        if (autoApply) {
          applyChanges(changes);
        } else {
          setPendingChanges(changes);
        }
      }
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        { role: 'system', content: 'Connection Interrupted.', timestamp: new Date() },
      ]);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // --- Aksi AI dari toolbar ---
  const handleAIAction = async (action: 'refactor' | 'explain') => {
    if (!editorRef.current) return;
    const selection = editorRef.current.getSelection();
    const selectedText = editorRef.current.getModel()?.getValueInRange(selection);
    if (!selectedText) {
      setChatMessages((prev) => [
        ...prev,
        { role: 'system', content: 'Protocol Error: No code segments isolated for analysis.', timestamp: new Date() },
      ]);
      return;
    }
    setIsProcessingAI(true);
    setAiChatVisible(true);
    try {
      if (action === 'explain') {
        setChatMessages((prev) => [
          ...prev,
          { role: 'user', content: `Explain this fragment:\n\`\`\`\n${selectedText}\n\`\`\``, timestamp: new Date() },
        ]);
        const explanation = await explainCode(selectedText, aiModel);
        setChatMessages((prev) => [
          ...prev,
          { role: 'assistant', content: explanation || 'Neural failure: Unable to parse logic.', timestamp: new Date() },
        ]);
      } else {
        setChatMessages((prev) => [
          ...prev,
          { role: 'user', content: `Optimize this segment:\n\`\`\`\n${selectedText}\n\`\`\``, timestamp: new Date() },
        ]);
        const refactored = await generateRefactor(selectedText, currentFile.content, aiModel);
        if (refactored) {
          const codeOnly = refactored.replace(/```[\w]*\n/, '').replace(/```$/, '');
          const changes = [{ name: activeFile, content: codeOnly }];
          setChatMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: `Refinement strategy formulated for ${activeFile}. Review suggested modules below.`,
              timestamp: new Date(),
            },
          ]);
          if (autoApply) {
            applyChanges(changes);
          } else {
            setPendingChanges(changes);
          }
        }
      }
    } catch (err) {
      console.error('Neural Sync Error:', err);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // --- Deploy (mock) ---
  const handleDeploy = () => {
    setIsDeploying(true);
    xtermRef.current?.writeln('\r\n\x1b[33m[Nexus] Initiating Deployment Protocol...\x1b[0m');
    xtermRef.current?.writeln('\x1b[34m[Nexus] Compiling Matrix Assets...\x1b[0m');
    setTimeout(() => {
      xtermRef.current?.writeln('\x1b[32m[Nexus] Deployment Successful. Global Edge Replicated.\x1b[0m');
      xtermRef.current?.writeln('\x1b[36m[Nexus] URL: https://vibecraft.app/vibe-stream-v3\x1b[0m');
      setIsDeploying(false);
    }, 3000);
  };

  // --- Preview URL ---
  const previewUrl = useMemo(() => {
    const indexFile = files.find((f) => f.name === 'index.html');
    if (indexFile) {
      const blob = new Blob([indexFile.content], { type: 'text/html' });
      return URL.createObjectURL(blob);
    }
    return '';
  }, [files]);

  // --- Terminal & Socket Setup ---
  useEffect(() => {
    if (!terminalRef.current || !terminalVisible) return;
    const term = new Terminal({
      theme: {
        background: '#000000',
        foreground: '#e2e8f0',
        cursor: '#61afef',
        selectionBackground: 'rgba(97, 175, 239, 0.3)',
      },
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 13,
      fontWeight: 'normal',
      cursorBlink: true,
      cursorStyle: 'underline',
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    setTimeout(() => fitAddon.fit(), 100);
    xtermRef.current = term;

    // Koneksi ke server terminal (sesuaikan port)
    socketRef.current = io('http://localhost:3001');
    socketRef.current.emit('join-project', projectId);

    socketRef.current.on('terminal-output', (data) => term.write(data));
    socketRef.current.on('terminal-prompt', (prompt) => {
      term.write(`\x1b[32m➜\x1b[0m \x1b[34m${prompt}\x1b[0m `);
    });

    let currentInput = '';
    term.onData((data) => {
      if (data === '\r') {
        const cmd = currentInput.trim();
        if (cmd) {
          term.write('\r\n');
          socketRef.current?.emit('terminal-input', cmd);
        } else {
          socketRef.current?.emit('terminal-input', '');
        }
        currentInput = '';
      } else if (data === '\x7F') {
        if (currentInput.length > 0) {
          currentInput = currentInput.slice(0, -1);
          term.write('\b \b');
        }
      } else {
        currentInput += data;
        term.write(data);
      }
    });

    const observer = new ResizeObserver(() => {
      if (terminalRef.current && terminalRef.current.clientWidth > 0) {
        fitAddon.fit();
        socketRef.current?.emit('resize', { cols: term.cols, rows: term.rows });
      }
    });
    observer.observe(terminalRef.current);

    return () => {
      observer.disconnect();
      term.dispose();
      socketRef.current?.disconnect();
    };
  }, [projectId, terminalVisible]);

  // --- Render Folder Tree (Collapsible) ---
  const renderFolderTree = (path: string, level: number = 0) => {
    const tree = getExplorerTree();
    const node = tree[path];
    if (!node) return null;

    const folderName = path === '/' ? 'Root' : path.split('/').pop() || '';
    const subfolders = Array.from(node.subfolders).sort();
    const filesInFolder = node.files.filter((f) => !f.name.endsWith('/.gitkeep'));
    const isExpanded = expandedFolders.has(path);

    return (
      <div key={path}>
        {path !== '/' && (
          <div
            className="flex items-center px-2 py-1 text-[11px] font-bold text-[#bbbbbb] uppercase tracking-wider group cursor-pointer"
            style={{ paddingLeft: `${level * 16 + 8}px` }}
            onClick={() => toggleFolder(path)}
          >
            {isExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 mr-1 text-[#dcb67a]" />
            ) : (
              <Folder className="w-3.5 h-3.5 mr-1 text-[#dcb67a]" />
            )}
            <span className="truncate">{folderName}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteItem(path, true);
              }}
              className="ml-auto p-0.5 opacity-0 group-hover:opacity-100 hover:bg-[#3e3e42] rounded transition-all"
              title="Delete folder"
            >
              <Trash2 className="w-3 h-3 text-red-400" />
            </button>
          </div>
        )}
        {isExpanded && (
          <>
            {subfolders.map((subfolder) => renderFolderTree(subfolder, level + 1))}
            {filesInFolder.map((file) => (
              <button
                key={file.name}
                onClick={() => openFile(file.name)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  openFile(file.name, true);
                }}
                className={cn(
                  'w-full flex items-center px-2 py-0.5 space-x-2 text-[13px] transition-colors group',
                  activeFile === file.name ? 'bg-[#37373d] text-white' : 'text-[#cccccc] hover:bg-[#2a2d2e]'
                )}
                style={{ paddingLeft: `${level * 16 + 24}px` }}
              >
                <Code2 className={cn('w-3.5 h-3.5', activeFile === file.name ? 'text-[#4fc1ff]' : 'text-[#cccccc]')} />
                <span className="truncate flex-1 text-left">{file.name.split('/').pop()}</span>
                <Trash2
                  className="w-3 h-3 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteItem(file.name);
                  }}
                />
              </button>
            ))}
          </>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        'h-screen w-screen flex bg-[#1e1e1e] text-[#cccccc] overflow-hidden font-sans',
        zenMode ? 'selection:bg-accent/30' : ''
      )}
    >
      {/* Activity Bar */}
      {!zenMode && (
        <aside className="w-12 bg-[#181818] border-r border-[#2b2b2b] flex flex-col items-center py-4 space-y-4 z-[70]">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-2 text-[#858585] hover:text-[#cccccc] transition-colors group"
          >
            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5" />
          </button>

          <div className="h-[1px] w-6 bg-[#2b2b2b]" />

          {[
            { id: 'files', icon: Files, label: 'Explorer' },
            { id: 'search', icon: Search, label: 'Search' },
            { id: 'git', icon: GitBranch, label: 'Branch' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setSidebarTab(tab.id as any);
                setSidebarVisible(true);
              }}
              className={cn(
                'p-3 rounded-xl transition-all relative group',
                sidebarTab === tab.id && sidebarVisible
                  ? 'bg-accent/10 text-accent shadow-lg shadow-accent/5'
                  : 'text-text-muted hover:text-white'
              )}
            >
              <tab.icon className="w-6 h-6" />
              <span className="absolute left-16 px-3 py-1 bg-white text-bg-dark text-[10px] font-black rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 uppercase tracking-widest pointer-events-none">
                {tab.label}
              </span>
            </button>
          ))}

          <div className="flex-1" />

          <button
            onClick={() => setZenMode(!zenMode)}
            className={cn(
              'p-3 rounded-xl hover:bg-white/5 transition-all',
              zenMode ? 'text-accent' : 'text-text-muted'
            )}
          >
            <Maximize2 className="w-6 h-6" />
          </button>
          <button
            onClick={() => setSidebarTab('settings')}
            className={cn(
              'p-3 rounded-xl transition-all',
              sidebarTab === 'settings' ? 'text-accent' : 'text-text-muted'
            )}
          >
            <SettingsIcon className="w-6 h-6" />
          </button>
        </aside>
      )}

      {/* Main Workspace */}
      <PanelGroup direction="horizontal" className="flex-1">
        {/* Sidebar Panel */}
        {sidebarVisible && !zenMode && (
          <Panel defaultSize={15} minSize={5} maxSize={30} className="bg-[#181818] border-r border-[#2b2b2b] flex flex-col">
            <header className="h-9 flex items-center justify-between px-4 bg-[#181818]">
              <span className="text-[11px] font-bold text-[#bbbbbb] uppercase tracking-wider">{sidebarTab}</span>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => {
                    setIsCreatingFile(true);
                    setIsCreatingFolder(false);
                  }}
                  className="p-1 hover:bg-[#2b2b2b] rounded-md text-[#bbbbbb] hover:text-white transition-colors"
                  title="New File"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setIsCreatingFolder(true);
                    setIsCreatingFile(false);
                  }}
                  className="p-1 hover:bg-[#2b2b2b] rounded-md text-[#bbbbbb] hover:text-white transition-colors"
                  title="New Folder"
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
                <label className="p-1.5 hover:bg-[#2b2b2b] rounded-lg text-[#bbbbbb] hover:text-white cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>
            </header>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {sidebarTab === 'files' ? (
                <div className="py-2">{renderFolderTree('/')}</div>
              ) : sidebarTab === 'search' ? (
                <div className="p-4 space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#858585]" />
                    <input
                      type="text"
                      placeholder="Search in files..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[#1e1e1e] border border-[#2b2b2b] rounded-md pl-9 pr-3 py-2 text-[13px] focus:outline-none focus:border-[#007acc]"
                    />
                  </div>
                  {searchResults.length > 0 ? (
                    <div className="space-y-1">
                      {searchResults.map((file) => (
                        <button
                          key={file.name}
                          onClick={() => {
                            openFile(file.name);
                            setSidebarTab('files');
                          }}
                          className="w-full text-left p-2 rounded hover:bg-[#2a2d2e] text-[13px]"
                        >
                          <div className="flex items-center gap-2">
                            <Code2 className="w-3.5 h-3.5 text-[#4fc1ff]" />
                            <span>{file.name}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : searchQuery ? (
                    <div className="text-center text-[#858585] text-[12px] py-8">No results found.</div>
                  ) : null}
                </div>
              ) : sidebarTab === 'git' ? (
                <div className="py-4 px-4 space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-[#858585] uppercase">Changed Modules</span>
                    <span className="px-2 py-0.5 bg-[#007acc] text-white text-[9px] rounded-full">
                      {getGitChanges().length}
                    </span>
                  </div>
                  {getGitChanges().map((change) => (
                    <div key={change.name} className="space-y-2">
                      <div className="flex items-center justify-between group">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn(
                              'w-1.5 h-1.5 rounded-full shrink-0',
                              change.type === 'added'
                                ? 'bg-green'
                                : change.type === 'modified'
                                ? 'bg-yellow'
                                : 'bg-red'
                            )}
                          />
                          <span className="text-[12px] text-[#cccccc] truncate">{change.name}</span>
                        </div>
                        <button
                          onClick={() => setShowDiff(showDiff === change.name ? null : change.name)}
                          className="p-1 hover:bg-[#2b2b2b] rounded text-[#858585] hover:text-[#4fc1ff] transition-colors"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {showDiff === change.name && <div className="pl-4">{renderDiff(change.name)}</div>}
                    </div>
                  ))}
                  {getGitChanges().length === 0 && (
                    <div className="flex flex-col items-center justify-center h-40 text-[#858585] space-y-3 opacity-40">
                      <CheckCircle2 className="w-8 h-8" />
                      <span className="text-[10px] uppercase font-bold tracking-widest">Nexus Synchronized</span>
                    </div>
                  )}
                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        setBaseFiles([...files]);
                        setChatMessages((prev) => [
                          ...prev,
                          {
                            role: 'system',
                            content: 'Protocol Finalized: Modules committed to local nexus.',
                            timestamp: new Date(),
                          },
                        ]);
                      }}
                      className="w-full py-2 bg-[#007acc] text-white text-[11px] font-bold rounded hover:bg-[#1c97ea] transition-all uppercase"
                    >
                      Commit Local
                    </button>
                    {octokit && (
                      <button
                        onClick={() => pushToGitHub(files, 'Manual commit from VibeCraft')}
                        className="w-full py-2 bg-[#2b2b2b] text-white text-[11px] font-bold rounded hover:bg-[#3e3e42] transition-all uppercase flex items-center justify-center gap-2"
                      >
                        <Github className="w-3.5 h-3.5" />
                        Push to GitHub
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 space-y-4">
                  <h3 className="text-[11px] font-bold uppercase text-[#bbbbbb]">Settings</h3>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoSyncGit}
                      onChange={(e) => setAutoSyncGit(e.target.checked)}
                      className="w-3 h-3 accent-[#007acc]"
                    />
                    <span className="text-[12px]">Auto-sync with GitHub</span>
                  </label>
                  {!octokit && (
                    <p className="text-[10px] text-yellow-500">
                      GitHub token not configured. Check .env file.
                    </p>
                  )}
                </div>
              )}
            </div>
          </Panel>
        )}

        {sidebarVisible && !zenMode && (
          <PanelResizeHandle className="w-[1px] bg-white/5 hover:bg-accent/50 transition-colors" />
        )}

        {/* Editor & Terminal Panel */}
        <Panel className={cn('flex flex-col bg-[#1e1e1e]', zenMode && 'p-6')}>
          {/* Editor Header */}
          <header className="h-[35px] border-b border-[#2b2b2b] flex items-center px-2 justify-between bg-[#181818]">
            <div className="flex items-center h-full max-w-[70%] overflow-x-auto no-scrollbar">
              {!sidebarVisible && !zenMode && (
                <button
                  onClick={() => setSidebarVisible(true)}
                  className="p-1 px-2 text-[#858585] hover:text-white"
                >
                  <PanelLeft className="w-4 h-4" />
                </button>
              )}
              {openTabs.map((fileName) => {
                const file = files.find((f) => f.name === fileName);
                if (!file) return null;
                return (
                  <button
                    key={fileName}
                    onClick={() => setActiveFile(fileName)}
                    className={cn(
                      'h-full px-3 flex items-center space-x-2 text-[12px] border-r border-[#2b2b2b] min-w-[120px] max-w-[200px] transition-all relative group',
                      activeFile === fileName
                        ? 'bg-[#1e1e1e] text-white'
                        : 'bg-[#2d2d2d] text-[#969696] hover:bg-[#2b2b2b]'
                    )}
                  >
                    {activeFile === fileName && <div className="absolute top-0 left-0 w-full h-[1px] bg-[#007acc]" />}
                    <Code2 className="w-3.5 h-3.5 text-[#4fc1ff]" />
                    <span className="truncate flex-1 text-left">{fileName.split('/').pop()}</span>
                    <X
                      className="w-3 h-3 hover:bg-[#3e3e42] rounded transition-colors ml-1 p-0.5"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeTab(fileName);
                      }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center space-x-2 pr-2">
              {/* Split Editor Toggle */}
              <button
                onClick={() => setSplitEditor(!splitEditor)}
                className={cn(
                  'p-1.5 rounded hover:bg-[#3a3d41] transition-colors',
                  splitEditor ? 'text-[#4fc1ff]' : 'text-[#cccccc]'
                )}
                title="Split Editor"
              >
                <SplitSquareVertical className="w-4 h-4" />
              </button>
              <button
                onClick={() => setLivePreview(!livePreview)}
                className={cn(
                  'p-1.5 rounded hover:bg-[#3a3d41] transition-colors',
                  livePreview ? 'text-[#4fc1ff]' : 'text-[#cccccc]'
                )}
                title="Toggle Preview"
              >
                <Eye className="w-4 h-4" />
              </button>
              <div className="w-[1px] h-4 bg-[#2b2b2b]" />
              <button
                onClick={() => handleAIAction('explain')}
                disabled={isProcessingAI}
                className="px-2 py-0.5 hover:bg-[#3a3d41] text-[11px] text-[#cccccc] rounded transition-colors"
              >
                Analyze
              </button>
              <button
                onClick={() => handleAIAction('refactor')}
                disabled={isProcessingAI}
                className="px-2 py-0.5 bg-[#007acc] text-white text-[11px] rounded hover:bg-[#1c97ea] transition-colors"
              >
                Refine
              </button>
              <div className="w-[1px] h-4 bg-[#2b2b2b]" />

              {/* AI Model Selector */}
              <select
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value as any)}
                className="bg-[#1e1e1e] border border-[#2b2b2b] rounded px-2 py-0.5 text-[11px] text-white focus:outline-none focus:border-[#007acc]"
              >
                <option value="gemini">Gemini</option>
                <option value="claude">Claude</option>
                <option value="gpt-4">GPT-4</option>
              </select>

              <button
                onClick={handleDeploy}
                disabled={isDeploying}
                className="px-3 py-0.5 bg-[#37373d] text-[#cccccc] text-[11px] rounded hover:bg-[#454545] flex items-center gap-1.5 transition-colors"
              >
                {isDeploying ? <Loader2 className="w-3 h-3 animate-spin" /> : <Rocket className="w-3 h-3" />}
                <span>Deploy</span>
              </button>
              <button
                onClick={() => setAiChatVisible(!aiChatVisible)}
                className={cn(
                  'p-1.5 rounded hover:bg-[#3a3d41]',
                  aiChatVisible ? 'text-[#4fc1ff]' : 'text-[#cccccc]'
                )}
              >
                <PanelRight className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Core Content Group */}
          <PanelGroup direction="horizontal">
            <Panel className="flex flex-col">
              <PanelGroup direction="vertical">
                {/* Editor Area (Single or Split) */}
                <Panel defaultSize={70} minSize={20} className="relative group">
                  {splitEditor ? (
                    <PanelGroup direction="horizontal">
                      <Panel defaultSize={50} minSize={20}>
                        <Editor
                          height="100%"
                          theme="vs-dark"
                          onMount={(editor) => {
                            editorRef.current = editor;
                            editor.focus();
                          }}
                          path={activeFile}
                          language={currentFile.language}
                          value={currentFile.content}
                          onChange={(val) => handleEditorChange(val, activeFile)}
                          options={{
                            fontSize: 15,
                            automaticLayout: true,
                            fontFamily: '"JetBrains Mono", monospace',
                            minimap: { enabled: false },
                            scrollBeyondLastLine: false,
                            smoothScrolling: true,
                            padding: { top: 20 },
                            lineNumbersMinChars: 3,
                            cursorSmoothCaretAnimation: 'on',
                            mouseWheelZoom: true,
                            contextmenu: false,
                            fixedOverflowWidgets: true,
                          }}
                        />
                      </Panel>
                      <PanelResizeHandle className="w-[1px] bg-white/10 hover:bg-accent/50 transition-colors" />
                      <Panel defaultSize={50} minSize={20}>
                        {secondaryFileData ? (
                          <Editor
                            height="100%"
                            theme="vs-dark"
                            onMount={(editor) => {
                              secondaryEditorRef.current = editor;
                            }}
                            path={secondaryFileData.name}
                            language={secondaryFileData.language}
                            value={secondaryFileData.content}
                            onChange={(val) => handleEditorChange(val, secondaryFileData.name)}
                            options={{
                              fontSize: 15,
                              automaticLayout: true,
                              fontFamily: '"JetBrains Mono", monospace',
                              minimap: { enabled: false },
                              scrollBeyondLastLine: false,
                              smoothScrolling: true,
                              padding: { top: 20 },
                              lineNumbersMinChars: 3,
                              cursorSmoothCaretAnimation: 'on',
                              mouseWheelZoom: true,
                              contextmenu: false,
                              fixedOverflowWidgets: true,
                            }}
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full text-[#858585] text-sm">
                            Right-click on a file in explorer to open here
                          </div>
                        )}
                      </Panel>
                    </PanelGroup>
                  ) : (
                    <Editor
                      height="100%"
                      theme="vs-dark"
                      onMount={(editor) => {
                        editorRef.current = editor;
                        editor.focus();
                      }}
                      path={activeFile}
                      language={currentFile.language}
                      value={currentFile.content}
                      onChange={(val) => handleEditorChange(val, activeFile)}
                      options={{
                        fontSize: 15,
                        automaticLayout: true,
                        fontFamily: '"JetBrains Mono", monospace',
                        minimap: { enabled: false },
                        scrollBeyondLastLine: false,
                        smoothScrolling: true,
                        padding: { top: 20 },
                        lineNumbersMinChars: 3,
                        cursorSmoothCaretAnimation: 'on',
                        mouseWheelZoom: true,
                        contextmenu: false,
                        fixedOverflowWidgets: true,
                      }}
                    />
                  )}
                </Panel>

                {/* Terminal Panel */}
                {terminalVisible && (
                  <PanelResizeHandle className="h-[1px] bg-white/10 hover:bg-accent/50 transition-colors" />
                )}
                {terminalVisible && (
                  <Panel defaultSize={30} minSize={10} className="bg-[#000] flex flex-col">
                    <header className="h-9 px-6 flex items-center justify-between border-b border-white/5 bg-[#0d0f12]">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <TerminalIcon className="w-3.5 h-3.5 text-accent" />
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white">
                            Vibe Engine
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => setTerminalVisible(false)}
                          className="p-1 hover:bg-white/5 rounded text-text-muted hover:text-white transition-all"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setTerminalVisible(false)}
                          className="p-1 hover:bg-white/5 rounded text-text-muted hover:text-white transition-all"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </header>
                    <div ref={terminalRef} className="flex-1 overflow-hidden" />
                  </Panel>
                )}
              </PanelGroup>
            </Panel>

            {/* Live Preview Panel */}
            {livePreview && (
              <PanelResizeHandle className="w-[1px] bg-white/10 hover:bg-accent/50 transition-colors" />
            )}
            {livePreview && (
              <Panel defaultSize={40} minSize={20} className="bg-[#000] flex flex-col border-l border-white/5">
                <header className="h-14 px-6 flex items-center justify-between bg-[#0d0f12] border-b border-white/5">
                  <div className="flex items-center gap-3">
                    <Monitor className="w-4 h-4 text-green" />
                    <span className="text-[11px] font-black uppercase tracking-widest italic">Live Preview</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <RefreshCw
                      className="w-4 h-4 text-[#858585] cursor-pointer hover:text-white transition-colors"
                      onClick={() => {
                        const el = document.getElementById('preview-frame') as HTMLIFrameElement;
                        if (el) el.src = el.src;
                      }}
                    />
                    <button onClick={() => setLivePreview(false)} className="p-1.5 hover:bg-white/5 rounded-xl">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </header>
                <div className="flex-1 bg-white relative">
                  {previewUrl ? (
                    <iframe
                      id="preview-frame"
                      src={previewUrl}
                      className="w-full h-full border-none"
                      sandbox="allow-scripts allow-forms allow-modals allow-popups"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-[#858585] text-sm">
                      No index.html found.
                    </div>
                  )}
                </div>
              </Panel>
            )}
          </PanelGroup>
        </Panel>

        {/* AI Assistant Right Panel */}
        {aiChatVisible && !zenMode && (
          <PanelResizeHandle className="w-[1px] bg-[#2b2b2b] hover:bg-[#007acc] transition-colors" />
        )}
        {aiChatVisible && !zenMode && (
          <Panel defaultSize={20} minSize={15} maxSize={30} className="bg-[#181818] flex flex-col border-l border-[#2b2b2b]">
            <header className="h-[35px] flex items-center justify-between px-4 border-b border-[#2b2b2b]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#4fc1ff]" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#cccccc]">Vibe AI</span>
              </div>
              <button
                onClick={() => setAiChatVisible(false)}
                className="p-1 hover:bg-[#3a3d41] rounded text-[#cccccc] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-[#1e1e1e]">
              {chatMessages.map((m, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={i}
                  className={cn('flex flex-col space-y-1', m.role === 'user' ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[95%] p-3 rounded-lg text-[13px] leading-[1.6]',
                      m.role === 'user'
                        ? 'bg-[#007acc] text-white'
                        : m.role === 'system'
                        ? 'w-full text-center text-[10px] uppercase font-bold text-[#858585] py-4 italic'
                        : 'bg-[#252526] border border-[#2b2b2b] text-[#cccccc]'
                    )}
                  >
                    <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
                  </div>
                </motion.div>
              ))}

              {pendingChanges.length > 0 && (
                <div className="p-4 bg-[#252526] border border-[#007acc]/30 rounded-lg space-y-3">
                  <div className="flex items-center gap-2 text-[#4fc1ff]">
                    <Plus className="w-4 h-4" />
                    <span className="text-[11px] font-bold uppercase">Proposed Modifications</span>
                  </div>
                  <div className="text-[12px] text-[#858585] space-y-1">
                    {pendingChanges.map((change) => (
                      <div key={change.name} className="flex items-center gap-2">
                        <Code2 className="w-3 h-3" />
                        <span>{change.name}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => applyChanges(pendingChanges)}
                      className="flex-1 py-1.5 bg-[#007acc] text-white text-[11px] font-bold rounded hover:bg-[#1c97ea] transition-colors"
                    >
                      Approve All
                    </button>
                    <button
                      onClick={() => setPendingChanges([])}
                      className="px-3 py-1.5 bg-[#3e3e42] text-[#cccccc] text-[11px] font-bold rounded hover:bg-[#4e4e52] transition-colors"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              )}

              {isProcessingAI && (
                <div className="flex items-center gap-2 text-[#4fc1ff] animate-pulse py-2">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span className="text-[10px] font-bold uppercase tracking-widest italic">Nexus Thinking...</span>
                </div>
              )}
            </div>
            <footer className="p-4 border-t border-[#2b2b2b] bg-[#181818]">
              <div className="flex items-center justify-between mb-2 px-1">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={autoApply}
                    onChange={(e) => setAutoApply(e.target.checked)}
                    className="w-3 h-3 accent-[#007acc]"
                  />
                  <span className="text-[10px] text-[#858585] uppercase font-bold group-hover:text-[#cccccc] transition-colors">
                    Auto-Build Protocol
                  </span>
                </label>
                {voiceSupported && (
                  <button
                    onClick={toggleListening}
                    className={cn(
                      'p-1.5 rounded-full transition-colors',
                      isListening ? 'text-red-500 bg-red-500/10' : 'text-[#858585] hover:text-white'
                    )}
                  >
                    {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </button>
                )}
              </div>
              <div className="relative">
                <textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
                  placeholder="Ask AI to build features..."
                  className="w-full bg-[#1e1e1e] border border-[#2b2b2b] rounded-lg p-3 text-[13px] focus:outline-none focus:border-[#007acc] transition-all resize-none min-h-[100px] custom-scrollbar"
                />
                <button
                  onClick={handleSendMessage}
                  className="absolute bottom-3 right-3 p-2 bg-[#007acc] text-white rounded hover:brightness-110 active:scale-95 transition-all shadow-lg"
                >
                  <MessageSquare className="w-4 h-4" />
                </button>
              </div>
            </footer>
          </Panel>
        )}
      </PanelGroup>

      {/* Modal Buat File/Folder */}
      <AnimatePresence>
        {(isCreatingFile || isCreatingFolder) && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 backdrop-blur-sm bg-black/40">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-[#252526] border border-[#2b2b2b] rounded-lg shadow-2xl overflow-hidden"
            >
              <div className="bg-[#181818] px-4 py-2 border-b border-[#2b2b2b] flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-[#cccccc]">
                  Create New {isCreatingFolder ? 'Folder' : 'File'}
                </span>
                <button
                  onClick={() => {
                    setIsCreatingFile(false);
                    setIsCreatingFolder(false);
                    setNewItemName('');
                  }}
                  className="text-[#858585] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-[#858585]">
                    {isCreatingFolder ? 'Folder Name (e.g., components)' : 'File Name (e.g., App.tsx)'}
                  </label>
                  <input
                    autoFocus
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        isCreatingFolder ? handleCreateFolder() : handleCreateFile();
                      }
                    }}
                    className="w-full bg-[#1e1e1e] border border-[#2b2b2b] rounded p-2.5 text-[13px] text-white focus:outline-none focus:border-[#007acc]"
                  />
                </div>
                <button
                  onClick={isCreatingFolder ? handleCreateFolder : handleCreateFile}
                  className="w-full py-2.5 bg-[#007acc] text-white text-[12px] font-bold rounded hover:bg-[#1c97ea] transition-all"
                >
                  CREATE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #333333; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #444444; }
      `}</style>
    </div>
  );
}
