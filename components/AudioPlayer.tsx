import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, RefreshCw } from 'lucide-react';

interface AudioPlayerProps {
  audioBuffer: AudioBuffer | null;
  audioContext: AudioContext | null;
  autoPlay?: boolean;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioBuffer, audioContext, autoPlay = false }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  const animationRef = useRef<number>(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (audioBuffer) {
      setDuration(audioBuffer.duration);
      if (autoPlay) {
        play();
      }
    }
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBuffer]);

  const updateProgress = () => {
    if (audioContext && isPlaying) {
      const elapsed = audioContext.currentTime - startTimeRef.current;
      const p = Math.min((elapsed / duration) * 100, 100);
      setProgress(p);
      
      if (elapsed >= duration) {
        setIsPlaying(false);
        setProgress(100);
        cancelAnimationFrame(animationRef.current);
        return;
      }
      animationRef.current = requestAnimationFrame(updateProgress);
    }
  };

  const play = async () => {
    if (!audioBuffer || !audioContext) return;
    
    // If context is suspended (browsers require gesture), resume it
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    // Stop existing
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch(e) {}
    }

    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    
    // Handle resuming from pause logic roughly (simplification: restart for now or offset)
    // For simplicity in this demo, we restart playback if it finished or was stopped, 
    // but if we wanted pause/resume we'd track offset. 
    // Let's restart for simplicity to ensure sync.
    
    source.start(0, pauseTimeRef.current); // Start from paused time
    startTimeRef.current = audioContext.currentTime - pauseTimeRef.current;
    
    sourceRef.current = source;
    setIsPlaying(true);
    
    source.onended = () => {
       // Handle natural end vs stop
    };

    animationRef.current = requestAnimationFrame(updateProgress);
  };

  const pause = () => {
    if (sourceRef.current && audioContext) {
      sourceRef.current.stop();
      sourceRef.current = null;
      setIsPlaying(false);
      cancelAnimationFrame(animationRef.current);
      // Calculate where we paused
      const elapsed = audioContext.currentTime - startTimeRef.current;
      pauseTimeRef.current = elapsed % duration;
    }
  };

  const stop = () => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch(e) {}
      sourceRef.current = null;
    }
    setIsPlaying(false);
    setProgress(0);
    pauseTimeRef.current = 0;
    cancelAnimationFrame(animationRef.current);
  };

  const togglePlay = () => {
    if (isPlaying) {
      pause();
    } else {
      if (progress >= 100) {
        pauseTimeRef.current = 0; // Restart if finished
      }
      play();
    }
  };

  return (
    <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 w-[90%] max-w-md z-50">
      <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-4 rounded-2xl shadow-2xl flex items-center space-x-4">
        
        <button 
          onClick={togglePlay}
          className="w-12 h-12 flex items-center justify-center bg-cyan-500 hover:bg-cyan-400 text-white rounded-full shadow-lg transition-all transform active:scale-95 shrink-0"
        >
          {isPlaying ? <Pause className="fill-current w-5 h-5" /> : <Play className="fill-current w-5 h-5 ml-1" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between text-xs text-cyan-200 mb-1 font-medium">
            <span>Audio Guide</span>
            <span>{isPlaying ? 'Playing' : 'Paused'}</span>
          </div>
          <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full transition-all duration-100"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        <button 
          onClick={() => { pauseTimeRef.current = 0; play(); }}
          className="p-2 text-white/70 hover:text-white transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};