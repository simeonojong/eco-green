"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { Send, ShieldCheck, MessageCircle } from "lucide-react";

interface ChatMessage {
  id: number;
  customer_id: number;
  sender_role: "customer" | "staff";
  sender_name: string;
  message: string;
  created_at: string;
}

interface ChatThread {
  customer_id: number;
  full_name: string;
  company_name: string | null;
  phone: string | null;
  last_message: string | null;
  unread_count: number;
}

export function ChatPanel({ mode }: { mode: "customer" | "staff" }) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeCustomerId, setActiveCustomerId] = useState<number>(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const loadChat = useCallback(
    async (cid?: number) => {
      const targetId = cid ?? activeCustomerId;
      const url = mode === "staff" && targetId ? `/api/chat?customerId=${targetId}` : "/api/chat";
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      if (mode === "staff") {
        setThreads(data.threads || []);
        if (data.activeCustomerId && !cid) {
          setActiveCustomerId(data.activeCustomerId);
        }
      } else {
        setActiveCustomerId(data.customerId || 0);
      }
      setMessages(data.messages || []);
    },
    [mode, activeCustomerId]
  );

  useEffect(() => {
    loadChat();
    const timer = setInterval(() => loadChat(), 5000);
    return () => clearInterval(timer);
  }, [loadChat]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: mode === "staff" ? activeCustomerId : undefined,
          message: input.trim(),
        }),
      });
      if (res.ok) {
        setInput("");
        await loadChat(activeCustomerId);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="border border-[#DCE3DE] bg-white grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">
      {mode === "staff" && (
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#DCE3DE] flex flex-col">
          <div className="p-4 border-b border-[#DCE3DE] bg-[#F7F9F7]">
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#0D261C]">
              Client Conversations ({threads.length})
            </p>
          </div>
          <div className="divide-y divide-[#EEF3EF] overflow-y-auto max-h-[430px]">
            {threads.length === 0 ? (
              <p className="p-5 text-xs text-[#68756D]">No client accounts available yet.</p>
            ) : (
              threads.map((t) => {
                const active = t.customer_id === activeCustomerId;
                return (
                  <button
                    key={t.customer_id}
                    type="button"
                    onClick={() => {
                      setActiveCustomerId(t.customer_id);
                      loadChat(t.customer_id);
                    }}
                    className={`w-full text-left p-4 transition-colors ${
                      active ? "bg-[#0D261C] text-white" : "hover:bg-[#F7F9F7]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-heading text-xs font-bold truncate">
                        {t.company_name || t.full_name}
                      </p>
                      {t.unread_count > 0 && (
                        <span className="bg-[#65A844] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          {t.unread_count}
                        </span>
                      )}
                    </div>
                    <p className={`text-[11px] truncate mt-0.5 ${active ? "text-white/70" : "text-[#68756D]"}`}>
                      {t.last_message || "No messages yet — start conversation"}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      <div className={`${mode === "staff" ? "lg:col-span-8" : "lg:col-span-12"} flex flex-col`}>
        <div className="p-4 border-b border-[#DCE3DE] bg-[#F7F9F7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#176B3A]" />
            <div>
              <p className="font-heading text-xs font-bold text-[#0D261C]">
                {mode === "customer"
                  ? "Direct Private Chat with Ecogreen Administration"
                  : threads.find((t) => t.customer_id === activeCustomerId)?.company_name ||
                    threads.find((t) => t.customer_id === activeCustomerId)?.full_name ||
                    "Select a Client"}
              </p>
              <p className="text-[11px] text-[#68756D] flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-[#176B3A]" />
                <span>Private 1-to-1 channel (only you and Ecogreen staff can view this chat)</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[360px] bg-white">
          {messages.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#68756D]">
              No messages yet. Send a message below to connect directly.
            </div>
          ) : (
            messages.map((m) => {
              const isMine =
                (mode === "customer" && m.sender_role === "customer") ||
                (mode === "staff" && m.sender_role === "staff");
              return (
                <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] px-4 py-2.5 text-xs space-y-1 ${
                      isMine
                        ? "bg-[#0D261C] text-white"
                        : "bg-[#F5F8F4] text-[#0D261C] border border-[#DCE3DE]"
                    }`}
                  >
                    <p className={`text-[10px] font-bold ${isMine ? "text-[#8FD16A]" : "text-[#176B3A]"}`}>
                      {m.sender_name}
                    </p>
                    <p className="leading-relaxed whitespace-pre-wrap">{m.message}</p>
                    <p className={`text-[10px] ${isMine ? "text-white/55" : "text-[#68756D]"}`}>
                      {m.created_at}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSend} className="p-3.5 border-t border-[#DCE3DE] bg-[#F7F9F7] flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === "customer"
                ? "Type a message to Ecogreen Admin..."
                : "Type a reply to this client..."
            }
            disabled={mode === "staff" && !activeCustomerId}
            className="flex-1 border border-[#CBD6CE] bg-white px-3.5 py-2 text-xs text-[#0D261C] focus:border-[#176B3A] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim() || (mode === "staff" && !activeCustomerId)}
            className="inline-flex items-center gap-1.5 bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D261C] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
