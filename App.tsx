import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Copy, Check, Terminal, Wand2, ArrowRight, Settings, Key, X, AlertCircle, LayoutTemplate, Code2, Save, RotateCcw } from 'lucide-react';

// --- Constants ---
const DEFAULT_API_KEY = "AIzaSyBY12N9KQXn9O7WGd5UsNdatsW8hTz1xTM";

const PROJECT_TYPES = [
  { id: 'web', label: 'Website / Web App', role: 'Senior Frontend Engineer & UI/UX Designer' },
  { id: 'mobile', label: 'Mobile App (iOS/Android)', role: 'Senior Mobile Developer' },
  { id: 'desktop', label: 'Desktop Software', role: 'Senior Software Engineer' },
  { id: 'tool', label: 'Script / CLI Tool', role: 'Systems Engineer' },
  { id: 'backend', label: 'Backend / API Service', role: 'Backend Architect' },
];

const TECH_STACKS = [
  { id: 'nextjs', label: 'Next.js + Tailwind CSS', context: 'React, TypeScript, Framer Motion' },
  { id: 'react_native', label: 'React Native', context: 'Expo, TypeScript, NativeWind' },
  { id: 'flutter', label: 'Flutter (Dart)', context: 'Material 3, Provider/Riverpod' },
  { id: 'python', label: 'Python', context: 'FastAPI/Flask or Tkinter for GUI' },
  { id: 'cpp', label: 'C++', context: 'Modern C++ (17/20), CMake, Qt' },
  { id: 'csharp', label: 'C# / .NET', context: '.NET 8, WPF or ASP.NET Core' },
  { id: 'java', label: 'Java', context: 'Spring Boot or JavaFX' },
  { id: 'go', label: 'Go (Golang)', context: 'Standard Library, Gin/Echo' },
];

// --- Types ---
type PromptData = {
  input: string;
  typeId: string;
  stackId: string;
};

// --- Logic: Local Fallback (Template) ---
const generateTemplatePrompt = (data: PromptData) => {
  const { input, typeId, stackId } = data;
  const cleanInput = input.trim();
  if (!cleanInput) return "";

  const projectType = PROJECT_TYPES.find(p => p.id === typeId) || PROJECT_TYPES[0];
  const techStack = TECH_STACKS.find(t => t.id === stackId) || TECH_STACKS[0];

  return `Act as a ${projectType.role}.

Task: Create a production-ready, highly detailed implementation for a: "${projectType.label}" based on the idea: "${cleanInput}".

Technical Requirements:
1. Primary Language/Stack: ${techStack.label}.
2. Context/Libraries: ${techStack.context}.
3. Architecture: Clean Architecture or best practices for this specific stack.
4. Code Quality: Functional, modular, properly typed, and documented.

Output Format:
- Provide the full code in a single file artifact if possible (or multiple clear blocks).
- Explain key technical decisions.
- Add comments for complex logic.

Please prioritize correctness, performance, and modern coding standards.`;
};

