import React, { useState, useEffect, KeyboardEvent } from 'react';
import { Search, Loader2, MessageCircle, History, X, Trash2, ChevronRight } from 'lucide-react';
import { analyzeSentiment } from './services/geminiService';
import { AnalysisResult, AnalysisStatus } from './types';
import { ResultDisplay } from './components/ResultDisplay';

const SAMPLE_QUERIES = [
  "Is the iPhone 15 Pro worth it in 2025?",
  "Best coffee shop in Seattle for working",
  "Cyberpunk 2077 current state reviews",
  "Herman Miller Aeron chair reddit review"
];

function App() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // History State
  const [history, setHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Initialize from URL and LocalStorage
  useEffect(() => {
    // Load History
    const savedHistory = localStorage.getItem('sentiment_scout_history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }

    // Check URL for query
    const params = new URLSearchParams(window.location.search);
    const urlQuery = params.get('q');
    if (urlQuery) {
      performSearch(urlQuery, false);
    }
  }, []);

  const addToHistory = (searchQuery: string) => {
    const cleanQuery = searchQuery.trim();
    if (!cleanQuery) return;

    setHistory(prev => {
      const newHistory = [cleanQuery, ...prev.filter(h => h !== cleanQuery)].slice(0, 20);
      localStorage.setItem('sentiment_scout_history', JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const removeFromHistory = (itemToRemove: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => {
      const newHistory = prev.filter(item => item !== itemToRemove);
      localStorage.setItem('sentiment_scout_history', JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('sentiment_scout_history');
  };

  const performSearch = async (searchQuery: string, updateUrl = true) => {
    if (!searchQuery.trim()) return;

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setStatus(AnalysisStatus.LOADING);
    setError(null);
    setResult(null);
    setQuery(searchQuery);
    setShowHistory(false);

    // Update URL
    if (updateUrl) {
      try {
        const newUrl = `${window.location.pathname}?q=${encodeURIComponent(searchQuery)}`;
        window.history.pushState({ path: newUrl }, '', newUrl);
      } catch (e) {
        // Silently catch errors in environments where pushState is restricted (e.g. Blob URLs)
        console.debug("Could not update URL history:", e);
      }
    }

    // Add to history
    addToHistory(searchQuery);

    try {
      const data = await analyzeSentiment(searchQuery);
      setResult(data);
      setStatus(AnalysisStatus.SUCCESS);
    } catch (err) {
      setError("Failed to analyze sentiment. Please try again.");
      setStatus(AnalysisStatus.ERROR);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      performSearch(query);
    }
  };

  const handleNewSearch = () => {
    setResult(null);
    setStatus(AnalysisStatus.IDLE);
    setQuery('');
    // Clear URL param
    try {
      window.history.pushState({}, '', window.location.pathname);
    } catch (e) {
      console.debug("Could not clear URL history:", e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden relative">
      
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2 cursor-pointer" onClick={handleNewSearch}>
                <div className="bg-blue-600 p-2 rounded-lg text-white">
                    <MessageCircle size={20} />
                </div>
                <h1 className="text-xl font-bold tracking-tight text-slate-800 hidden sm:block">Sentiment Scout</h1>
                <h1 className="text-xl font-bold tracking-tight text-slate-800 sm:hidden">Scout</h1>
            </div>
            
            <div className="flex items-center gap-2">
              {status === AnalysisStatus.SUCCESS && (
                 <button 
                   onClick={handleNewSearch}
                   className="hidden sm:block text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors mr-2"
                 >
                   New Search
                 </button>
              )}
              
              <button 
                onClick={() => setShowHistory(true)}
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors relative"
                aria-label="History"
              >
                <History size={20} />
                {history.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-500 rounded-full border border-white"></span>
                )}
              </button>
            </div>
        </div>
      </header>

      {/* History Sidebar/Drawer */}
      <div 
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-30 transition-opacity duration-300 ${showHistory ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={() => setShowHistory(false)}
      />
      <div className={`fixed inset-y-0 right-0 w-80 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-40 flex flex-col ${showHistory ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h2 className="font-semibold text-slate-800 flex items-center gap-2">
            <History size={18} /> Recent Searches
          </h2>
          <button 
            onClick={() => setShowHistory(false)}
            className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-200 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2">
          {history.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm gap-2 opacity-60">
              <Search size={32} />
              <p>No recent history</p>
            </div>
          ) : (
            <div className="space-y-1">
              {history.map((item, idx) => (
                <div 
                  key={idx}
                  onClick={() => performSearch(item)}
                  className="group flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors border border-transparent hover:border-slate-100"
                >
                  <span className="text-sm text-slate-700 truncate font-medium">{item}</span>
                  <button 
                    onClick={(e) => removeFromHistory(item, e)}
                    className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 p-1.5 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {history.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <button 
              onClick={clearHistory}
              className="w-full py-2 px-4 text-xs font-semibold text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
            >
              Clear History
            </button>
          </div>
        )}
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        
        {/* Search / Input Area */}
        <div className={`transition-all duration-500 ease-in-out ${status === AnalysisStatus.IDLE ? 'translate-y-[10vh]' : 'translate-y-0'}`}>
          
          <div className="text-center mb-10">
             {status === AnalysisStatus.IDLE && (
                <>
                  <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight">
                    What are people saying about...
                  </h2>
                  <p className="text-lg text-slate-500 max-w-2xl mx-auto">
                    Aggregating authentic feedback from Reddit, forums, and Google Reviews to give you the real verdict.
                  </p>
                </>
             )}
          </div>

          <div className="relative max-w-2xl mx-auto">
            <div className="relative group">
              <div className={`absolute -inset-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl opacity-20 group-hover:opacity-40 transition duration-200 blur ${status === AnalysisStatus.LOADING ? 'animate-pulse' : ''}`}></div>
              <div className="relative bg-white rounded-xl shadow-xl flex items-center p-2 border border-slate-100">
                <Search className="ml-4 text-slate-400 w-6 h-6" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="e.g. 'Sony WH-1000XM5 reviews' or 'Best ramen in Tokyo'"
                  className="w-full bg-transparent border-none focus:ring-0 text-lg p-4 text-slate-800 placeholder:text-slate-300"
                  disabled={status === AnalysisStatus.LOADING}
                />
                <button
                  onClick={() => performSearch(query)}
                  disabled={!query.trim() || status === AnalysisStatus.LOADING}
                  className="bg-slate-900 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 min-w-[120px] justify-center"
                >
                  {status === AnalysisStatus.LOADING ? (
                    <Loader2 className="animate-spin w-5 h-5" />
                  ) : (
                    <span>Analyze</span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Sample Queries (Only show when idle) */}
          {status === AnalysisStatus.IDLE && (
            <div className="mt-8 flex flex-wrap justify-center gap-3 max-w-3xl mx-auto">
              {SAMPLE_QUERIES.map((q) => (
                <button
                  key={q}
                  onClick={() => performSearch(q)}
                  className="bg-white border border-slate-200 text-slate-600 px-4 py-2 rounded-full text-sm hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 shadow-sm"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Loading State Skeleton */}
        {status === AnalysisStatus.LOADING && (
          <div className="mt-16 max-w-4xl mx-auto space-y-6 animate-pulse">
            <div className="h-8 bg-slate-200 rounded w-1/3 mx-auto mb-12"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
               <div className="lg:col-span-2 space-y-4">
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-4 bg-slate-200 rounded w-full"></div>
                  <div className="h-4 bg-slate-200 rounded w-5/6"></div>
                  <div className="h-40 bg-slate-200 rounded w-full mt-6"></div>
               </div>
               <div className="lg:col-span-1 space-y-4">
                 <div className="h-24 bg-slate-200 rounded w-full"></div>
                 <div className="h-24 bg-slate-200 rounded w-full"></div>
                 <div className="h-24 bg-slate-200 rounded w-full"></div>
               </div>
            </div>
            <div className="text-center text-slate-400 text-sm mt-8">
              Prioritizing Reddit threads and authentic forum discussions...
            </div>
          </div>
        )}

        {/* Error State */}
        {status === AnalysisStatus.ERROR && (
          <div className="mt-12 text-center p-8 bg-red-50 rounded-2xl border border-red-100 text-red-600 max-w-2xl mx-auto">
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {/* Result Display */}
        {status === AnalysisStatus.SUCCESS && result && (
          <div className="mt-12">
             <ResultDisplay result={result} onSuggestionClick={performSearch} query={query} />
          </div>
        )}

      </main>
      
      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 text-sm">
        <p>&copy; {new Date().getFullYear()} Sentiment Scout. Powered by Gemini 2.5.</p>
      </footer>

    </div>
  );
}

export default App;