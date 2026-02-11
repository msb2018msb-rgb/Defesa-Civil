
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Formaliza notas técnicas usando IA para converter linguagem informal/transcrição em terminologia técnica adequada
export async function formalizeTechnicalNotes(rawText: string): Promise<string> {
  if (!rawText || rawText.length < 5) return rawText;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Transforme o seguinte texto bruto (provavelmente de uma transcrição de voz) em um parágrafo técnico formal adequado para um relatório da Defesa Civil brasileira. Mantenha os fatos mas use terminologia técnica adequada. Texto: "${rawText}"`,
      config: {
        temperature: 0.5,
        maxOutputTokens: 500,
        // Recomendação: definir thinkingBudget ao usar maxOutputTokens em modelos Gemini 3 para garantir tokens para a resposta final
        thinkingConfig: { thinkingBudget: 100 }
      }
    });

    // Acessar .text como propriedade, não como método
    return response.text?.trim() || rawText;
  } catch (error) {
    console.error("Erro ao formalizar texto:", error);
    return rawText;
  }
}
