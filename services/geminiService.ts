import { GoogleGenAI, Type } from "@google/genai";
import { AIParseResult, Priority } from "../types";

// Fix: Initialize using process.env.API_KEY directly as per SDK guidelines.
// "The API key must be obtained exclusively from the environment variable process.env.API_KEY."
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = "gemini-2.5-flash";

/**
 * Analyzes natural language input to create a structured task.
 */
export const parseTaskIntent = async (input: string): Promise<AIParseResult> => {
  // We provide the current date so the model can resolve relative dates like "tomorrow", "next Friday".
  const today = new Date().toISOString().split('T')[0];

  const prompt = `
    Current Date: ${today} (YYYY-MM-DD).
    
    Analyze the following user input for a To-Do list application.
    1. Extract the task title.
    2. Extract a brief description if details are provided.
    3. Infer the priority (LOW, MEDIUM, HIGH). Default to MEDIUM.
       - Keywords like "urgent", "important", "asap", "紧急", "重要" imply HIGH.
    4. Extract a due date in YYYY-MM-DD format based on the Current Date.
       - Handle relative terms like "tomorrow" (明天), "next friday" (下周五), "in 3 days" (3天后).
    5. If the input implies multiple steps, suggest 2-3 subtasks.

    User Input: "${input}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            priority: { type: Type.STRING, enum: [Priority.LOW, Priority.MEDIUM, Priority.HIGH] },
            dueDate: { type: Type.STRING, description: "YYYY-MM-DD format or null" },
            subTasks: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            }
          },
          required: ["title", "priority"],
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as AIParseResult;
  } catch (error) {
    console.error("Error parsing task intent:", error);
    // Fallback if AI fails
    return {
      title: input,
      priority: Priority.MEDIUM,
    };
  }
};

/**
 * Suggests subtasks for an existing task.
 */
export const suggestSubtasks = async (taskTitle: string): Promise<string[]> => {
  const prompt = `
    Break down the following task into 3-5 actionable subtasks.
    Return only the list of subtask titles.
    Task: "${taskTitle}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text) as string[];
  } catch (error) {
    console.error("Error suggesting subtasks:", error);
    return [];
  }
};