import { task } from "@trigger.dev/sdk/v3";

export const llmTask = task({
  id: "llm-task",
  run: async (payload: {
    prompt: string;
    image?: string | null;
    model?: string;
  }) => {
    const { prompt, image, model } = payload;

    const selectedModel = model || process.env.GEMINI_MODEL || "gemini-2.0-flash";

    let body: any;

    if (image && typeof image === "string") {
      const base64Data = image.includes(",") ? image.split(",")[1] : image;
      if (base64Data && base64Data.length > 0) {
        body = {
          contents: [
            {
              parts: [
                {
                  inline_data: {
                    mime_type: "image/png",
                    data: base64Data,
                  },
                },
                {
                  text: prompt || "Describe this image in 3 lines.",
                },
              ],
            },
          ],
        };
      }
    }
    if (!body) {
      body = {
        contents: [
          {
            parts: [{ text: prompt || "Hello, respond briefly." }],
          },
        ],
      };
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GOOGLE_API_KEY!,
        },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const msg = data.error?.message || "Gemini error";
      if (msg.includes("quota") || msg.includes("API key") || msg.includes("Invalid")) {
        throw new Error(`Gemini API: ${msg}. Check GOOGLE_API_KEY and quota at aistudio.google.com`);
      }
      throw new Error(msg);
    }

    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p: any) => p.text)
        ?.filter(Boolean)
        ?.join("") || "No response";

    return text;
  },
});