// --- Logic: Real AI Call (Gemini API) ---
const callGeminiAPI = async (data: PromptData, apiKey: string): Promise<string> => {
  const { input, typeId, stackId } = data;
  
  const projectType = PROJECT_TYPES.find(p => p.id === typeId) || PROJECT_TYPES[0];
  const techStack = TECH_STACKS.find(t => t.id === stackId) || TECH_STACKS[0];

  const prompt = `You are an expert Prompt Engineer. I need a highly detailed, professional prompt that I can feed into an LLM to generate code.

  The user wants to build: "${input}"
  Type of Project: ${projectType.label}
  Target Tech Stack: ${techStack.label} (${techStack.context})

  Please generate a comprehensive prompt that includes:
  1. Role definition (${projectType.role}).
  2. Specific architectural patterns suitable for ${techStack.label}.
  3. Strict code structure requirements.
  4. Any necessary boilerplate or configuration notes.

  Output ONLY the prompt text, no introductory fluff.`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      let errorMessage = response.statusText;
      try {
        const errorJson = JSON.parse(errorBody);
        errorMessage = errorJson.error?.message || errorBody;
      } catch (e) {
        errorMessage = errorBody || `Status ${response.status}`;
      }
      throw new Error(`API Error (${response.status}): ${errorMessage}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return text || "Error: Could not extract text from AI response.";
  } catch (error) {
    console.error("Gemini API Call Failed:", error);
    return `ERROR_PREFIX: ${error instanceof Error ? error.message : String(error)}`;
  }
};

// --- Components ---

// 1. Floating Background Orbs
const BackgroundOrbs = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <motion.div
        animate={{
          x: [0, 100, -50, 0],
          y: [0, -50, 100, 0],
          scale: [1, 1.2, 0.9, 1],
        }}
        transition={{ duration: 20, repeat: Infinity, repeatType: "mirror" }}
        className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/30 rounded-full blur-[100px] mix-blend-screen"
      />
      <motion.div
        animate={{
          x: [0, -100, 50, 0],
          y: [0, 100, -50, 0],
          scale: [1, 1.1, 0.8, 1],
        }}
        transition={{ duration: 25, repeat: Infinity, repeatType: "mirror" }}
        className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-[120px] mix-blend-screen"
      />
      <motion.div
        animate={{
          x: [0, 50, -50, 0],
          y: [0, 50, 50, 0],
        }}
        transition={{ duration: 15, repeat: Infinity, repeatType: "mirror" }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-pink-500/20 rounded-full blur-[80px] mix-blend-screen"
      />
    </div>
  );
};

// 2. Main Application Component
export default function PromptCraftApp() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [selectedType, setSelectedType] = useState(PROJECT_TYPES[0].id);
  const [selectedStack, setSelectedStack] = useState(TECH_STACKS[0].id);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  // States for API Key Management
  const [apiKey, setApiKey] = useState(DEFAULT_API_KEY);
  const [tempApiKey, setTempApiKey] = useState(DEFAULT_API_KEY);
  
  const [errorMsg, setErrorMsg] = useState('');
  
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (output && resultsRef.current) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [output]);

  const toggleSettings = () => {
    if (!showSettings) {
      // When opening, reset temp key to current actual key
      setTempApiKey(apiKey);
    }
    setShowSettings(!showSettings);
  };

  const handleSaveSettings = () => {
    setApiKey(tempApiKey);
    setShowSettings(false);
  };

  const handleResetKey = () => {
    setTempApiKey(DEFAULT_API_KEY);
  };

  const handleGenerate = async () => {
    if (!input.trim()) return;
    
    setIsGenerating(true);
    setOutput(""); 
    setErrorMsg("");

    const promptData = { input, typeId: selectedType, stackId: selectedStack };

    if (apiKey.trim()) {
      try {
        const aiResult = await callGeminiAPI(promptData, apiKey);
        
        if (aiResult.startsWith("ERROR_PREFIX:")) {
           const cleanError = aiResult.replace("ERROR_PREFIX: ", "");
           setErrorMsg(cleanError);
           setOutput(generateTemplatePrompt(promptData)); 
        } else {
           setOutput(aiResult);
        }
      } catch (e) {
        setErrorMsg("Unexpected error. Using template fallback.");
        setOutput(generateTemplatePrompt(promptData));
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 1000));
      setOutput(generateTemplatePrompt(promptData));
    }
    
    setIsGenerating(false);
  };

  const handleCopy = () => {
    if (!output) return;
    try {
      const textArea = document.createElement("textarea");
      textArea.value = output;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      console.error('Fallback copy failed', err);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-white font-sans selection:bg-pink-500/30 flex items-center justify-center p-4 sm:p-8">
      
      <BackgroundOrbs />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 w-full max-w-3xl"
      >
        <div className="relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-500 to-blue-500 rounded-[2.5rem] opacity-20 blur transition duration-1000 group-hover:opacity-40 group-hover:blur-md" />
          
          <div className="relative bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[2rem] shadow-2xl overflow-hidden">
            
            {/* Header */}
            <div className="p-8 sm:p-10 pb-6 border-b border-white/5 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-gradient-to-br from-pink-500 to-violet-600 rounded-xl shadow-lg shadow-purple-500/20">
                    <Wand2 className="w-6 h-6 text-white" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 tracking-tight">
                    PromptCraft AI
                  </h1>
                </div>
                <p className="text-white/50 text-sm sm:text-base ml-1">
                  Transform ideas into professional code prompts.
                </p>
              </div>
              
              <button 
                onClick={toggleSettings}
                className={`p-2 rounded-xl transition-all ${showSettings ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>

            {/* API Key Settings Panel */}
            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden bg-black/20 border-b border-white/5"
                >
                  <div className="p-6 sm:px-10 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold uppercase tracking-wider text-pink-400 flex items-center gap-2">
                        <Key className="w-3 h-3" /> Gemini API Key Configuration
                      </label>
                      <button onClick={() => setShowSettings(false)} className="text-white/30 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <input
                      type="password"
                      value={tempApiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      placeholder="Paste your Gemini API key here..."
                      className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-pink-500/50 transition-colors"
                    />
                    
                    <div className="flex items-center justify-between pt-2">
                      <button 
                         onClick={handleResetKey}
                         className="text-[10px] text-white/40 hover:text-white flex items-center gap-1 transition-colors"
                         title="Reset to default key"
                      >
                         <RotateCcw className="w-3 h-3" /> Reset Default
                      </button>

                      <button 
                        onClick={handleSaveSettings}
                        className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all border border-emerald-500/20"
                      >
                        <Save className="w-3 h-3" /> Save API Key
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="p-8 sm:p-10 pt-6 space-y-8">
              
              {/* Configuration Section (New) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-white/40 ml-1 flex items-center gap-1">
                    <LayoutTemplate className="w-3 h-3" /> Project Type
                  </label>
                  <div className="relative">
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="w-full appearance-none bg-black/20 hover:bg-black/30 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all cursor-pointer"
                    >
                      {PROJECT_TYPES.map(t => (
                        <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
                      <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-white/40 ml-1 flex items-center gap-1">
                    <Code2 className="w-3 h-3" /> Tech Stack
                  </label>
                  <div className="relative">
                    <select
                      value={selectedStack}
                      onChange={(e) => setSelectedStack(e.target.value)}
                      className="w-full appearance-none bg-black/20 hover:bg-black/30 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all cursor-pointer"
                    >
                      {TECH_STACKS.map(t => (
                        <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
                      <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Input Section */}
              <div className="space-y-4">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/40 ml-1">
                  Your Idea
                </label>
                <div className="relative group/input">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="e.g. A login page with biometric auth, or a python script to sort files..."
                    className="w-full h-32 bg-black/20 hover:bg-black/30 focus:bg-black/30 border border-white/10 rounded-2xl p-4 text-white placeholder-white/20 outline-none focus:ring-2 focus:ring-pink-500/50 transition-all resize-none text-lg leading-relaxed backdrop-blur-sm"
                  />
                  <Sparkles className="absolute right-4 bottom-4 w-5 h-5 text-white/20 group-focus-within/input:text-pink-400 transition-colors" />
                </div>
              </div>

              {/* Error Message */}
              <AnimatePresence>
                {errorMsg && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-200 text-sm"
                  >
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                    <div>
                      <span className="font-semibold block">API Error (Falling back to template):</span>
                      <span className="opacity-80 text-xs">{errorMsg}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Action Button */}
              <div className="flex justify-end items-center gap-4">
                <span className="text-xs text-white/30 hidden sm:block">
                  {apiKey ? "Using Gemini AI" : "Using Static Template"}
                </span>
                <motion.button
                  whileHover={{ scale: 1.02, boxShadow: "0 0 20px rgba(168, 85, 247, 0.4)" }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleGenerate}
                  disabled={!input.trim() || isGenerating}
                  className={`relative overflow-hidden ${apiKey ? 'bg-gradient-to-r from-pink-500 to-violet-600' : 'bg-white'} ${apiKey ? 'text-white' : 'text-slate-900'} font-bold py-4 px-8 rounded-xl flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all`}
                >
                  <span className="relative z-10 flex items-center gap-2">
                    {isGenerating ? 'Crafting...' : 'Generate Professional Prompt'}
                    {!isGenerating && <ArrowRight className="w-4 h-4" />}
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent -translate-x-full hover:animate-[shimmer_1.5s_infinite]" />
                </motion.button>
              </div>

              {/* Output Section */}
              <AnimatePresence>
                {output && (
                  <motion.div
                    key="output-container"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div ref={resultsRef} className="pt-6 border-t border-white/10">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 text-emerald-400/80">
                          <Terminal className="w-4 h-4" />
                          <span className="text-xs font-mono uppercase tracking-wider">Ready for LLM</span>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                          whileTap={{ scale: 0.9 }}
                          onClick={handleCopy}
                          className="p-2 rounded-lg text-white/60 hover:text-white transition-colors"
                          title="Copy to clipboard"
                        >
                          {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
                        </motion.button>
                      </div>

                      <div className="relative group/code">
                        <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent rounded-2xl pointer-events-none" />
                        <pre className="w-full bg-black/40 border border-white/10 rounded-2xl p-6 overflow-x-auto text-sm sm:text-base font-mono text-white/80 whitespace-pre-wrap shadow-inner custom-scrollbar">
                          {output}
                        </pre>
                      </div>
                      
                      <motion.p 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="text-center text-white/30 text-xs mt-4"
                      >
                        Copy this and paste it into ChatGPT, Claude, or Gemini.
                      </motion.p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </div>
          </div>
        </div>
      </motion.div>

      <style>{`
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
        .custom-scrollbar::-webkit-scrollbar {
          height: 8px;
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0,0,0,0.2);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.1);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.2);
        }
      `}</style>
    </div>
  );
}
