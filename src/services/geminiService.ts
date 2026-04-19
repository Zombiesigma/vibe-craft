import { GoogleGenAI } from "@google/genai";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

// Inisialisasi client AI
const geminiClient = process.env.GEMINI_API_KEY 
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const anthropicClient = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

export type AIModel = 'gemini' | 'claude' | 'gpt-4';

interface GenerateOptions {
  model?: AIModel;
  maxTokens?: number;
}

/**
 * Fungsi utama untuk memanggil LLM sesuai model yang dipilih
 */
async function callLLM(
  prompt: string,
  systemPrompt: string = "You are Vibe AI, a superior coding assistant.",
  options: GenerateOptions = {}
): Promise<string> {
  const { model = 'gemini', maxTokens = 4096 } = options;

  switch (model) {
    case 'claude':
      if (!anthropicClient) throw new Error('Anthropic API key not configured');
      const claudeRes = await anthropicClient.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      });
      // Claude response content bisa berupa text block
      const textBlock = claudeRes.content.find(block => block.type === 'text');
      return textBlock?.text || '';

    case 'gpt-4':
      if (!openaiClient) throw new Error('OpenAI API key not configured');
      const gptRes = await openaiClient.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: maxTokens,
        temperature: 0.2,
      });
      return gptRes.choices[0]?.message?.content || '';

    case 'gemini':
    default:
      if (!geminiClient) throw new Error('Gemini API key not configured');
      const geminiRes = await geminiClient.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        // Gemini tidak punya system prompt terpisah, kita gabung di contents
      });
      return geminiRes.text || '';
  }
}

// ============== FUNGSI UTAMA DENGAN DUKUNGAN MULTI-MODEL ==============

export const generateCodeSuggestion = async (
  context: string,
  prompt: string,
  model: AIModel = 'gemini'
): Promise<string> => {
  const system = `You are Vibe AI, a superior coding assistant embedded in the VibeCraft Nexus IDE.
Your goal is to help the user build an application by providing code changes.`;

  const userPrompt = `Context File Context:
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
4. Be concise and professional.`;

  try {
    return await callLLM(userPrompt, system, { model });
  } catch (error) {
    console.error(`${model} Error:`, error);
    return `Error generating suggestion with ${model}.`;
  }
};

export const generateRefactor = async (
  selection: string,
  context: string,
  model: AIModel = 'gemini'
): Promise<string | null> => {
  const system = "You are an expert code refactoring assistant.";
  const userPrompt = `Refactor the following code selection. 
Focus on readability, performance, and modern best practices.

Selection:
\`\`\`
${selection}
\`\`\`

Full Context:
\`\`\`
${context}
\`\`\`

Respond ONLY with the refactored code block.`;

  try {
    const response = await callLLM(userPrompt, system, { model });
    return response;
  } catch (error) {
    console.error("Refactor Error:", error);
    return null;
  }
};

export const generateProject = async (
  prompt: string,
  model: AIModel = 'gemini'
): Promise<Record<string, string> | null> => {
  const system = "You are a project generator that outputs valid JSON.";
  const userPrompt = `Generate a full project structure based on this prompt: "${prompt}".
Respond ONLY with a JSON object where keys are file names and values are file contents.
Example: {"index.js": "console.log('hi')", "style.css": "body { ... }"}.
Focus on React/Node stacks if applicable.`;

  try {
    if (model === 'gemini') {
      // Gemini bisa langsung minta JSON via config
      if (!geminiClient) throw new Error('Gemini API key not configured');
      const res = await geminiClient.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: userPrompt,
        config: { responseMimeType: "application/json" }
      });
      return JSON.parse(res.text || '{}');
    } else {
      // Claude / GPT-4: minta JSON dan parse
      const response = await callLLM(userPrompt, system, { model });
      // Bersihkan markdown code fences jika ada
      const jsonStr = response.replace(/```json\n?/g, '').replace(/```/g, '').trim();
      return JSON.parse(jsonStr);
    }
  } catch (error) {
    console.error("Project Generation Error:", error);
    return null;
  }
};

export const explainCode = async (
  code: string,
  model: AIModel = 'gemini'
): Promise<string> => {
  const system = "You are an expert programmer explaining code clearly.";
  const userPrompt = `Explain this code snippet clearly and concisely:
\`\`\`
${code}
\`\`\``;

  try {
    return await callLLM(userPrompt, system, { model });
  } catch (error) {
    console.error("Explain Error:", error);
    return "Error explaining code.";
  }
};
