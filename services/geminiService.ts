import { GoogleGenAI, Type } from "@google/genai";
import { CefrLevel } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const reformulateFrenchText = async (
  text: string,
  targetLevel: CefrLevel
): Promise<{ reformulatedText: string; explanation: string }> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }

  const prompt = `
    You are an expert French language teacher and linguist.
    
    Task: Reformulate the provided French text to match the CEFR Proficiency Level: ${targetLevel}.
    
    Guidelines:
    1. Preserve the original meaning as much as possible.
    2. Adjust vocabulary, sentence structure, and grammar to strictly fit the criteria for ${targetLevel}.
    3. If the target level is lower (e.g., A1), simplify heavily.
    4. If the target level is higher (e.g., C2), use sophisticated idioms, nuanced vocabulary, and complex structures.
    5. Also provide a very brief explanation (in English) of the key changes made to adapt the level.

    Input Text: "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reformulatedText: {
              type: Type.STRING,
              description: "The rewritten French text adapted to the target level.",
            },
            explanation: {
              type: Type.STRING,
              description: "A brief explanation of the linguistic changes made.",
            },
          },
          required: ["reformulatedText", "explanation"],
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("No content generated.");
    }
    
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Error reformulating text:", error);
    throw error;
  }
};

export const explainFrenchWord = async (
  word: string,
  contextSentence: string,
  targetLevel: CefrLevel
): Promise<{ definition: string; example: string }> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }

  const prompt = `
    You are a French teacher helping a student at the ${targetLevel} CEFR level.
    
    Task: Define the word "${word}" based on its usage in the following context:
    "${contextSentence}"

    Requirements:
    1. The definition MUST be in French.
    2. The definition MUST be simple and appropriate for a ${targetLevel} learner.
    3. Provide a short example sentence using the word (also in French).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            definition: {
              type: Type.STRING,
              description: "A simple definition of the word in French.",
            },
            example: {
              type: Type.STRING,
              description: "A short example sentence in French.",
            },
          },
          required: ["definition", "example"],
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("No definition generated.");
    }

    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Error defining word:", error);
    throw error; // Re-throw to be handled by component
  }
};
