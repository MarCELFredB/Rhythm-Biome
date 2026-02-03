import * as FileSystem from 'expo-file-system/legacy';

export const analyzeFoodImage = async (imageUri: string, apiKey: string): Promise<string> => {
    if (!apiKey) {
        return "AI Analysis Disabled: No API Key provided.";
    }

    try {
        const base64 = await FileSystem.readAsStringAsync(imageUri, {
            encoding: FileSystem.EncodingType.Base64,
        });

        // Try Gemini first, fall back to Hugging Face
        try {
            const result = await analyzeWithGemini(base64, apiKey);
            return result;
        } catch (geminiError) {
            return await analyzeWithHuggingFace(base64, apiKey);
        }
    } catch (error) {
        return "Failed to connect to analysis service.";
    }
};

const analyzeWithGemini = async (base64: string, apiKey: string): Promise<string> => {
    const body = {
        contents: [{
            parts: [
                { text: "Identify the foods in this image. Be concise, qualitative only, no calories/macros. Example: 'Scrambled eggs, toast, black coffee'." },
                { inline_data: { mime_type: "image/jpeg", data: base64 } }
            ]
        }]
    };

    // Use stable 1.5-flash model
    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }
    );

    const data = await response.json();

    if (data.error) {
        console.error("Gemini API Error:", JSON.stringify(data.error, null, 2));
        throw new Error(data.error.message);
    }

    return data.candidates?.[0]?.content?.parts?.[0]?.text || "Could not identify food.";
};

const analyzeWithHuggingFace = async (base64: string, _apiKey: string): Promise<string> => {
    // Convert base64 to binary for the API
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }

    const response = await fetch(
        'https://router.huggingface.co/hf-inference/models/nateraw/food',
        {
            method: 'POST',
            headers: { 'Content-Type': 'image/jpeg' },
            body: bytes,
        }
    );

    const text = await response.text();

    try {
        const data = JSON.parse(text);

        if (data.error) {
            return `Analysis unavailable: ${data.error}`;
        }

        if (Array.isArray(data) && data.length > 0) {
            const topResults = data
                .slice(0, 3)
                .map((r: { label: string; score: number }) =>
                    r.label.replace(/_/g, ' ')
                );
            return topResults.join(', ');
        }
    } catch {
        return "AI analysis unavailable in your region. Please describe food manually.";
    }

    return "Could not identify food. Please describe manually.";
};
