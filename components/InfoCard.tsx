import React, { useState } from 'react';
import { MapPin, ExternalLink, ChevronUp, ChevronDown, BookOpen } from 'lucide-react';

interface InfoCardProps {
  title: string;
  description: string;
  sources: { title: string; url: string }[];
  isExpanded: boolean;
  toggleExpand: () => void;
}

export const InfoCard: React.FC<InfoCardProps> = ({ title, description, sources, isExpanded, toggleExpand }) => {
  return (
    <div 
      className={`transition-all duration-500 ease-out bg-black/80 backdrop-blur-xl border-t border-white/10 rounded-t-[2.5rem] overflow-hidden flex flex-col ${isExpanded ? 'h-[75vh]' : 'h-48'}`}
    >
      {/* Handle Bar */}
      <div className="w-full flex justify-center pt-3 pb-1 cursor-pointer touch-none" onClick={toggleExpand}>
        <div className="w-10 h-1 bg-white/20 rounded-full"></div>
      </div>

      <div className="px-6 pt-2 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-start justify-between mb-4 shrink-0 cursor-pointer" onClick={toggleExpand}>
          <div>
            <div className="flex items-center space-x-2 text-cyan-400 mb-2">
              <MapPin className="w-3 h-3" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Identified Location</span>
            </div>
            <h1 className="text-2xl font-bold text-white leading-tight tracking-tight line-clamp-1 pr-2">{title}</h1>
          </div>
          <button className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors text-gray-300">
            {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 pr-2 custom-scrollbar">
          {/* Description */}
          <div className="prose prose-invert prose-sm max-w-none mb-8">
             <p className="text-gray-300 leading-7 text-[15px] font-light">{description}</p>
          </div>

          {/* Sources / Grounding */}
          {sources.length > 0 && (
            <div className="border-t border-white/10 pt-6 pb-6">
              <div className="flex items-center space-x-2 text-gray-500 mb-4">
                <BookOpen className="w-3 h-3" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Sources</span>
              </div>
              <div className="grid gap-3">
                {sources.map((source, idx) => (
                  <a 
                    key={idx}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-all border border-white/5 hover:border-white/10 group"
                  >
                    <span className="text-sm text-cyan-200/80 truncate pr-4 group-hover:text-cyan-100 transition-colors">{source.title}</span>
                    <ExternalLink className="w-3 h-3 text-gray-600 group-hover:text-white transition-colors" />
                  </a>
                ))}
              </div>
            </div>
          )}
          
          {/* Large Spacer for bottom safe area + audio player */}
          <div className="h-48"></div>
        </div>
      </div>
    </div>
  );
};