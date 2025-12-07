import { GoogleGenAI } from "@google/genai";
import { AnalysisResult, GroundingChunk, SentimentDataPoint } from "../types";

const apiKey = process.env.API_KEY;

if (!apiKey) {
  console.error("API_KEY is missing from environment variables.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export const analyzeSentiment = async (query: string): Promise<AnalysisResult> => {
  try {
    const model = 'gemini-2.5-flash';
    const today = new Date().toLocaleDateString();
    
    const prompt = `
      Current Date: ${today}
      Search for real user feedback regarding: "${query}".
      
      **CRITICAL INSTRUCTION**: Prioritize Reddit threads (r/...) and community forums over generic review sites. 
      
      Analyze the sentiment and output the result STRICTLY as a raw JSON object (wrapped in \`\`\`json).
      Do not output any text outside the JSON block.
      
      The JSON object must have this specific structure:
      {
        "verdict": "A concise summary markdown string of whether it is generally recommended or not.",
        "redditConsensus": "A markdown string detailing what the community specifically says (mention specific subreddits if found).",
        "pros": ["List of distinct positive points", "Point 2", ...],
        "cons": ["List of distinct negative points", "Point 2", ...],
        "suggestions": ["Question 1", "Question 2", "Question 3"],
        "sentimentScore": number (0-100),
        "sentimentTrend": [
          { "month": "MMM YY", "score": number, "reason": "short reason" } 
          // ... exactly 24 entries (Last 24 months), ending with the current month
        ],
        "relevanceScore": number (0-100), // How well did the search results match the specific query?
        "comparison": { // ONLY if the user query is a comparison (e.g. "A vs B"), otherwise null
           "item1Name": "Name of first item",
           "item2Name": "Name of second item",
           "winner": "Name of winner or 'Tie'",
           "summary": "Short explanation of the comparison verdict",
           "points": [
             { "feature": "Price", "item1": "$100", "item2": "$200", "winner": "item1" },
             { "feature": "Quality", "item1": "Good", "item2": "Better", "winner": "item2" }
           ]
        }
      }
      
      For the "sentimentTrend", estimate the score based on the timeline of reviews found (e.g. was there a scandal 6 months ago? did a firmware update fix things recently?).
      For "comparison", only populate it if the user is explicitly asking to compare two or more specific things.
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        // Enable Google Search Grounding
        tools: [{ googleSearch: {} }],
      },
    });

    const fullText = response.text || "";
    
    // Default Fallback
    const defaultResult: AnalysisResult = {
      verdict: "Could not generate analysis.",
      redditConsensus: "No consensus found.",
      pros: [],
      cons: [],
      suggestions: [],
      sentimentScore: 50,
      sentimentTrend: [],
      sources: [],
      relevanceScore: 50,
      comparison: null
    };

    let parsedData: Partial<AnalysisResult> = {};

    // Extract JSON Data Block
    const jsonRegex = /```json\s*(\{[\s\S]*?\})\s*```/;
    const jsonMatch = fullText.match(jsonRegex);

    if (jsonMatch && jsonMatch[1]) {
      try {
        parsedData = JSON.parse(jsonMatch[1]);
      } catch (e) {
        console.error("Failed to parse sentiment JSON:", e);
        // Fallback: try to just return the text if JSON fails
        defaultResult.verdict = fullText; 
      }
    } else {
      // If no JSON block found, put everything in verdict
       defaultResult.verdict = fullText;
    }

    // Extract grounding chunks to show sources
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] || [];

    return {
      ...defaultResult,
      ...parsedData,
      sources: groundingChunks,
    };

  } catch (error) {
    console.error("Error analyzing sentiment:", error);
    throw error;
  }
};