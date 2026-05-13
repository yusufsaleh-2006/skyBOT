import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  Send, Bot, User, BookOpen, GraduationCap, Home,
  Phone, Info, School, DollarSign, Menu, Trophy, Wifi,
} from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";

// ─── API ─────────────────────────────────────────────────────────────────────
async function api<T = unknown>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json() as Promise<T>;
}

// ─── Types ───────────────────────────────────────────────────────────────────
interface ChatMsg {
  id: string;
  text: string;
  sender: "user" | "bot";
  timestamp: Date;
  intent?: string;
  program?: string | null;
}
interface UniversitySchool { name: string; programs: string[]; }
interface Contact { phone?: string; altPhone?: string; website?: string; lms?: string; apply?: string; facebook?: string; instagram?: string; }
interface UData { name?: string; schools?: UniversitySchool[]; contact?: Contact; rankings?: Record<string, string>; }

const FALLBACK: UData = {
  name: "Skyline University Nigeria",
  schools: [],
  contact: {
    phone: "+234 813 989 1220",
    altPhone: "+234 818 111 1113",
    website: "https://sun.edu.ng",
    lms: "https://lms.sun.edu.ng/login/index.php",
    apply: "https://sun.edu.ng/apply-now/",
  },
};

const QUICK_ACTIONS = [
  { icon: BookOpen,       text: "What courses are available?", label: "Courses" },
  { icon: GraduationCap,  text: "Admission requirements",      label: "Admission" },
  { icon: Home,           text: "Hostel and accommodation",    label: "Hostel" },
  { icon: DollarSign,     text: "How much are the fees?",      label: "Fees" },
  { icon: Phone,          text: "Contact information",         label: "Contact" },
  { icon: Trophy,         text: "SUN rankings and awards",     label: "Rankings" },
  { icon: Info,           text: "Tell me about SUN",           label: "About" },
  { icon: Wifi,           text: "How do I access the LMS?",    label: "LMS" },
];

const INTENT_COLORS: Record<string, string> = {
  greeting: "bg-green-100 text-green-700",
  courses: "bg-blue-100 text-blue-700",
  fees: "bg-yellow-100 text-yellow-700",
  hostel: "bg-purple-100 text-purple-700",
  admission: "bg-orange-100 text-orange-700",
  facilities: "bg-teal-100 text-teal-700",
  contact: "bg-pink-100 text-pink-700",
  leadership: "bg-indigo-100 text-indigo-700",
  rankings: "bg-amber-100 text-amber-700",
  about: "bg-sky-100 text-sky-700",
  lms: "bg-cyan-100 text-cyan-700",
  postgraduate: "bg-violet-100 text-violet-700",
  scholarship: "bg-emerald-100 text-emerald-700",
  studentlife: "bg-rose-100 text-rose-700",
};

// ─── Message formatter ────────────────────────────────────────────────────────
function parseInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold text-[#1a365d]">
        {part.replace(/\*\*/g, "")}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function parseEmoji(line: string): { emoji: string | null; rest: string } {
  const m = line.match(/^([\u{1F300}-\u{1FFFF}\u{2600}-\u{27BF}][\uFE0F\u20E3]?)\s*/u);
  return m ? { emoji: m[1], rest: line.slice(m[0].length) } : { emoji: null, rest: line };
}

function formatMessage(text: string): ReactNode {
  const lines = text.split("\n");
  const nodes: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const stripped = raw.replace(/^#{1,6}\s*/, "").trim();
    if (!stripped) { nodes.push(<div key={i} className="h-1.5" />); i++; continue; }

    if (stripped.startsWith("**") && stripped.endsWith("**") && !stripped.slice(2, -2).includes("**")) {
      nodes.push(
        <p key={i} className="font-bold text-[#1a365d] mt-2.5 mb-0.5 text-sm leading-snug">
          {stripped.replace(/\*\*/g, "")}
        </p>
      );
      i++; continue;
    }

    if (/^[•\-*]\s/.test(stripped)) {
      const content = stripped.replace(/^[•\-*]\s/, "");
      const { emoji, rest } = parseEmoji(content);
      nodes.push(
        <div key={i} className="flex items-start gap-1.5 my-0.5 ml-1">
          <span className="text-[#8B1538] mt-0.5 flex-shrink-0 text-sm">{emoji ?? "•"}</span>
          <p className="text-gray-700 text-sm leading-relaxed">{parseInline(emoji ? rest : content)}</p>
        </div>
      );
      i++; continue;
    }

    const numMatch = stripped.match(/^(\d+)[.)]\s+(.*)/);
    if (numMatch) {
      nodes.push(
        <div key={i} className="flex items-start gap-1.5 my-0.5 ml-1">
          <span className="text-[#8B1538] font-semibold text-sm flex-shrink-0 w-4">{numMatch[1]}.</span>
          <p className="text-gray-700 text-sm leading-relaxed">{parseInline(numMatch[2])}</p>
        </div>
      );
      i++; continue;
    }

    nodes.push(
      <p key={i} className="text-gray-700 text-sm leading-relaxed">
        {parseInline(stripped)}
      </p>
    );
    i++;
  }
  return <div className="space-y-0.5">{nodes}</div>;
}

