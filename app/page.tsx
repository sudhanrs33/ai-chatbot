"use client";

import { useState, useRef, useEffect, FormEvent, KeyboardEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Message {
  sender: "You" | "Bot";
  text: string;
  isError?: boolean;
}

export default function Home() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, loading]);

  async function sendMessage(e?: FormEvent) {
    if (e) e.preventDefault();
    const textToSend = message.trim();
    if (!textToSend || loading) return;

    const userMessage: Message = { sender: "You", text: textToSend };
    const updatedChat = [...chat, userMessage];

    setChat(updatedChat);
    setMessage("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setLoading(true);

    try {
      const response = await fetch("/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          history: updatedChat.filter((msg) => !msg.isError),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "API request failed");
      }

      setChat((prev) => [...prev, { sender: "Bot", text: data.reply }]);
    } catch (error: unknown) {
      const errMsg =
        error instanceof Error ? error.message : "Something went wrong.";
      setChat((prev) => [
        ...prev,
        {
          sender: "Bot",
          text: errMsg,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function handleCopy(text: string, index: number) {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  }

  return (
    <div className="flex flex-col h-screen bg-white text-black font-sans antialiased">
      {/* Header */}
      <header className="flex items-center justify-between px-6 sm:px-10 py-5 border-b border-neutral-200">
        <span className="text-lg font-semibold tracking-tight text-black">
          Chat
        </span>

        {chat.length > 0 && (
          <button
            onClick={() => setChat([])}
            className="px-3.5 py-1.5 text-sm font-medium text-neutral-600 border border-neutral-300 rounded-lg hover:text-black hover:border-black transition cursor-pointer"
          >
            Clear chat
          </button>
        )}
      </header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {chat.length === 0 ? (
            <div className="h-[55vh] flex items-center justify-center">
              <p className="text-base text-neutral-400">
                Type a message below to start.
              </p>
            </div>
          ) : (
            chat.map((item, index) => {
              const isUser = item.sender === "You";
              return (
                <div
                  key={index}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[80%] px-5 py-4 text-base leading-relaxed ${
                      isUser
                        ? "bg-black text-white rounded-2xl rounded-br-sm"
                        : item.isError
                        ? "bg-neutral-100 border-2 border-black text-black rounded-2xl rounded-bl-sm"
                        : "bg-neutral-100 text-black rounded-2xl rounded-bl-sm"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{item.text}</p>
                    ) : (
                      <div className="space-y-3 [&>ul]:list-disc [&>ul]:pl-6 [&>ol]:list-decimal [&>ol]:pl-6 [&>pre]:bg-black [&>pre]:text-white [&>pre]:p-4 [&>pre]:rounded-xl [&>pre]:overflow-x-auto [&>pre]:text-sm [&_code]:bg-neutral-200 [&_code]:text-black [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&>pre_code]:bg-transparent [&>pre_code]:text-white [&>pre_code]:p-0 [&>h1]:text-xl [&>h1]:font-semibold [&>h2]:text-lg [&>h2]:font-semibold [&>h3]:text-base [&>h3]:font-semibold [&>table]:w-full [&>table]:border-collapse [&_th]:border [&_th]:border-neutral-300 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_td]:border [&_td]:border-neutral-300 [&_td]:px-3 [&_td]:py-2">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {item.text}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>

                  {/* Copy Action under Bot Replies */}
                  {!isUser && !item.isError && (
                    <button
                      onClick={() => handleCopy(item.text, index)}
                      className="mt-2 ml-1 text-xs font-medium text-neutral-500 hover:text-black transition cursor-pointer"
                    >
                      {copiedIndex === index ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>
              );
            })
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex justify-start">
              <div className="px-5 py-4 bg-neutral-100 rounded-2xl rounded-bl-sm text-sm font-medium text-neutral-600">
                Thinking...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Larger, Prominent Input Bar */}
      <footer className="px-4 sm:px-8 py-5 bg-white border-t border-neutral-200">
        <form
          onSubmit={sendMessage}
          className="max-w-3xl mx-auto flex items-end gap-3 border-2 border-neutral-300 focus-within:border-black rounded-2xl px-4 py-3.5 shadow-sm transition"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            placeholder="Type your message here..."
            value={message}
            disabled={loading}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              setMessage(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
            }}
            className="flex-1 text-base leading-normal bg-transparent text-black placeholder-neutral-400 focus:outline-none resize-none disabled:opacity-50 py-1"
          />
          <button
            type="submit"
            disabled={loading || !message.trim()}
            className="px-6 py-2.5 text-base font-medium bg-black text-white rounded-xl hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-400 disabled:cursor-not-allowed transition cursor-pointer"
          >
            Send
          </button>
        </form>
      </footer>
    </div>
  );
}