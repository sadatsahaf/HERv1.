import { GoogleGenAI } from "@google/genai";
import { MonitoredIndividual, AiInsight } from '../types';

export const analyzePatientStatus = async (patient: MonitoredIndividual): Promise<AiInsight> => {
  if (!import.meta.env.VITE_GEMINI_API_KEY) {
    return {
      summary: "API Key not configured. Using simulated AI response.",
      recommendations: ["Check device connectivity.", "Ensure medication was administered."],
      threatAnalysis: "Unable to calculate threat without AI connection."
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    
    const prompt = `
      You are an AI medical assistant for a caregiver monitoring application called HERCULES.
      Analyze the following patient data and provide a safety assessment.
      
      Patient Profile:
      - Name: ${patient.name}
      - Condition: ${patient.condition}
      - Notes: ${patient.notes}
      
      Current Vitals & Status:
      - Heart Rate: ${patient.vitals.heartRate} bpm
      - Stress Level: ${patient.vitals.stressLevel}/100
      - Battery: ${patient.vitals.batteryLevel}%
      - Location Status: ${patient.status === 'SAFE' ? 'Inside Safe Zone' : 'OUTSIDE Safe Zone'}
      
      Please provide a JSON response with the following structure:
      {
        "summary": "A concise 2-sentence summary of their current state.",
        "recommendations": ["Actionable advice 1", "Actionable advice 2", "Actionable advice 3"],
        "threatAnalysis": "A short paragraph explaining potential risks based on the data."
      }
      Do not include markdown code blocks. Just the raw JSON string.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const parsed = JSON.parse(text);
    return {
      summary: parsed.summary || "Analysis complete.",
      recommendations: parsed.recommendations || [],
      threatAnalysis: parsed.threatAnalysis || "No immediate threats detected."
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      summary: "AI Service currently unavailable.",
      recommendations: ["Monitor patient manually."],
      threatAnalysis: "Data analysis failed."
    };
  }
};