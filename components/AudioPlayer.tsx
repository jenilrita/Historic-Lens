import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, RotateCw, RefreshCw } from 'lucide-react';

interface AudioPlayerProps {
  audioBuffer: AudioBuffer | null;
  audioContext: AudioContext | null;
  autoPlay?: boolean;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioBuffer, audioContext, autoPlay = false }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTimeStr, setCurrentTimeStr] = useState("0:00");
  const [durationStr, setDurationStr] = useState("0:00");

  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0); // Time offset in the buffer where we paused
  const animationRef = useRef<number>(0);

  useEffect(() => {
    if (audioBuffer) {
      setDuration(audioBuffer.duration);
      setDurationStr(formatTime(audioBuffer.duration));
      if (autoPlay) {
        play();
      }
    }
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBuffer]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const updateProgress = () => {
    if (audioContext && isPlaying) {
      const elapsed = audioContext.currentTime - startTimeRef.current;
      // Clamp elapsed to duration (it might slightly exceed before onended fires)
      const clampedElapsed = Math.min(elapsed, duration);
      
      setProgress((clampedElapsed / duration) * 100);
      setCurrentTimeStr(formatTime(clampedElapsed));

      if (elapsed >= duration) {
        handleEnd();
        return;
      }
      animationRef.current = requestAnimationFrame(updateProgress);
    }
  };

  const handleEnd = () => {
    setIsPlaying(false);
    setProgress(100);
    pauseTimeRef.current = 0;
    cancelAnimationFrame(animationRef.current);
  };

  const play = async () => {
    if (!audioBuffer || !audioContext) return;
    
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    // Clean up old source
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch(e) {}
    }

    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    
    // If we finished previously, restart from 0
    if (progress >= 100) {
      pauseTimeRef.current = 0;
    }

    // Start playing from the paused time offset
    source.start(0, pauseTimeRef.current);
    
    // Record when we started in "AudioContext time", adjusted by how far into the buffer we are
    startTimeRef.current = audioContext.currentTime - pauseTimeRef.current;
    
    sourceRef.current = source;
    setIsPlaying(true);
    
    animationRef.current = requestAnimationFrame(updateProgress);
  };

  const pause = () => {
    if (sourceRef.current && audioContext) {
      sourceRef.current.stop();
      sourceRef.current = null;
      setIsPlaying(false);
      cancelAnimationFrame(animationRef.current);
      
      // Calculate where we were in the buffer when we paused
      const elapsed = audioContext.currentTime - startTimeRef.current;
      pauseTimeRef.current = elapsed;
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
    setCurrentTimeStr("0:00");
    cancelAnimationFrame(animationRef.current);
  };

  const togglePlay = () => {
    if (isPlaying) pause();
    else play();
  };

  const seek = (seconds: number) => {
    if (!audioBuffer) return;

    // Calculate current position
    let currentPos = pauseTimeRef.current;
    if (isPlaying && audioContext) {
      currentPos = audioContext.currentTime - startTimeRef.current;
    }

    // Determine new position
    let newPos = currentPos + seconds;
    if (newPos < 0) newPos = 0;
    if (newPos > duration) newPos = duration;

    // Apply seek
    pauseTimeRef.current = newPos;
    
    // Update UI immediately
    const p = (newPos / duration) * 100;
    setProgress(p);
    setCurrentTimeStr(formatTime(newPos));

    // If we were playing, restart at new position
    if (isPlaying) {
       play(); 
    }
  };

  return (
    <div className="bg-gray-900/90 backdrop-blur-2xl border border-white/10 p-4 rounded-3xl shadow-2xl shadow-black/50">
      {/* Progress Bar */}
      <div className="flex justify-between text-[10px] text-gray-400 mb-2 font-mono tracking-wide">
        <span>{currentTimeStr}</span>
        <span>{durationStr}</span>
      </div>
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mb-4 cursor-pointer">
        <div 
          className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full transition-all duration-100 relative"
          style={{ width: `${progress}%` }}
        >
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full shadow-sm"></div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between px-2">
        
        {/* Seek Back */}
        <button 
          onClick={() => seek(-10)}
          className="p-2 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/5 active:scale-95"
          aria-label="Rewind 10 seconds"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        {/* Play/Pause Main Button */}
        <button 
          onClick={togglePlay}
          className="w-14 h-14 flex items-center justify-center bg-white text-black rounded-full shadow-lg shadow-white/10 transition-all transform hover:scale-105 active:scale-95"
        >
          {isPlaying ? <Pause className="fill-current w-6 h-6" /> : <Play className="fill-current w-6 h-6 ml-1" />}
        </button>

        {/* Seek Forward */}
        <button 
          onClick={() => seek(10)}
          className="p-2 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/5 active:scale-95"
          aria-label="Forward 10 seconds"
        >
          <RotateCw className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};