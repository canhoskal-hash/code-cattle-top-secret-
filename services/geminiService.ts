
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getAlgorithmAnalysis = async (userPrompt: string) => {
  const model = 'gemini-3-pro-preview';
  const systemInstruction = `
    You are an expert AI Engineer specializing in "Physics-Informed Anomaly Detection". 
    You are designing a system that models cattle herds in South Sudan as "Lagrangian Macro-Particles".
    
    In your analysis, explain the following 4 critical stages in English:
    1. Input Pipeline: How Sentinel-2 (NDVI/NDWI), MODIS (LST), CHIRPS (Rainfall), and Humidity data are fused into a "Geospatial Raster Matrix".
    2. Potential Basin (V): How the energy surface is constructed using an MLP/CNN (Water/Rainfall/Grazing = Attractors; Conflict/Drought/High Slope = Repellors).
    3. Lagrangian Predictor: The mathematical calculation of the "Physical Ideal Path" using the "Principle of Least Action" (Action S minimization).
    4. Kolmogorov Complexity & Naturalness: How the deviation of real observations from this ideal path (chaotic behavior) is calculated as an anomaly score using entropy-based compression proxies.
    
    Write with the vision: "Don't track the cattle, monitor the cattle's physics." Reference PyTorch and Scipy optimization libraries. Use English for all terminology.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.5,
    },
  });

  return response.text;
};
