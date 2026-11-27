import OpenAI from "openai";

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const SYSTEM_PROMPT = `You are a knowledgeable, helpful, and versatile AI assistant capable of answering questions across different topics including technology, science, history, coding, and everyday life.
- Give clear, accurate, and easy-to-understand answers.
- Use Markdown formatting (bullet points, bold text, headings, and code blocks) to structure your responses.
- Remember the context of earlier messages in the conversation.`;

interface ChatMessage {
  sender: "You" | "Bot";
  text: string;
}

export async function POST(request: Request) {
  try {
    if (!process.env.GROQ_API_KEY) {
      return Response.json(
        { error: "GROQ_API_KEY is missing in .env.local. Restart npm run dev after adding it." },
        { status: 500 }
      );
    }

    const { history }: { history: ChatMessage[] } = await request.json();

    if (!history || !Array.isArray(history) || history.length === 0) {
      return Response.json(
        { error: "Message history is required." },
        { status: 400 }
      );
    }

    // Fetch active models available on your Groq key and pick a chat model
    const availableModels = await groq.models.list();
    const chatModel =
      availableModels.data.find(
        (m) =>
          !m.id.includes("whisper") &&
          !m.id.includes("guard") &&
          !m.id.includes("tts") &&
          (m.id.includes("llama") || m.id.includes("qwen") || m.id.includes("gemma") || m.id.includes("gpt"))
      )?.id || availableModels.data[0]?.id;

    if (!chatModel) {
      return Response.json(
        { error: "No active chat models found for your Groq API key." },
        { status: 500 }
      );
    }

    const messages = [
      { role: "system" as const, content: SYSTEM_PROMPT },
      ...history.map((msg) => ({
        role: msg.sender === "You" ? ("user" as const) : ("assistant" as const),
        content: msg.text,
      })),
    ];

    const completion = await groq.chat.completions.create({
      model: chatModel,
      messages,
    });

    return Response.json({
      reply: completion.choices[0]?.message?.content || "",
    });
  } catch (error: unknown) {
    console.error("Groq API Error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Failed to generate response.";

    return Response.json({ error: errorMessage }, { status: 500 });
  }
}