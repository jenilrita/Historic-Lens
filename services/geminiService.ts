import { GoogleGenAI, Modality } from "@google/genai";
import { decode, decodeAudioData } from "./audioUtils";
import { GroundingChunk } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Step 1: Identify the landmark from the image.
 * Model: gemini-3-pro-preview (as requested for image analysis)
 */
export const identifyLandmark = async (base64Image: string, mimeType: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image
            }
          },
          {
            text: "Identify the famous landmark in this picture. Return ONLY the name of the landmark. If it is not a recognized landmark, return 'Unknown'."
          }
        ]
      }
    });
    
    const text = response.text?.trim();
    return text || "Unknown";
  } catch (error) {
    console.error("Error identifying landmark:", error);
    throw new Error("Failed to identify landmark.");
  }
};

/**
 * Step 2: Get history and facts using Google Search grounding.
 * Model: gemini-2.5-flash (as requested for search)
 */
export const getLandmarkDetails = async (landmarkName: string): Promise<{ text: string; groundingUrls: { title: string; url: string }[] }> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Write a short, engaging, 60-second tour guide script about ${landmarkName}. Focus on its history, construction, and one fun secret fact. Keep it conversational.`,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const text = response.text || "No information found.";
    
    // Extract grounding chunks
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] | undefined;
    const groundingUrls = groundingChunks
      ?.filter(chunk => chunk.web?.uri)
      .map(chunk => ({
        title: chunk.web?.title || "Source",
        url: chunk.web!.uri
      })) || [];

    // Deduplicate URLs
    const uniqueUrls = Array.from(new Map(groundingUrls.map(item => [item.url, item])).values());

    return { text, groundingUrls: uniqueUrls };
  } catch (error) {
    console.error("Error getting details:", error);
    throw new Error("Failed to fetch landmark details.");
  }
};

/**
 * Step 3: Generate speech from the text.
 * Model: gemini-2.5-flash-preview-tts
 */
export const generateNarration = async (text: string, audioContext: AudioContext): Promise<AudioBuffer> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: {
        parts: [{ text }]
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Fenrir' } // Deep, tour-guide like voice
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) {
      throw new Error("No audio data returned");
    }

    // Decode using the raw PCM decoder for Gemini TTS
    const audioBytes = decode(base64Audio);
    const audioBuffer = await decodeAudioData(audioBytes, audioContext, 24000, 1);

    return audioBuffer;
  } catch (error) {
    console.error("Error generating speech:", error);
    throw new Error("Failed to generate narration.");
  }
};