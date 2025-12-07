import React, { useState, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import { AnalysisResult } from '../types';
import { SourceCard } from './SourceCard';
import { SentimentChart } from './SentimentChart';
import { Sparkles, MessageSquareQuote, ArrowRight, ThumbsUp, ThumbsDown, Check, Link as LinkIcon, TrendingUp, Filter, ThumbsUp as ThumbsUpIcon, ThumbsDown as ThumbsDownIcon, LayoutList, Trophy, Scale, Target } from 'lucide-react';

interface ResultDisplayProps {
  result: AnalysisResult;
  onSuggestionClick: (query: string) => void;
  query?: string; 
}

type TimeRange = '6M' | '1Y' | '2Y';
type SentimentFilter = 'ALL' | 'PROS' | 'CONS';

export const ResultDisplay: React.FC<ResultDisplayProps> = ({ result, onSuggestionClick, query }) => {
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const [copied, setCopied] = useState(false);
  
  // Filter States
  const [timeRange, setTimeRange] = useState<TimeRange>('2Y');
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilter>('ALL');

  // Filter out chunks that don't have web data
  const validSources = result.sources.filter(s => s.web && s.web.uri);
  const uniqueSources = validSources.filter((v, i, a) => a.findIndex(t => (t.web?.uri === v.web?.uri)) === i);
  
  // Sort sources: Reddit first!
  const sortedSources = [...uniqueSources].sort((a, b) => {
    const isRedditA = a.web?.uri?.includes('reddit.com') || a.web?.title?.toLowerCase().includes('reddit');
    const isRedditB = b.web?.uri?.includes('reddit.com') || b.web?.title?.toLowerCase().includes('reddit');
    if (isRedditA && !isRedditB) return -1;
    if (!isRedditA && isRedditB) return 1;
    return 0;
  });

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareUrl = encodeURIComponent(window.location.href);
  const shareText = encodeURIComponent(`Check out this AI sentiment analysis for "${query || 'my search'}"`);

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 40) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };
  
  const scoreColorClass = getScoreColor(result.sentimentScore);

  // Filter Chart Data
  const filteredTrendData = useMemo(() => {
    if (!result.sentimentTrend) return [];
    const count = result.sentimentTrend.length;
    if (timeRange === '6M') return result.sentimentTrend.slice(Math.max(0, count - 6));
    if (timeRange === '1Y') return result.sentimentTrend.slice(Math.max(0, count - 12));
    return result.sentimentTrend;
  }, [result.sentimentTrend, timeRange]);

  const relevanceScore = result.relevanceScore || 0;
  const relevanceColor = relevanceScore > 80 ? 'bg-green-500' : relevanceScore > 50 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in-up">
      {/* Main Content Area */}
      <div className="lg:col-span-8 space-y-6">

        {/* Comparison Card (Conditional) */}
        {result.comparison && (
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl shadow-sm border border-indigo-100 p-6 overflow-hidden relative">
            <div className="flex items-center gap-2 text-indigo-600 font-semibold uppercase tracking-wider text-xs mb-4">
              <Scale size={16} />
              <span>Head-to-Head Comparison</span>
            </div>
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
               <div>
                  <h3 className="text-xl font-bold text-slate-800">
                    {result.comparison.item1Name} <span className="text-slate-400 font-light mx-1">vs</span> {result.comparison.item2Name}
                  </h3>
                  <p className="text-slate-600 text-sm mt-1">{result.comparison.summary}</p>
               </div>
               <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-indigo-100 flex items-center gap-2 shrink-0">
                  <Trophy size={18} className="text-yellow-500 fill-yellow-500" />
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Winner</span>
                    <span className="text-sm font-bold text-indigo-700">{result.comparison.winner}</span>
                  </div>
               </div>
            </div>

            <div className="bg-white/60 rounded-xl overflow-hidden border border-indigo-100">
               <div className="grid grid-cols-3 bg-indigo-100/50 p-3 text-xs font-bold text-indigo-900 uppercase tracking-wider">
                  <div>Feature</div>
                  <div>{result.comparison.item1Name}</div>
                  <div>{result.comparison.item2Name}</div>
               </div>
               <div className="divide-y divide-indigo-50">
                  {result.comparison.points.map((point, idx) => (
                    <div key={idx} className="grid grid-cols-3 p-3 text-sm">
                       <div className="font-medium text-slate-700">{point.feature}</div>
                       <div className={`${point.winner === 'item1' ? 'text-green-600 font-semibold' : 'text-slate-600'}`}>
                         {point.item1}
                       </div>
                       <div className={`${point.winner === 'item2' ? 'text-green-600 font-semibold' : 'text-slate-600'}`}>
                         {point.item2}
                       </div>
                    </div>
                  ))}
               </div>
            </div>
          </div>
        )}
        
        {/* Sentiment Overview Card with Filter */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
           <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
              <div className="flex items-center gap-2 text-slate-500 font-semibold uppercase tracking-wider text-xs">
                <TrendingUp size={16} />
                <span>Sentiment Trend</span>
              </div>
              
              <div className="flex items-center gap-2">
                 {/* Score Badge */}
                 <div className={`px-3 py-1 rounded-full text-xs font-bold border ${scoreColorClass} flex items-center gap-1 mr-2`}>
                   {result.sentimentScore >= 75 ? 'Positive' : result.sentimentScore >= 40 ? 'Mixed' : 'Negative'}
                   <span className="ml-1 text-sm">{result.sentimentScore}/100</span>
                 </div>

                 {/* Time Range Filter */}
                 <div className="flex bg-slate-100 rounded-lg p-1">
                   {(['6M', '1Y', '2Y'] as TimeRange[]).map((range) => (
                     <button
                       key={range}
                       onClick={() => setTimeRange(range)}
                       className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                         timeRange === range 
                           ? 'bg-white text-blue-600 shadow-sm' 
                           : 'text-slate-500 hover:text-slate-700'
                       }`}
                     >
                       {range}
                     </button>
                   ))}
                 </div>
              </div>
           </div>
           
           <div className="h-[220px] w-full">
              <SentimentChart data={filteredTrendData} />
           </div>
           <div className="mt-2 text-center text-xs text-slate-400">
             Showing sentiment data for the last {timeRange === '6M' ? '6 months' : timeRange === '1Y' ? 'year' : '2 years'}.
           </div>
        </div>

        {/* Text Analysis Card with Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 flex flex-col min-h-[400px]">
          
          {/* Header & Share */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-blue-600 font-semibold uppercase tracking-wider text-xs">
              <Sparkles size={16} />
              <span>AI Analysis</span>
            </div>
            
            <div className="flex items-center gap-2">
               {/* Share Buttons */}
               <a href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`} target="_blank" rel="noopener noreferrer" className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"><svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg></a>
               <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} target="_blank" rel="noopener noreferrer" className="p-2 text-slate-400 hover:text-[#0077b5] hover:bg-blue-50 rounded-lg transition-colors"><svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a>
               <a href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`} target="_blank" rel="noopener noreferrer" className="p-2 text-slate-400 hover:text-[#1877f2] hover:bg-blue-50 rounded-lg transition-colors"><svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg></a>
               <button onClick={handleCopyLink} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">{copied ? <Check size={16} className="text-green-500" /> : <LinkIcon size={16} />}</button>
            </div>
          </div>

          {/* Sentiment Filter Tabs */}
          <div className="flex border-b border-slate-100 mb-6">
            <button 
              onClick={() => setSentimentFilter('ALL')}
              className={`pb-3 px-4 text-sm font-medium transition-colors border-b-2 flex items-center gap-2 ${sentimentFilter === 'ALL' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            >
              <LayoutList size={16} /> Overview
            </button>
            <button 
              onClick={() => setSentimentFilter('PROS')}
              className={`pb-3 px-4 text-sm font-medium transition-colors border-b-2 flex items-center gap-2 ${sentimentFilter === 'PROS' ? 'border-green-500 text-green-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            >
              <ThumbsUpIcon size={16} /> Pros
            </button>
            <button 
              onClick={() => setSentimentFilter('CONS')}
              className={`pb-3 px-4 text-sm font-medium transition-colors border-b-2 flex items-center gap-2 ${sentimentFilter === 'CONS' ? 'border-red-500 text-red-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            >
              <ThumbsDownIcon size={16} /> Cons
            </button>
          </div>
          
          <div className="markdown-body text-slate-700 flex-grow animate-fade-in">
            {/* OVERVIEW TAB */}
            {sentimentFilter === 'ALL' && (
              <>
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Verdict</h3>
                  <ReactMarkdown>{result.verdict}</ReactMarkdown>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Reddit Consensus</h3>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <ReactMarkdown>{result.redditConsensus}</ReactMarkdown>
                  </div>
                </div>
              </>
            )}

            {/* PROS TAB */}
            {sentimentFilter === 'PROS' && (
               <div>
                  <h3 className="text-lg font-bold text-green-700 mb-4 flex items-center gap-2">
                    <ThumbsUpIcon size={20} className="fill-green-100" /> What people love
                  </h3>
                  {result.pros && result.pros.length > 0 ? (
                    <ul className="space-y-3">
                      {result.pros.map((pro, idx) => (
                        <li key={idx} className="flex items-start gap-3 p-3 bg-green-50/50 rounded-lg border border-green-100">
                           <Check size={18} className="text-green-600 mt-0.5 flex-shrink-0" />
                           <span className="text-slate-700">{pro}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500 italic">No specific pros identified.</p>
                  )}
               </div>
            )}

            {/* CONS TAB */}
            {sentimentFilter === 'CONS' && (
               <div>
                  <h3 className="text-lg font-bold text-red-700 mb-4 flex items-center gap-2">
                    <ThumbsDownIcon size={20} className="fill-red-100" /> Common complaints
                  </h3>
                  {result.cons && result.cons.length > 0 ? (
                    <ul className="space-y-3">
                      {result.cons.map((con, idx) => (
                        <li key={idx} className="flex items-start gap-3 p-3 bg-red-50/50 rounded-lg border border-red-100">
                           <div className="text-red-500 mt-0.5 flex-shrink-0">•</div>
                           <span className="text-slate-700">{con}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500 italic">No specific cons identified.</p>
                  )}
               </div>
            )}
          </div>

          {/* Feedback Section */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
            <span className="text-sm text-slate-400">Was this analysis helpful?</span>
            <div className="flex gap-2">
              <button 
                onClick={() => setFeedback(feedback === 'up' ? null : 'up')}
                className={`p-2 rounded-full transition-colors flex items-center gap-2 text-sm ${
                  feedback === 'up' 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {feedback === 'up' ? <Check size={16} /> : <ThumbsUp size={16} />}
              </button>
              <button 
                onClick={() => setFeedback(feedback === 'down' ? null : 'down')}
                className={`p-2 rounded-full transition-colors ${
                  feedback === 'down' 
                    ? 'bg-red-100 text-red-700' 
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                <ThumbsDown size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Suggestions Section */}
        {result.suggestions && result.suggestions.length > 0 && (
          <div className="space-y-3">
             <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider ml-1">
               Keep Exploring
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
               {result.suggestions.map((question, idx) => (
                 <button
                   key={idx}
                   onClick={() => onSuggestionClick(question)}
                   className="text-left p-4 bg-white border border-slate-200 rounded-xl hover:border-blue-400 hover:shadow-md transition-all duration-200 group flex flex-col justify-between h-full"
                 >
                   <span className="text-sm font-medium text-slate-700 group-hover:text-blue-700 line-clamp-3">
                     {question}
                   </span>
                   <div className="mt-3 flex items-center text-xs text-blue-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                     Ask AI <ArrowRight size={12} className="ml-1" />
                   </div>
                 </button>
               ))}
             </div>
          </div>
        )}
      </div>

      {/* Sources Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        
        {/* Relevance Score Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
           <div className="flex items-center gap-2 mb-3 text-slate-500 font-semibold uppercase tracking-wider text-xs">
             <Target size={16} />
             <span>Search Relevance</span>
           </div>
           <div className="flex items-end gap-3">
             <div className="flex-1">
               <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                 <span>Confidence</span>
                 <span>{relevanceScore}%</span>
               </div>
               <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                 <div 
                   className={`h-full rounded-full transition-all duration-1000 ${relevanceColor}`} 
                   style={{ width: `${relevanceScore}%` }}
                 ></div>
               </div>
             </div>
           </div>
           <p className="text-xs text-slate-400 mt-2">
             {relevanceScore > 80 
               ? "High quality matches found for this query." 
               : relevanceScore > 50 
               ? "Matches are relevant but may be general." 
               : "Low relevance. Results may be generic."}
           </p>
        </div>

        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 sticky top-6">
          <div className="flex items-center gap-2 mb-4 text-slate-500 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 pb-2">
            <MessageSquareQuote size={16} />
            <span>Sources ({sortedSources.length})</span>
          </div>
          
          {sortedSources.length > 0 ? (
            <div className="space-y-3 max-h-[calc(100vh-350px)] overflow-y-auto pr-1 custom-scrollbar">
              {sortedSources.map((chunk, idx) => (
                <SourceCard key={idx} chunk={chunk} index={idx} />
              ))}
            </div>
          ) : (
            <div className="text-sm text-slate-500 italic">
              No direct source links returned. The AI may have used general knowledge or internal data.
            </div>
          )}
          
          <div className="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-400">
             Grounding provided by Google Search. Always verify important information.
          </div>
        </div>
      </div>
    </div>
  );
};