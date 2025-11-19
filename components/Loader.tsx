import React from 'react';

interface LoaderProps {
  message: string;
}

export const Loader: React.FC<LoaderProps> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-4 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 shadow-xl animate-in fade-in zoom-in duration-300">
      <div className="relative w-16 h-16">
        <div className="absolute top-0 left-0 w-full h-full border-4 border-cyan-500 rounded-full opacity-20 animate-ping"></div>
        <div className="absolute top-0 left-0 w-full h-full border-t-4 border-cyan-400 rounded-full animate-spin"></div>
      </div>
      <p className="text-cyan-100 font-medium tracking-wide text-lg animate-pulse">{message}</p>
    </div>
  );
};