import React from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { GroundingChunk } from '../types';

interface SourceCardProps {
  chunk: GroundingChunk;
  index: number;
}

export const SourceCard: React.FC<SourceCardProps> = ({ chunk, index }) => {
  if (!chunk.web?.uri) return null;

  const url = chunk.web.uri;
  const title = chunk.web.title || new URL(url).hostname;
  const domain = new URL(url).hostname.replace('www.', '');

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-start gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition-all duration-200 group"
    >
      <div className="mt-0.5 flex-shrink-0 text-slate-400 group-hover:text-blue-500 transition-colors">
        <Globe size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-medium text-slate-800 truncate group-hover:text-blue-600 transition-colors">
          {title}
        </h4>
        <p className="text-xs text-slate-500 truncate mt-0.5">{domain}</p>
      </div>
      <div className="mt-0.5 flex-shrink-0 text-slate-300 group-hover:text-blue-400">
        <ExternalLink size={14} />
      </div>
    </a>
  );
};