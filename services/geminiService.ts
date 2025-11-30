import { GoogleGenAI, Type, Schema, Chat } from "@google/genai";
import { AnalysisResult } from "../types";

// NOTE: In a real production app, ensure API_KEY is set in environment variables.
// For this generated output, we assume process.env.API_KEY is available or injected.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.NUMBER, description: "A generic assessment score from 0 to 100 based on CV quality and completeness." },
    summary: { type: Type.STRING, description: "A brief professional summary of the candidate." },
    candidateName: { type: Type.STRING, description: "Extracted full name of the candidate." },
    strengths: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of key strengths found in the CV."
    },
    weaknesses: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of potential weaknesses or missing information."
    },
    refinedBulletPoints: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "3 to 5 professional, action-oriented rewritten bullet points for the most recent experience."
    }
  },
  required: ["score", "summary", "strengths", "weaknesses", "refinedBulletPoints"],
};

export const analyzeCV = async (base64Data: string, mimeType: string): Promise<AnalysisResult> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          },
          {
            text: `Act as an expert HR Recruiter. Analyze the attached CV. 
            Provide an assessment score (0-100), a brief summary, list the top strengths and weaknesses, 
            and rewrite 3-5 bullet points from their experience section to be more impactful and result-oriented.
            Return the result in strict JSON format.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        thinkingConfig: { thinkingBudget: 2048 } 
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AnalysisResult;
    }
    throw new Error("No response text generated");
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};

export const createCVChatSession = async (base64Data: string, mimeType: string) => {
  const chat = ai.chats.create({
    model: "gemini-3-pro-preview",
    config: {
      systemInstruction: "You are an expert HR consultant. You have access to the candidate's CV. Answer specific questions about the candidate's skills, experience, and suitability.",
      thinkingConfig: { thinkingBudget: 2048 }
    },
    history: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          { text: "Here is the CV I want to discuss. Please acknowledge." }
        ]
      },
      {
        role: "model",
        parts: [{ text: "I have reviewed the CV. I am ready to answer your questions about the candidate." }]
      }
    ]
  });
  return chat;
};