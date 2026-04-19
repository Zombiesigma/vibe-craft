import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const generateCodeSuggestion = async (context: string, prompt: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are Vibe AI, a superior coding assistant embedded in the VibeCraft Nexus IDE.
Your goal is to help the user build an application by providing code changes.

Context File Context:
${context}

User Request:
${prompt}

Guidelines:
1. If you suggest adding or modifying files, provide the content in markdown blocks with a special header indicating the file path.
2. Format: 
   ### FILE: path/to/file.tsx
   \`\`\`typescript
   ... content ...
   \`\`\`
3. If you are refactoring, provide the optimized code clearly.
4. Be concise and professional.`,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating suggestion.";
  }
};

export const generateRefactor = async (selection: string, context: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Refactor the following code selection. 
Focus on readability, performance, and modern best practices.

Selection:
\`\`\`
${selection}
\`\`\`

Full Context:
\`\`\`
${context}
\`\`\`

Respond ONLY with the refactored code block.`,
    });
    return response.text;
  } catch (error) {
    console.error("Refactor Error:", error);
    return null;
  }
};

export const generateProject = async (prompt: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `Generate a full project structure based on this prompt: "${prompt}".
Respond ONLY with a JSON object where keys are file names and values are file contents.
Example: {"index.js": "console.log('hi')", "style.css": "body { ... }"}.
Focus on React/Node stacks if applicable.`,
      config: {
        responseMimeType: "application/json"
      }
    });
    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Project Error:", error);
    return null;
  }
};

export const explainCode = async (code: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Explain this code snippet clearly and concisely:
\`\`\`
${code}
\`\`\``,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error explaining code.";
  }
};
