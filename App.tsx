import React, { useState, useRef } from 'react';
import { Camera, Upload, Search, Sparkles } from 'lucide-react';
import { identifyLandmark, getLandmarkDetails, generateNarration } from './services/geminiService';
import { AppState, TourData } from './types';
import { Loader } from './components/Loader';
import { InfoCard } from './components/InfoCard';
import { AudioPlayer } from './components/AudioPlayer';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [tourData, setTourData] = useState<TourData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [isCardExpanded, setIsCardExpanded] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize AudioContext lazily on user interaction to comply with autoplay policies
  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Init audio context immediately upon interaction
    const ctx = getAudioContext();

    setState(AppState.ANALYZING_IMAGE);
    setErrorMsg("");
    setTourData(null);

    try {
      // Convert to Base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const base64Content = base64String.split(',')[1];
        const mimeType = file.type;

        // 1. Identify Landmark (Gemini 3 Pro)
        const landmarkName = await identifyLandmark(base64Content, mimeType);
        
        if (landmarkName.toLowerCase() === 'unknown') {
          setErrorMsg("Could not identify a landmark in this image. Please try a clearer photo.");
          setState(AppState.IDLE);
          return;
        }

        setState(AppState.FETCHING_INFO);

        // 2. Get Details & Grounding (Gemini 2.5 Flash + Search)
        const { text, groundingUrls } = await getLandmarkDetails(landmarkName);

        setState(AppState.GENERATING_AUDIO);

        // 3. Generate Narration (Gemini 2.5 Flash TTS)
        const audioBuffer = await generateNarration(text, ctx);

        setTourData({
          landmarkName,
          description: text,
          groundingUrls,
          audioBuffer,
          imageSrc: base64String
        });
        
        setState(AppState.PLAYING);
        setIsCardExpanded(false); // Start collapsed so they see the image
      };
    } catch (err) {
      console.error(err);
      setErrorMsg("Something went wrong. Please check your connection and try again.");
      setState(AppState.ERROR);
    }
  };

  const reset = () => {
    setState(AppState.IDLE);
    setTourData(null);
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gray-900 text-white">
      {/* --- Background Layer --- */}
      <div className="absolute inset-0 z-0">
        {tourData?.imageSrc ? (
          <div className="w-full h-full relative">
            <img 
              src={tourData.imageSrc} 
              alt="Landmark" 
              className="w-full h-full object-cover filter brightness-75" 
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/80 pointer-events-none"></div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden">
            {/* Animated Background */}
             <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=2021&auto=format&fit=crop')] bg-cover bg-center opacity-30"></div>
             <div className="absolute inset-0 bg-gradient-to-br from-cyan-900/80 to-purple-900/80 backdrop-blur-sm"></div>
             
             <div className="relative z-10 text-center px-6 max-w-lg">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-cyan-400 to-blue-600 mb-6 shadow-lg shadow-cyan-500/20 animate-bounce-slow">
                  <Camera className="w-10 h-10 text-white" />
                </div>
                <h1 className="text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-cyan-200">
                  LandmarkLens
                </h1>
                <p className="text-lg text-gray-300 mb-8">
                  Point your camera at any famous landmark. <br/>
                  We'll identify it, research its history, and give you an audio tour instantly.
                </p>
                
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 bg-cyan-600 font-pj rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-600 hover:bg-cyan-500 hover:scale-105 shadow-xl shadow-cyan-500/30"
                >
                  <Camera className="w-5 h-5 mr-2 group-hover:animate-pulse" />
                  Start Tour
                </button>
             </div>
          </div>
        )}
      </div>

      {/* --- Hidden Input --- */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        capture="environment" // Prefer rear camera on mobile
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* --- Overlay Layers --- */}
      
      {/* 1. Loading State */}
      {(state === AppState.ANALYZING_IMAGE || state === AppState.FETCHING_INFO || state === AppState.GENERATING_AUDIO) && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          {state === AppState.ANALYZING_IMAGE && <Loader message="Analyzing visual data..." />}
          {state === AppState.FETCHING_INFO && <Loader message="Searching historical archives..." />}
          {state === AppState.GENERATING_AUDIO && <Loader message="Preparing your audio guide..." />}
        </div>
      )}

      {/* 2. Error State */}
      {state === AppState.ERROR && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6">
          <div className="bg-white/10 border border-red-500/50 p-6 rounded-2xl text-center max-w-md">
            <h3 className="text-xl font-bold text-red-400 mb-2">Scan Failed</h3>
            <p className="text-gray-300 mb-6">{errorMsg}</p>
            <button 
              onClick={reset}
              className="px-6 py-2 bg-red-500/20 hover:bg-red-500/40 text-red-200 rounded-full transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* 3. Playing State (Results) */}
      {state === AppState.PLAYING && tourData && (
        <>
          {/* Header Controls */}
          <div className="absolute top-0 left-0 w-full p-4 z-40 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent h-32">
            <button 
              onClick={reset}
              className="p-2 rounded-full bg-black/20 backdrop-blur-md border border-white/10 text-white hover:bg-white/20 transition"
            >
              <Search className="w-5 h-5" />
              <span className="sr-only">New Scan</span>
            </button>
            <div className="bg-cyan-500/20 backdrop-blur-md border border-cyan-500/30 px-3 py-1 rounded-full">
               <div className="flex items-center space-x-1">
                 <Sparkles className="w-3 h-3 text-cyan-400" />
                 <span className="text-xs font-bold text-cyan-100 tracking-wide">AI POWERED</span>
               </div>
            </div>
          </div>

          {/* Bottom Sheet Info Card */}
          <div className={`absolute bottom-0 left-0 w-full z-40 transition-transform duration-500 ${isCardExpanded ? 'translate-y-0' : 'translate-y-0'}`}>
             <InfoCard 
               title={tourData.landmarkName}
               description={tourData.description}
               sources={tourData.groundingUrls}
               isExpanded={isCardExpanded}
               toggleExpand={() => setIsCardExpanded(!isCardExpanded)}
             />
          </div>

          {/* Audio Player (Floating above bottom sheet when collapsed, or hidden/adjusted when expanded? 
              Design choice: Stick it to bottom, but above the sheet content area so it's always accessible 
              unless card covers it. Let's put it Fixed at a Z-index higher than card content but contained visually.)
          */}
          {!isCardExpanded && (
             <AudioPlayer 
               audioBuffer={tourData.audioBuffer} 
               audioContext={audioCtxRef.current} 
               autoPlay={true}
             />
          )}
        </>
      )}
    </div>
  );
};

export default App;