export enum AppState {
  IDLE = 'IDLE',
  ANALYZING_IMAGE = 'ANALYZING_IMAGE',
  FETCHING_INFO = 'FETCHING_INFO',
  GENERATING_AUDIO = 'GENERATING_AUDIO',
  PLAYING = 'PLAYING',
  ERROR = 'ERROR'
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface TourData {
  landmarkName: string;
  description: string;
  groundingUrls: { title: string; url: string }[];
  audioBuffer: AudioBuffer | null;
  imageSrc: string;
}

export interface AudioContextState {
  ctx: AudioContext;
  gainNode: GainNode;
}