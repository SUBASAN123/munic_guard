import { GoogleGenAI, Type } from "@google/genai";
import { Category, ReportMode } from "../types";

export interface AnalysisResult {
  analysis: string;
  urgency: 'Low' | 'Medium' | 'High' | 'CRITICAL';
  isFalseAccusation: boolean;
  rejectionReason?: string;
  environmentalImpact: {
    wastedResources: string;
    safetyRiskScore: number;
  };
}

export const analyzeReport = async (
  mode: ReportMode,
  category: Category,
  images: string[],
  description: string
): Promise<AnalysisResult> => {
  // Create a new GoogleGenAI instance right before making an API call to ensure it uses the most up-to-date API key.
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  try {
    const parts = images
      .filter(img => img.includes(','))
      .map(img => ({
        inlineData: {
          mimeType: 'image/jpeg',
          data: img.split(',')[1]
        }
      }));

    const is360Scan = mode === ReportMode.SECURITY && images.length >= 4;

    const prompt = `
      You are an expert AI visual inspector and civic reporting analyst for municipal infrastructure and public safety.
      
      Report Mode: ${mode}
      Selected Category: "${category}"
      User Description: "${description || 'None provided'}"
      ${is360Scan ? 'Note: These images are from a 360-degree surround-view sweep.' : ''}

      STRICT VISUAL AUDIT & VERIFICATION RULES:
      1. Carefully inspect all objects, subject matter, and context shown in the provided photo(s).
      2. MUNICIPAL VS PERSONAL ITEM VERIFICATION:
         - Distinguish between personal/household items and actual municipal/public infrastructure.
         - EXAMPLE 1: If selected category is "Water Tank" (or water supply), but the photo shows a personal drinking water bottle, plastic water bottle, tumbler, flask, drinking cup, or small container, this is NOT a municipal water tank issue. You MUST mark \`isFalseAccusation: true\` and set \`rejectionReason: "The uploaded image shows a personal drinking water bottle/container, not a municipal water tank or public water supply infrastructure."\`
         - EXAMPLE 2: If the photo shows a standard intact object, a selfie, a toy, personal footwear/clothing, or an everyday household item with no civic/public safety hazard, mark \`isFalseAccusation: true\` with a clear \`rejectionReason\`.
         - EXAMPLE 3: If the photo shows genuine public/civic infrastructure (e.g. overhead public water tank, leaking civic water main, broken streetlight, damaged road, sewage overflow, or actual public safety hazard matching "${category}"), mark \`isFalseAccusation: false\`.

      3. OUTPUT REQUIREMENTS:
         - IF \`isFalseAccusation: true\` (False / Mismatched Report):
           - Set \`rejectionReason\` to a clear, courteous explanation explaining exactly what object was detected and why it doesn't match municipal category "${category}" (e.g. "Detected a handheld water bottle. This category is for municipal overhead water tanks and public supply pipes.").
           - Set \`analysis\` to "Report rejected by AI visual verification: Object in photo does not match municipal infrastructure criteria."
           - Set \`urgency\` to "Low".
           - Set \`safetyRiskScore\` to 0.
         - IF \`isFalseAccusation: false\` (Genuine Report):
           - Set \`analysis\` to a 2-sentence professional summary for the emergency/dispatch unit explaining the specific damage or hazard visible.
           - Set \`urgency\` ('Low', 'Medium', 'High', or 'CRITICAL').
           - Set \`environmentalImpact\` with wasted resources (e.g. "Water loss 100L/hr") and safetyRiskScore (1-100).

      Return JSON strictly matching the response schema.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: { parts: [...parts, { text: prompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            urgency: { type: Type.STRING, enum: ['Low', 'Medium', 'High', 'CRITICAL'] },
            isFalseAccusation: { type: Type.BOOLEAN },
            rejectionReason: { type: Type.STRING },
            environmentalImpact: {
              type: Type.OBJECT,
              properties: {
                wastedResources: { type: Type.STRING },
                safetyRiskScore: { type: Type.NUMBER }
              },
              required: ["wastedResources", "safetyRiskScore"]
            }
          },
          required: ["analysis", "urgency", "isFalseAccusation", "environmentalImpact"]
        }
      }
    });

    return JSON.parse(response.text || '{}') as AnalysisResult;
  } catch (error) {
    console.error("Analysis error:", error);
    return { 
      analysis: "Documentation under review by specialist unit.", 
      urgency: "Medium",
      isFalseAccusation: false,
      environmentalImpact: { wastedResources: "Assessing on-site", safetyRiskScore: 50 }
    };
  }
};