import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Send } from "lucide-react";
import { api, timeAgo, type Message, type Thread } from "../lib/api";
import { useAuth, useToast } from "../context/AppContext";
import { Avatar, EmptyState, Spinner } from "../components/ui";

export function MessagesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const to = params.get("to") || "";
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState<{ id: string; name: string; avatarUrl: string | null } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadThreads() {
    try {
      const data = await api<{ threads: Thread[] }>("/messages/threads");
      setThreads(data.threads);
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  async function loadThread(userId: string) {
    if (!userId) return;
    setLoadingThread(true);
    try {
      const data = await api<{ user: { id: string; name: string; avatarUrl: string | null }; messages: Message[] }>(
        `/messages/${userId}`,
      );
      setActive(data.user);
      setMessages(data.messages);
      await loadThreads();
    } catch (error) {
      toast((error as Error).message, "error");
    } finally {
      setLoadingThread(false);
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    void loadThreads();
    if (to) void loadThread(to);
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, to]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!to) return;
    const timer = window.setInterval(() => {
      void api<{ messages: Message[] }>(`/messages/${to}`).then((data) => setMessages(data.messages)).catch(() => {});
    }, 10000);
    return () => window.clearInterval(timer);
  }, [to]);

  function openThread(id: string) {
    const updated = new URLSearchParams(params);
    updated.set("to", id);
    setParams(updated);
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!active || !text.trim()) return;
    const body = text.trim();
    setText("");
    try {
      await api("/messages", { method: "POST", body: { toUserId: active.id, body } });
      await loadThread(active.id);
    } catch (error) {
      toast((error as Error).message, "error");
      setText(body);
    }
  }

  if (!user) return null;

  return (
    <div className="container page">
      <div className="page-head compact">
        <div className="eyebrow"><span /> Messages</div>
        <h1>Talk to real people.</h1>
        <p className="page-sub">Ask about fit, fabric or delivery — sellers reply here.</p>
      </div>

      {loading ? (
        <Spinner label="Opening your inbox…" />
      ) : (
        <div className="messages-layout">
          <aside className="panel thread-list">
            <div className="panel-head"><h2>Conversations</h2></div>
            {threads.length === 0 ? (
              <p className="muted" style={{ padding: "10px 0" }}>No conversations yet. Start one from a listing.</p>
            ) : threads.map((thread) => (
              <button key={thread.user.id} className={`thread ${active?.id === thread.user.id ? "active" : ""}`} onClick={() => openThread(thread.user.id)}>
                <Avatar name={thread.user.name} size={38} />
                <div style={{ flex: 1, textAlign: "left" }}>
                  <strong>{thread.user.name}</strong>
                  <small>{thread.lastBody}</small>
                </div>
                <div className="thread-meta">
                  <span>{timeAgo(thread.lastAt)}</span>
                  {thread.unread > 0 && <span className="nav-count">{thread.unread}</span>}
                </div>
              </button>
            ))}
          </aside>

          <section className="panel chat-panel">
            {active ? (
              <>
                <div className="panel-head">
                  <div className="chat-title"><Avatar name={active.name} size={38} /><div><h2>{active.name}</h2><small className="muted">Member of Genthrift</small></div></div>
                </div>
                <div className="chat-body">
                  {loadingThread ? <Spinner /> : messages.length === 0 ? (
                    <div className="empty"><span>👋</span><strong>Say hello.</strong><p>Ask about the piece you have your eye on.</p></div>
                  ) : messages.map((message) => (
                    <div key={message.id} className={`bubble-row ${message.mine ? "mine" : ""}`}>
                      <div className="bubble">{message.body}<span>{timeAgo(message.createdAt)}</span></div>
                    </div>
                  ))}
                  <div ref={bottomRef} />
                </div>
                <form className="chat-form" onSubmit={send}>
                  <input value={text} onChange={(event) => setText(event.target.value)} placeholder={`Message ${active.name}…`} />
                  <button className="btn btn-primary btn-sm" type="submit"><Send size={15} /> Send</button>
                </form>
              </>
            ) : (
              <EmptyState icon="💬" title="Choose a conversation.">Or open a listing and message the seller directly.</EmptyState>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
