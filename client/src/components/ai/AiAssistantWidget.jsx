import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, MessageSquare, Send, X } from 'lucide-react';
import { api } from '../../config/api.js';
import { useIncidents } from '../../context/IncidentContext.jsx';
import MagnetButton from '../reactbits/MagnetButton.jsx';
import { AiOrbFallback } from '../three/SceneFallback.jsx';

const AiOrb3D = lazy(() => import('../three/AiOrb3D.jsx'));

const STARTER_PROMPTS = [
  'What should I do during urban flooding?',
  'How do I report contaminated water safely?',
  'Summarize current high-priority reports',
];

export default function AiAssistantWidget() {
  const { incidents } = useIncidents();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am AABWATCH AI. Ask me about reporting water problems, safety steps during flooding or contamination, incident statuses, or a summary of available platform reports.',
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, loading]);

  const sendMessage = async (textOverride) => {
    const content = String(textOverride ?? input).trim();
    if (!content || loading) return;

    const userMsg = { role: 'user', content };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const platformContext = incidents.slice(0, 15).map((item) => ({
        title: item.title,
        category: item.category,
        severity: item.severity,
        status: item.status,
        area: item.area || item.address,
        priority_score: item.priority_score ?? 0,
        is_demo: Boolean(item.is_demo),
      }));

      const { data } = await api.post('/ai/chat', {
        message: content,
        history: nextMessages.slice(-8),
        platformContext,
      });

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply || 'No response received.' },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `I could not reach the AI service right now: ${err.message}`,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {!open ? (
          <motion.div
            key="launcher"
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 12 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-5 right-5 z-40"
          >
            <MagnetButton strength={0.2}>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-2.5 pl-2.5 pr-4 py-2.5 rounded-2xl bg-[#071326]/95 border border-cyan-400/35 text-white font-semibold text-sm shadow-[0_18px_40px_-14px_rgba(6,182,212,0.55)] hover:border-cyan-300/60 hover:bg-[#0b1d38] transition-all"
                aria-label="Open AABWATCH AI assistant"
              >
                <Suspense fallback={<AiOrbFallback size={28} />}>
                  <AiOrb3D size={28} active={false} />
                </Suspense>
                <span>AABWATCH AI</span>
                <MessageSquare className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              </button>
            </MagnetButton>
          </motion.div>
        ) : (
          <motion.div
            key="drawer"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-[400px] h-[560px] max-h-[80vh] rounded-2xl bg-[#061020] border border-cyan-400/25 shadow-[0_32px_88px_-20px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3.5 border-b border-slate-400/[0.12] flex items-center justify-between gap-3 bg-[#040a16]">
              <div className="flex items-center gap-3 min-w-0">
                <Suspense fallback={<AiOrbFallback size={40} active={loading} />}>
                  <AiOrb3D size={40} active={loading} />
                </Suspense>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-white truncate">
                    AABWATCH AI
                  </h2>
                  <p className="text-[11px] text-cyan-300/80 truncate">
                    {loading ? 'Analyzing your question...' : 'Water safety & incident guidance'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors shrink-0"
                aria-label="Close AABWATCH AI assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {messages.map((msg, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-cyan-400 to-sky-500 text-slate-950 font-medium shadow-[0_8px_20px_-10px_rgba(34,211,238,0.6)]'
                        : msg.isError
                        ? 'bg-rose-500/10 border border-rose-500/25 text-rose-200'
                        : 'bg-slate-900/90 text-slate-200 border border-slate-400/[0.12]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </motion.div>
              ))}

              {loading ? (
                <div className="flex justify-start">
                  <div
                    className="px-4 py-3 rounded-xl bg-slate-900/90 border border-cyan-400/20 inline-flex items-center gap-1.5"
                    aria-label="Thinking"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 aab-typing-dot" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 aab-typing-dot" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 aab-typing-dot" />
                  </div>
                </div>
              ) : null}

              {messages.length === 1 ? (
                <div className="pt-2 space-y-2">
                  <p className="text-[11px] font-medium text-slate-500 px-0.5">
                    Suggested questions
                  </p>
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="group w-full flex items-center justify-between gap-2 text-left px-3.5 py-2.5 rounded-xl border border-slate-400/[0.12] bg-slate-900/65 hover:bg-cyan-400/[0.09] hover:border-cyan-400/35 text-xs text-slate-200 hover:text-cyan-200 transition-all"
                    >
                      <span>{prompt}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 shrink-0 transition-colors" />
                    </button>
                  ))}
                </div>
              ) : null}

              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 border-t border-slate-400/[0.12] bg-[#040a16] flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about water safety or reports..."
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl aab-input text-xs"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="p-2.5 rounded-xl aab-btn-primary disabled:opacity-35 disabled:pointer-events-none shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
