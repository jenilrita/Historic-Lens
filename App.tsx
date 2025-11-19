import React, { useState, useRef } from 'react';
import { Camera, Upload, Search, Sparkles, MapPin } from 'lucide-react';
import { identifyLandmark, getLandmarkDetails, generateNarration } from './services/geminiService';
import { AppState, TourData } from './types';
import { Loader } from './components/Loader';
import { InfoCard } from './components/InfoCard';
import { AudioPlayer } from './components/AudioPlayer';

const PRELOADED_LANDMARKS = [
  {
    name: "The Colosseum",
    image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?q=80&w=1000&auto=format&fit=crop",
    location: "Rome, Italy"
  },
  {
    name: "Statue of Liberty",
    image: "https://images.unsplash.com/photo-1605130284535-11dd9eedc58a?q=80&w=1000&auto=format&fit=crop",
    location: "New York, USA"
  },
  {
    name: "Taj Mahal",
    image: "https://images.unsplash.com/photo-1564507592333-c60657eea523?q=80&w=1000&auto=format&fit=crop",
    location: "Agra, India"
  },
  {
    name: "Machu Picchu",
    image: "https://images.unsplash.com/photo-1587595431973-160d0d94add1?q=80&w=1000&auto=format&fit=crop",
    location: "Cusco Region, Peru"
  }
];

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [tourData, setTourData] = useState<TourData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [isCardExpanded, setIsCardExpanded] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize AudioContext lazily on user interaction
  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const processTour = async (name: string | null, imageSrc: string, mimeType?: string) => {
    const ctx = getAudioContext();
    setErrorMsg("");
    setTourData(null);

    try {
      let landmarkName = name;

      // Step 1: Identify if not provided
      if (!landmarkName && mimeType) {
        setState(AppState.ANALYZING_IMAGE);
        // Extract base64 content from data URL
        const base64Content = imageSrc.split(',')[1];
        landmarkName = await identifyLandmark(base64Content, mimeType);
        
        if (landmarkName.toLowerCase() === 'unknown') {
          throw new Error("Could not identify a landmark in this image. Please try a clearer photo.");
        }
      }

      if (!landmarkName) throw new Error("No landmark name identified.");

      // Step 2: Fetch Info
      setState(AppState.FETCHING_INFO);
      const { text, groundingUrls } = await getLandmarkDetails(landmarkName);

      // Step 3: Generate Audio
      setState(AppState.GENERATING_AUDIO);
      const audioBuffer = await generateNarration(text, ctx);

      setTourData({
        landmarkName,
        description: text,
        groundingUrls,
        audioBuffer,
        imageSrc: imageSrc
      });
      
      setState(AppState.PLAYING);
      setIsCardExpanded(false);

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Something went wrong. Please check your connection and try again.");
      setState(AppState.ERROR);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      const base64String = reader.result as string;
      processTour(null, base64String, file.type);
    };
  };

  const handlePreloadedSelect = (landmark: typeof PRELOADED_LANDMARKS[0]) => {
    // For preloaded images, we skip identification and go straight to fetching info
    // We pass the URL directly as the imageSrc
    processTour(landmark.name, landmark.image);
  };

  const reset = () => {
    setState(AppState.IDLE);
    setTourData(null);
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gray-900 text-white font-sans">
      {/* --- Background Layer --- */}
      <div className="absolute inset-0 z-0">
        {tourData?.imageSrc ? (
          <div className="w-full h-full relative animate-in fade-in duration-1000">
            <img 
              src={tourData.imageSrc} 
              alt="Landmark" 
              className="w-full h-full object-cover filter brightness-[0.65]" 
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/90 pointer-events-none"></div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col relative overflow-hidden">
             {/* Hero Background */}
             <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=2021&auto=format&fit=crop')] bg-cover bg-center opacity-20"></div>
             <div className="absolute inset-0 bg-gradient-to-b from-slate-900/80 to-slate-950"></div>
             
             {/* Content Scroll Area */}
             <div className="relative z-10 w-full h-full overflow-y-auto custom-scrollbar">
               <div className="flex flex-col items-center pt-20 px-6 pb-10 max-w-4xl mx-auto w-full">
                  
                  {/* Header Section */}
                  <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-cyan-400 to-blue-600 mb-6 shadow-lg shadow-cyan-500/20">
                      <Camera className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-200 to-blue-200 tracking-tight">
                      LandmarkLens
                    </h1>
                    <p className="text-lg text-gray-400 max-w-lg mx-auto leading-relaxed">
                      Your personal AI tour guide. Snap a photo or choose a destination to hear its story instantly.
                    </p>
                  </div>

                  {/* Main Action */}
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="group relative w-full max-w-md inline-flex items-center justify-center px-8 py-5 font-bold text-white transition-all duration-300 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-2xl focus:outline-none hover:shadow-lg hover:shadow-cyan-500/30 hover:-translate-y-1 mb-16"
                  >
                    <div className="absolute inset-0 rounded-2xl ring-2 ring-white/20 group-hover:ring-white/40 transition-all"></div>
                    <Camera className="w-6 h-6 mr-3 group-hover:scale-110 transition-transform" />
                    <span className="text-lg">Identify from Camera</span>
                  </button>

                  {/* Preloaded Grid */}
                  <div className="w-full">
                    <div className="flex items-center space-x-4 mb-6">
                      <div className="h-px bg-white/10 flex-1"></div>
                      <span className="text-sm font-medium text-gray-500 uppercase tracking-widest">Or visit famous places</span>
                      <div className="h-px bg-white/10 flex-1"></div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                      {PRELOADED_LANDMARKS.map((landmark) => (
                        <button
                          key={landmark.name}
                          onClick={() => handlePreloadedSelect(landmark)}
                          className="group relative h-48 rounded-2xl overflow-hidden border border-white/5 hover:border-cyan-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-cyan-900/20"
                        >
                          <img 
                            src={landmark.image} 
                            alt={landmark.name}
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>
                          <div className="absolute bottom-0 left-0 p-5 text-left">
                            <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">{landmark.name}</h3>
                            <div className="flex items-center text-gray-300 text-sm mt-1">
                              <MapPin className="w-3 h-3 mr-1" />
                              {landmark.location}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Footer Spacer */}
                  <div className="h-10"></div>
               </div>
             </div>
          </div>
        )}
      </div>

      {/* --- Hidden Input --- */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        capture="environment"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* --- Overlay Layers --- */}
      
      {/* 1. Loading State */}
      {(state === AppState.ANALYZING_IMAGE || state === AppState.FETCHING_INFO || state === AppState.GENERATING_AUDIO) && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
          {state === AppState.ANALYZING_IMAGE && <Loader message="Analyzing visual data..." />}
          {state === AppState.FETCHING_INFO && <Loader message="Consulting historical archives..." />}
          {state === AppState.GENERATING_AUDIO && <Loader message="Preparing your audio guide..." />}
        </div>
      )}

      {/* 2. Error State */}
      {state === AppState.ERROR && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6 animate-in zoom-in duration-300">
          <div className="bg-gray-900 border border-red-500/30 p-8 rounded-3xl text-center max-w-md shadow-2xl">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Tour Guide Unavailable</h3>
            <p className="text-gray-400 mb-8 leading-relaxed">{errorMsg}</p>
            <button 
              onClick={reset}
              className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors w-full"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* 3. Playing State (Results) */}
      {state === AppState.PLAYING && tourData && (
        <>
          {/* Top Navigation Bar */}
          <div className="absolute top-0 left-0 w-full p-6 z-40 flex justify-between items-start bg-gradient-to-b from-black/90 via-black/50 to-transparent h-40 pointer-events-none">
            <button 
              onClick={reset}
              className="pointer-events-auto flex items-center space-x-2 px-4 py-2 rounded-full bg-black/40 backdrop-blur-xl border border-white/10 text-white hover:bg-white/10 transition-all group"
            >
              <Search className="w-4 h-4 text-gray-300 group-hover:text-white" />
              <span className="text-sm font-medium">New Tour</span>
            </button>
            
            <div className="bg-cyan-500/20 backdrop-blur-md border border-cyan-500/30 px-3 py-1 rounded-full shadow-[0_0_15px_rgba(6,182,212,0.3)]">
               <div className="flex items-center space-x-1.5">
                 <Sparkles className="w-3 h-3 text-cyan-300 animate-pulse" />
                 <span className="text-[10px] font-bold text-cyan-100 tracking-wider uppercase">Live AI Analysis</span>
               </div>
            </div>
          </div>

          {/* Bottom Sheet Info Card */}
          <div className="absolute bottom-0 left-0 w-full z-30">
             <InfoCard 
               title={tourData.landmarkName}
               description={tourData.description}
               sources={tourData.groundingUrls}
               isExpanded={isCardExpanded}
               toggleExpand={() => setIsCardExpanded(!isCardExpanded)}
             />
          </div>

          {/* Audio Player - Always Visible on top of the card */}
          <div className="absolute bottom-6 left-0 w-full flex justify-center z-50 pointer-events-none">
             <div className="pointer-events-auto w-full max-w-md px-4">
                <AudioPlayer 
                  audioBuffer={tourData.audioBuffer} 
                  audioContext={audioCtxRef.current} 
                  autoPlay={true}
                />
             </div>
          </div>
        </>
      )}
    </div>
  );
};

export default App;