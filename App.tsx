import React, { useState, useEffect, useRef } from 'react';
import { auth, googleProvider } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { UserProfile, AnalysisResult, CVRecord, ChatMessage } from './types';
import { processPDF } from './services/adkService';
import { analyzeCV, createCVChatSession } from './services/geminiService';
import { saveAnalysis, getUserHistory } from './services/dbService';
import { 
  Upload, FileText, CheckCircle, XCircle, RefreshCw, LogOut, 
  MessageSquare, Send, ChevronRight, Activity, Clock, ShieldAlert,
  Menu, X
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Label } from 'recharts';
import { Chat } from '@google/genai';

// --- Components ---

const Header: React.FC<{ 
  user: UserProfile | null; 
  onLogout: () => void; 
  onNavigateHome: () => void;
  toggleHistory: () => void;
}> = ({ user, onLogout, onNavigateHome, toggleHistory }) => (
  <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
      <div className="flex items-center gap-2 cursor-pointer" onClick={onNavigateHome}>
        <div className="bg-blue-600 p-2 rounded-lg">
          <Activity className="w-6 h-6 text-white" />
        </div>
        <span className="text-xl font-bold text-slate-900 tracking-tight">CV-Boost AI</span>
      </div>
      
      {user && (
        <div className="flex items-center gap-4">
          <button 
            onClick={toggleHistory}
            className="hidden md:flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
          >
            <Clock className="w-5 h-5" />
            <span className="text-sm font-medium">History</span>
          </button>
          <div className="flex items-center gap-3">
             {user.photoURL ? (
                <img src={user.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-slate-200" />
             ) : (
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold">
                  {user.displayName?.[0] || 'G'}
                </div>
             )}
             <button 
               onClick={onLogout}
               className="p-2 text-slate-400 hover:text-red-500 transition-colors"
               title="Sign Out"
             >
               <LogOut className="w-5 h-5" />
             </button>
          </div>
        </div>
      )}
    </div>
  </header>
);

const AuthScreen: React.FC<{ onLogin: (user: UserProfile) => void }> = ({ onLogin }) => {
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      onLogin({
        uid: result.user.uid,
        displayName: result.user.displayName,
        email: result.user.email,
        photoURL: result.user.photoURL,
        isGuest: false
      });
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-disabled') {
        setError("This account has been disabled. Please contact support.");
      } else {
        setError("Failed to sign in. Please try again.");
      }
    }
  };

  const handleGuestLogin = () => {
    onLogin({
      uid: 'guest-' + Date.now(),
      displayName: 'Guest User',
      email: null,
      photoURL: null,
      isGuest: true
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="bg-blue-600 p-3 rounded-xl shadow-lg">
            <Activity className="w-10 h-10 text-white" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900">
          Sign in to CV-Boost AI
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Supercharge your hiring process with Gemini 2.5 Flash
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl sm:rounded-lg sm:px-10 border border-slate-100">
          {error && (
            <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <ShieldAlert className="h-5 w-5 text-red-400" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <button
              onClick={handleGoogleLogin}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all"
            >
              Sign in with Google
            </button>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-slate-500">Or for development</span>
              </div>
            </div>

            <button
              onClick={handleGuestLogin}
              className="w-full flex justify-center py-3 px-4 border border-slate-300 rounded-md shadow-sm text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all"
            >
              Continue as Guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const FileUpload: React.FC<{ onFileSelect: (file: File) => void }> = ({ onFileSelect }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="max-w-2xl mx-auto mt-10">
      <div className="flex flex-col items-center justify-center w-full">
        <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-slate-300 border-dashed rounded-xl cursor-pointer bg-slate-50 hover:bg-white hover:border-blue-500 transition-all shadow-sm group">
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <div className="p-4 bg-blue-50 rounded-full group-hover:bg-blue-100 transition-colors mb-4">
              <Upload className="w-8 h-8 text-blue-500" />
            </div>
            <p className="mb-2 text-lg text-slate-700 font-semibold">Click to upload or drag and drop</p>
            <p className="text-sm text-slate-500">PDF (MAX. 10MB)</p>
          </div>
          <input id="dropzone-file" type="file" className="hidden" accept="application/pdf" onChange={handleFileChange} />
        </label>
      </div>
    </div>
  );
};

const AnalysisView: React.FC<{ 
  data: AnalysisResult; 
  fileBase64?: string | null; 
  mimeType?: string | null;
  onBack: () => void 
}> = ({ data, fileBase64, mimeType, onBack }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const isHistoryView = !fileBase64 || !mimeType;

  useEffect(() => {
    if (!fileBase64 || !mimeType) return;
    const initChat = async () => {
      try {
        const session = await createCVChatSession(fileBase64, mimeType);
        setChatSession(session);
      } catch (e) {
        console.error("Failed to init chat", e);
      }
    };
    initChat();
  }, [fileBase64, mimeType]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || !chatSession) return;
    
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsChatLoading(true);

    try {
      // FIX: sendMessage expects an object with message property, not a string.
      const response = await chatSession.sendMessage({ message: userMsg.text });
      // Correct way to get text from GenerateContentResponse
      const text = response.text || "No response generated.";
      const botMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text, timestamp: Date.now() };
      setMessages(prev => [...prev, botMsg]);
    } catch (e) {
      console.error(e);
      // Handle error gracefully in chat
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "I'm having trouble connecting right now. Please try again.", timestamp: Date.now() }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const chartData = [
    { name: 'Score', value: data.score, fill: data.score > 70 ? '#22c55e' : data.score > 40 ? '#eab308' : '#ef4444' },
    { name: 'Remaining', value: 100 - data.score, fill: '#f1f5f9' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button onClick={onBack} className="flex items-center text-slate-500 hover:text-slate-800 mb-6 transition-colors">
        <X className="w-5 h-5 mr-1" /> Close Analysis
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Summary & Score */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Assessment Score</h2>
            <div className="h-64 w-full relative">
               <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                    <Label 
                      value={`${data.score}`} 
                      position="center" 
                      className="text-4xl font-bold fill-slate-800"
                    />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none mt-8">
                <span className="text-sm text-slate-500">/ 100</span>
              </div>
            </div>
            <div className="mt-4 text-center">
              <h3 className="text-xl font-semibold text-slate-800">{data.candidateName || 'Candidate'}</h3>
              <p className="text-slate-600 mt-2 text-sm leading-relaxed">{data.summary}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[500px]">
             <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-xl">
               <div className="flex items-center gap-2">
                 <MessageSquare className="w-5 h-5 text-blue-600" />
                 <h3 className="font-semibold text-slate-800">Ask & Question</h3>
               </div>
               <span className="text-xs text-slate-500 bg-white px-2 py-1 rounded border">Gemini 2.5 Flash</span>
             </div>
             <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
               {isHistoryView && (
                 <div className="text-center text-slate-400 mt-10 text-sm">
                   Chat is unavailable for history items because the CV file is not stored.
                 </div>
               )}
               {!isHistoryView && messages.length === 0 && (
                 <div className="text-center text-slate-400 mt-10 text-sm">
                   Ask anything about the candidate's experience, skills, or specific details from the CV.
                 </div>
               )}
               {messages.map((msg) => (
                 <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                   <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none shadow-sm'}`}>
                     {msg.text}
                   </div>
                 </div>
               ))}
               {isChatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-4 py-2 shadow-sm">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                      </div>
                    </div>
                  </div>
               )}
               <div ref={messagesEndRef} />
             </div>
             <div className="p-4 bg-white border-t border-slate-200 rounded-b-xl">
               <div className="flex gap-2">
                 <input 
                   type="text" 
                   value={input}
                   onChange={(e) => setInput(e.target.value)}
                   onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                   placeholder={isHistoryView ? "Chat unavailable" : "Ex: Does he have leadership experience?"}
                   disabled={isChatLoading || isHistoryView}
                   className="flex-1 border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm disabled:bg-slate-100 disabled:text-slate-400"
                 />
                 <button 
                   onClick={handleSendMessage}
                   disabled={isChatLoading || !input.trim() || isHistoryView}
                   className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                 >
                   <Send className="w-5 h-5" />
                 </button>
               </div>
             </div>
          </div>
        </div>

        {/* Right Column: Detailed Analysis */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
               <h3 className="flex items-center text-green-700 font-semibold mb-4">
                 <CheckCircle className="w-5 h-5 mr-2" /> Strengths
               </h3>
               <ul className="space-y-3">
                 {data.strengths.map((s, i) => (
                   <li key={i} className="flex items-start text-sm text-slate-700">
                     <span className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                     {s}
                   </li>
                 ))}
               </ul>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
               <h3 className="flex items-center text-red-600 font-semibold mb-4">
                 <XCircle className="w-5 h-5 mr-2" /> Weaknesses / Missing Info
               </h3>
               <ul className="space-y-3">
                 {data.weaknesses.map((w, i) => (
                   <li key={i} className="flex items-start text-sm text-slate-700">
                     <span className="w-1.5 h-1.5 bg-red-400 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                     {w}
                   </li>
                 ))}
               </ul>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl shadow-sm border border-blue-100 p-6">
            <h3 className="flex items-center text-blue-800 font-semibold mb-4">
              <RefreshCw className="w-5 h-5 mr-2" /> AI Suggested Rewrites
            </h3>
            <p className="text-sm text-blue-600 mb-4">Optimized bullet points for better impact and readability.</p>
            <div className="space-y-3">
              {data.refinedBulletPoints.map((point, i) => (
                <div key={i} className="bg-white/80 p-3 rounded-lg border border-blue-100 text-slate-800 text-sm shadow-sm">
                  {point}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileMimeType, setFileMimeType] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<CVRecord[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName,
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL,
          isGuest: false
        });
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
  };

  const handleLogout = async () => {
    if (!user?.isGuest) {
      await signOut(auth);
    }
    setUser(null);
    setAnalysisResult(null);
    setFileBase64(null);
    setShowHistory(false);
  };

  const handleFileSelect = async (file: File) => {
    if (!user) return;
    setAnalyzing(true);
    setAnalysisResult(null);
    
    try {
      const { base64, mimeType } = await processPDF(file);
      setFileBase64(base64);
      setFileMimeType(mimeType);

      const result = await analyzeCV(base64, mimeType);
      setAnalysisResult(result);

      if (user.uid && !user.isGuest) {
         await saveAnalysis(user.uid, file.name, result);
      }

    } catch (error) {
      console.error("Analysis failed", error);
      alert("Analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const loadHistory = async () => {
    if (user?.uid && !user.isGuest) {
      const records = await getUserHistory(user.uid);
      setHistory(records);
    }
  };

  const toggleHistory = () => {
    if (!showHistory) {
      loadHistory();
    }
    setShowHistory(!showHistory);
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;
  }

  if (!user) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Header 
        user={user} 
        onLogout={handleLogout} 
        onNavigateHome={() => {
            setAnalysisResult(null);
            setShowHistory(false);
        }}
        toggleHistory={toggleHistory}
      />

      <main>
        {showHistory ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h2 className="text-2xl font-bold mb-6">Analysis History</h2>
            <div className="grid gap-4">
              {history.map(record => (
                <div key={record.id} className="bg-white p-4 rounded-lg shadow border border-slate-200 cursor-pointer hover:border-blue-400 transition-colors"
                     onClick={() => {
                        setAnalysisResult(record.result);
                        setFileBase64(null);
                        setFileMimeType(null);
                        setShowHistory(false);
                     }}
                >
                  <div className="flex justify-between items-center">
                    <div>
                        <h3 className="font-semibold text-lg">{record.fileName}</h3>
                        <p className="text-sm text-slate-500">{new Date(record.timestamp).toLocaleString()}</p>
                    </div>
                    <div className="text-2xl font-bold text-blue-600">
                        {record.result.score}
                    </div>
                  </div>
                </div>
              ))}
              {history.length === 0 && <p className="text-slate-500">No history found.</p>}
            </div>
          </div>
        ) : analysisResult ? (
          <AnalysisView 
            data={analysisResult} 
            fileBase64={fileBase64}
            mimeType={fileMimeType}
            onBack={() => setAnalysisResult(null)} 
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 px-4">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h1 className="text-4xl font-extrabold text-slate-900 sm:text-5xl mb-4">
                Optimize Your Resume with <span className="text-blue-600">Gemini AI</span>
              </h1>
              <p className="text-lg text-slate-600">
                Upload your CV to get an instant professional assessment, score, and tailored improvement suggestions powered by Google's most capable AI.
              </p>
            </div>
            
            {analyzing ? (
              <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl shadow-lg border border-blue-100">
                 <div className="w-16 h-16 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin mb-6"></div>
                 <h3 className="text-xl font-semibold text-slate-800 animate-pulse">Analyzing Resume...</h3>
                 <p className="text-slate-500 mt-2">Reading structure, identifying skills, and checking formatting.</p>
              </div>
            ) : (
              <FileUpload onFileSelect={handleFileSelect} />
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;