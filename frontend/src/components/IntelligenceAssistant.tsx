import { Bot, Send, Sparkles, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

interface Message {
  role: 'assistant' | 'user';
  text: string;
}

export function IntelligenceAssistant({ mode = 'operations' }: { mode?: 'operations' | 'member' | 'public' }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(
    mode === 'public'
      ? ['How do live auctions work?', 'How is dividend calculated?', 'How do I join a chit group?']
      : mode === 'member'
      ? ['Check my dues', 'View open auctions', 'Explain dividend']
      : ['Collection summary', 'Show collection priorities', 'Summarize auctions'],
  );
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text:
        mode === 'public'
          ? 'Hi! Ask me anything about ChitFlow Pro, chit pools (₹2L–₹25L), reverse auctions, or how to join.'
          : mode === 'member'
          ? 'Hello! I can help you understand dues, auctions, dividend savings, and your reliability score.'
          : 'Welcome to Chit Intelligence. Ask me about collections, auctions, dues, or operations.',
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  async function send(messageText: string) {
    const message = messageText.trim();
    if (!message || loading) return;
    setInput('');
    setMessages((current) => [...current, { role: 'user', text: message }]);
    setLoading(true);
    try {
      const result =
        mode === 'public'
          ? await api.chatPublicIntelligence(message)
          : await api.chatWithIntelligence(message);
      setMessages((current) => [...current, { role: 'assistant', text: result.reply }]);
      setSuggestions(result.suggestions);
    } catch (err) {
      setMessages((current) => [...current, { role: 'assistant', text: err instanceof Error ? err.message : 'Unable to complete your request.' }]);
    } finally {
      setLoading(false);
    }
  }

  function toggleAssistant() {
    if (open) {
      setClosing(true);
      window.setTimeout(() => {
        setOpen(false);
        setClosing(false);
      }, 220);
      return;
    }
    setClosing(false);
    setOpen(true);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void send(input);
  }

  return (
    <>
      <button
        type="button"
        onClick={toggleAssistant}
        className="fixed bottom-5 right-5 z-[60] flex h-12 w-12 items-center justify-center rounded-full border border-emerald-900/10 bg-emerald-950 text-amber-300 shadow-[0_14px_36px_rgba(6,78,59,.30)] transition duration-300 hover:-translate-y-1 hover:bg-emerald-900 sm:bottom-6 sm:right-6"
        aria-label={open ? 'Close Chit Intelligence' : 'Open Chit Intelligence'}
      >
        <span className={`relative flex h-8 w-8 items-center justify-center rounded-full border border-amber-200/30 bg-amber-300 text-emerald-950 transition-transform duration-300 ${open ? 'rotate-90' : ''}`}>
          {open ? <X className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        </span>
      </button>

      {open && (
        <div className={`${closing ? 'assistant-drawer-exit' : 'assistant-drawer-enter'} fixed bottom-[76px] right-4 z-50 flex h-[min(620px,calc(100vh-112px))] w-[calc(100vw-32px)] max-w-[390px] flex-col overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,.24)] sm:right-6`}>
          <div className="relative flex items-center justify-between overflow-hidden bg-[linear-gradient(135deg,#12382d,#071b17)] px-5 py-4 text-white">
            <div className="relative z-10 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-300/10 text-amber-300"><Bot className="h-5 w-5" /></span><div><p className="text-sm font-bold">Chit Intelligence</p><p className="mt-0.5 flex items-center gap-1.5 text-[9px] font-medium text-emerald-100/65"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Advisory assistant · Online</p></div></div>
            <button type="button" onClick={toggleAssistant} className="relative z-10 rounded-lg p-2 text-emerald-100/70 transition hover:bg-white/10 hover:text-white" aria-label="Close assistant"><X className="h-4 w-4" /></button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 px-4 py-4">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-5 ${message.role === 'user' ? 'rounded-br-md bg-emerald-800 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm'}`}>{message.text}</div>
              </div>
            ))}
            {loading && <div className="flex justify-start"><div className="flex gap-1 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm"><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600" /><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600 [animation-delay:120ms]" /><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600 [animation-delay:240ms]" /></div></div>}
            <div ref={endRef} />
          </div>

          {suggestions.length > 0 && <div className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-white px-4 py-3">{suggestions.slice(0, 4).map((suggestion) => <button key={suggestion} type="button" onClick={() => void send(suggestion)} className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-800 transition hover:bg-emerald-100">{suggestion}</button>)}</div>}

          <form onSubmit={handleSubmit} className="shrink-0 border-t border-slate-200 bg-white p-3">
            <div className="flex w-full items-center gap-2">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={500}
                placeholder="Ask Chit Intelligence..."
                className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-white shadow-sm transition duration-200 hover:bg-emerald-900 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