// ─── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  const { data: uRaw } = useQuery<UData>({
    queryKey: ["university"],
    queryFn: () => api<UData>("university"),
    placeholderData: FALLBACK,
  });

  const U = uRaw ?? FALLBACK;
  const schools = U.schools ?? [];
  const contact = U.contact ?? FALLBACK.contact!;

  const [convId, setConvId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([{
    id: "welcome", sender: "bot", timestamp: new Date(),
    text: "Hello! 👋 Welcome to **skyBOT** — your official AI assistant for **Skyline University Nigeria (SUN)**.\n\nI can help you with:\n• 📚 Courses & programmes (26 across 5 schools)\n• 🎓 Admission requirements & process\n• 💰 Tuition fees & hostel info\n• 🏛️ Campus facilities\n• 📞 Contact details & how to apply\n• ℹ️ About SUN, leadership & rankings\n\nWhat would you like to know?",
  }]);
  const [input, setInput] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<{ role: string; content: string }[]>([]);

  const convMut = useMutation({
    mutationFn: (title: string) =>
      api<{ id: string }>("conversations", { method: "POST", body: JSON.stringify({ title }) }),
  });

  const chatMut = useMutation({
    mutationFn: (body: { conversationId: string; message: string; history: { role: string; content: string }[] }) =>
      api<{
        userMessage: { id: string; content: string; createdAt: string };
        assistantMessage: { id: string; content: string; createdAt: string };
        intent: string;
        program: string | null;
      }>("chat", { method: "POST", body: JSON.stringify(body) }),
  });

  const busy = convMut.isPending || chatMut.isPending;

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  // On mobile, when the keyboard opens the viewport shrinks — scroll to bottom
  useEffect(() => {
    const handler = () => {
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    };
    visualViewport?.addEventListener("resize", handler);
    return () => visualViewport?.removeEventListener("resize", handler);
  }, []);

  async function ensureConv(first: string): Promise<string> {
    if (convId) return convId;
    try {
      const c = await convMut.mutateAsync(first.slice(0, 60));
      setConvId(c.id);
      return c.id;
    } catch {
      const id = `local-${Date.now()}`;
      setConvId(id);
      return id;
    }
  }

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;

    setMsgs(p => [...p, { id: `u-${Date.now()}`, text: t, sender: "user", timestamp: new Date() }]);
    setInput("");

    try {
      const cid = await ensureConv(t);
      const snap = [...historyRef.current];
      historyRef.current.push({ role: "user", content: t });

      const r = await chatMut.mutateAsync({ conversationId: cid, message: t, history: snap });
      historyRef.current.push({ role: "assistant", content: r.assistantMessage.content });

      setMsgs(p => [...p, {
        id: `b-${r.assistantMessage.id}`,
        sender: "bot",
        text: r.assistantMessage.content,
        timestamp: new Date(r.assistantMessage.createdAt),
        intent: r.intent,
        program: r.program,
      }]);
    } catch {
      setMsgs(p => [...p, {
        id: `err-${Date.now()}`, sender: "bot", timestamp: new Date(),
        text: "Sorry, I had trouble connecting. Please try again.\n\n📞 +234 813 989 1220\n🌐 https://sun.edu.ng",
      }]);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); }
  }

  function quickSend(text: string) {
    send(text);
    // On mobile, collapse keyboard focus after quick send
    inputRef.current?.focus();
  }

  return (
    /*
     * Full-viewport flex column.
     * On mobile the keyboard shrinks the visual viewport — we use dvh so the
     * layout always fills exactly the visible area without overflow.
     */
    <div className="flex flex-col h-full bg-gradient-to-br from-[#1a365d] via-[#1e3a5f] to-[#6d0f27]">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="flex-none bg-white/95 backdrop-blur-md shadow-md z-50">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 flex items-center justify-between"
             style={{ paddingTop: "max(env(safe-area-inset-top), 10px)", paddingBottom: "10px" }}>

          {/* Brand */}
          <div className="flex items-center gap-2">
            <img src="/skybot-logo.png" alt="skyBOT" className="w-8 h-8 sm:w-10 sm:h-10 object-contain" />
            <div className="leading-tight">
              <p className="text-sm sm:text-base font-bold text-[#1a365d]">skyBOT</p>
              <p className="text-[10px] sm:text-xs text-[#8B1538] font-medium">Skyline University Nigeria</p>
            </div>
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-4">
            <a href={contact.website} target="_blank" rel="noopener noreferrer"
               className="text-sm text-[#1a365d] hover:text-[#8B1538] font-medium transition-colors">
              SUN Website
            </a>
            <a href={contact.lms} target="_blank" rel="noopener noreferrer"
               className="text-sm text-[#1a365d] hover:text-[#8B1538] font-medium transition-colors">
              LMS Portal
            </a>
            <a href={contact.apply} target="_blank" rel="noopener noreferrer">
              <Button size="sm" className="bg-[#8B1538] hover:bg-[#6d102c] text-white h-8 text-xs">
                Apply Now
              </Button>
            </a>
          </nav>

          {/* Mobile hamburger */}
          <Sheet>
            <SheetTrigger asChild>
              <button className="md:hidden p-2 rounded-xl text-[#1a365d] hover:bg-[#1a365d]/10 transition-colors"
                      aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-white w-72 pt-10">
              <div className="space-y-1 px-1">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 px-3">Quick Links</p>
                {[
                  { label: "SUN Website", href: contact.website },
                  { label: "LMS Portal",  href: contact.lms },
                  { label: "Apply Now",   href: contact.apply },
                  { label: "Facebook",    href: contact.facebook },
                  { label: "Instagram",   href: contact.instagram },
                ].filter(x => x.href).map(x => (
                  <a key={x.label} href={x.href} target="_blank" rel="noopener noreferrer"
                     className="flex items-center px-3 py-3 rounded-xl text-sm font-medium text-[#1a365d] hover:bg-[#1a365d]/8 transition-colors">
                    {x.label}
                  </a>
                ))}
                <div className="mt-4 mx-3 pt-4 border-t border-gray-100">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Call Us</p>
                  <p className="text-sm font-semibold text-[#1a365d]">{contact.phone}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{contact.altPhone}</p>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* ── Main content ───────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 max-w-6xl w-full mx-auto flex gap-3 px-2 sm:px-4 pt-2 pb-2">

        {/* Desktop sidebar */}
        <aside className="hidden lg:flex flex-col w-52 flex-none gap-3">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3">
            <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-2">Quick Topics</p>
            <div className="space-y-0.5">
              {QUICK_ACTIONS.map(q => (
                <button key={q.label} onClick={() => quickSend(q.text)}
                  className="w-full text-left flex items-center gap-2 text-white/85 hover:text-white hover:bg-white/10 rounded-xl px-2.5 py-2 text-xs transition-all">
                  <q.icon className="h-3.5 w-3.5 flex-none text-white/50" />
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {schools.length > 0 && (
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 flex-1 min-h-0 overflow-y-auto">
              <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1">
                <School className="h-3 w-3" /> Schools
              </p>
              <div className="space-y-2.5">
                {schools.map(s => (
                  <div key={s.name}>
                    <p className="text-white text-[11px] font-semibold leading-tight">
                      {s.name.replace(/\s*\([^)]+\)/, "").trim()}
                    </p>
                    <p className="text-white/45 text-[10px]">{s.programs.length} programmes</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* ── Chat column ──────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2">

          {/*
           * Messages list — native overflow-y-auto for smooth mobile scrolling.
           * The ScrollArea (Radix) component blocks native momentum scrolling on iOS.
           */}
          <div
            ref={messagesContainerRef}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain rounded-2xl"
            style={{ WebkitOverflowScrolling: "touch" } as React.CSSProperties}
          >
            <div className="flex flex-col gap-3 px-1 py-2 min-h-full">
              {msgs.map(msg => (
                <div key={msg.id}
                     className={`flex items-end gap-2 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>

                  {msg.sender === "bot" && (
                    <div className="flex-none w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 flex items-center justify-center shadow mb-0.5">
                      <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
                    </div>
                  )}

                  <div className={`flex flex-col gap-1 ${msg.sender === "user" ? "items-end" : "items-start"} max-w-[85%] sm:max-w-[78%]`}>
                    <div className={`rounded-2xl px-3.5 py-2.5 shadow-sm ${
                      msg.sender === "user"
                        ? "bg-[#8B1538] text-white rounded-br-none"
                        : "bg-white rounded-bl-none"
                    }`}>
                      {msg.sender === "bot"
                        ? formatMessage(msg.text)
                        : <p className="text-sm leading-relaxed">{msg.text}</p>
                      }
                    </div>

                    {msg.sender === "bot" && msg.intent && msg.intent !== "unknown" && (
                      <div className="flex items-center gap-1 pl-0.5">
                        <Badge variant="secondary"
                               className={`text-[9px] py-0 h-4 capitalize font-medium ${INTENT_COLORS[msg.intent] ?? "bg-gray-100 text-gray-600"}`}>
                          {msg.intent.replace(/_/g, " ")}
                        </Badge>
                        {msg.program && (
                          <Badge variant="secondary"
                                 className="text-[9px] py-0 h-4 bg-[#1a365d]/10 text-[#1a365d] capitalize">
                            {msg.program}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>

                  {msg.sender === "user" && (
                    <div className="flex-none w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 flex items-center justify-center shadow mb-0.5">
                      <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
                    </div>
                  )}
                </div>
              ))}

              {/* Typing indicator */}
              {busy && (
                <div className="flex items-end gap-2 justify-start">
                  <div className="flex-none w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 flex items-center justify-center shadow">
                    <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
                  </div>
                  <div className="bg-white rounded-2xl rounded-bl-none px-4 py-3 shadow-sm">
                    <div className="flex items-center gap-1.5">
                      {[0, 1, 2].map(i => (
                        <div key={i} className="w-2 h-2 rounded-full bg-[#1a365d]/30 animate-bounce"
                             style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Mobile quick-action chips — two wrapped rows, full width */}
          <div className="lg:hidden flex-none w-full grid grid-cols-4 gap-1.5">
            {QUICK_ACTIONS.map(q => (
              <button key={q.label} onClick={() => quickSend(q.text)}
                className="flex flex-col items-center justify-center gap-1 bg-white/15 active:bg-white/25 text-white rounded-xl px-1 py-2 touch-manipulation">
                <q.icon className="h-4 w-4 flex-none text-white/80" />
                <span className="text-[10px] leading-tight text-center font-medium">{q.label}</span>
              </button>
            ))}
          </div>

          {/* Input bar */}
          <div className="flex-none flex items-center gap-2"
               style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask about SUN…"
              disabled={busy}
              enterKeyHint="send"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="flex-1 min-w-0 bg-white/95 rounded-2xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 shadow-lg outline-none focus:ring-2 focus:ring-white/60 disabled:opacity-60 touch-manipulation"
              style={{ fontSize: "16px" /* prevents iOS auto-zoom */ }}
            />
            <button
              onClick={() => send(input)}
              disabled={busy || !input.trim()}
              className="flex-none w-11 h-11 rounded-2xl bg-[#8B1538] disabled:opacity-50 flex items-center justify-center shadow-lg active:scale-95 transition-transform touch-manipulation"
              aria-label="Send">
              <Send className="h-4 w-4 text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
