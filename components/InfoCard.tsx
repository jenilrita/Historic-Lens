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
      className={`transition-all duration-500 ease-in-out bg-black/70 backdrop-blur-xl border-t border-white/20 rounded-t-3xl overflow-hidden flex flex-col ${isExpanded ? 'h-[60vh]' : 'h-48'}`}
    >
      {/* Handle Bar */}
      <div className="w-full flex justify-center pt-3 pb-1 cursor-pointer" onClick={toggleExpand}>
        <div className="w-12 h-1.5 bg-white/30 rounded-full"></div>
      </div>

      <div className="px-6 pt-2 pb-6 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between mb-4 shrink-0 cursor-pointer" onClick={toggleExpand}>
          <div>
            <div className="flex items-center space-x-2 text-cyan-400 mb-1">
              <MapPin className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Recognized Landmark</span>
            </div>
            <h1 className="text-3xl font-bold text-white leading-tight">{title}</h1>
          </div>
          <button className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
            {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 pr-2 space-y-6 custom-scrollbar">
          {/* Description */}
          <div className="prose prose-invert prose-sm max-w-none">
             <p className="text-gray-200 leading-relaxed text-base">{description}</p>
          </div>

          {/* Sources / Grounding */}
          {sources.length > 0 && (
            <div className="border-t border-white/10 pt-4">
              <div className="flex items-center space-x-2 text-gray-400 mb-3">
                <BookOpen className="w-4 h-4" />
                <span className="text-xs font-bold uppercase">Verified Sources</span>
              </div>
              <div className="grid gap-2">
                {sources.map((source, idx) => (
                  <a 
                    key={idx}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors group"
                  >
                    <span className="text-sm text-cyan-200 truncate pr-4">{source.title}</span>
                    <ExternalLink className="w-3 h-3 text-gray-500 group-hover:text-white transition-colors" />
                  </a>
                ))}
              </div>
            </div>
          )}
          
          {/* Spacer for bottom safe area */}
          <div className="h-20"></div>
        </div>
      </div>
    </div>
  );
};