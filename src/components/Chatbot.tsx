import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, User, Loader2, ArrowRight } from 'lucide-react';
import { Complaint, UserProfile } from '../types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatbotProps {
  user: UserProfile;
  complaints: Complaint[];
}

const SUGGESTION_CHIPS = [
  'Report a pothole',
  'Show nearby complaints',
  'Track complaint #123',
  'How many complaints are resolved?',
  'Which areas need attention?'
];

export default function Chatbot({ user, complaints }: ChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Hello ${user.displayName}! I am your **CivicHero AI Copilot**.
      
I have real-time access to our active city databases and predictive metrics. Ask me about resolving city concerns, tracking status reports, or highlighting priority wards!`
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsg = textToSend;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      // Pass actual active complaints as local context to Gemini API
      const contextData = complaints.map(c => ({
        id: c.id,
        title: c.title,
        category: c.category,
        severity: c.severity,
        department: c.department,
        status: c.status,
        votes: c.votes
      }));

      // Map chat history
      const historyToSend = messages.slice(1).map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await fetch('/api/ai/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          history: historyToSend,
          complaintsContext: contextData,
          userEmail: user.email
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch chatbot response');
      }

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);

    } catch (error) {
      console.error(error);
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: "I'm having trouble connecting to the neural grid right now. Here's a quick helper: To file a report, click the **'Report Issue'** tab above or floating '+' button! Let me know if you have other questions."
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChipClick = (chipText: string) => {
    let text = chipText;
    if (chipText === 'Track complaint #123') {
      // Swap with a real active complaint ID if available to make it look incredibly real!
      const activeC = complaints[0];
      if (activeC) {
        text = `Track complaint #${activeC.id.slice(0, 6)}`;
      }
    }
    handleSend(text);
  };

  return (
    <div id="chatbot-view" className="max-w-4xl mx-auto space-y-4 px-4 py-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Bot className="w-6 h-6 text-blue-600" />
          AI Copilot Assistant
        </h2>
        <p className="text-xs text-slate-500 mt-1">Chat naturally with our municipal coordinator agent. Ask to report issues, fetch tracking status codes, or review safety metrics.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl h-[480px] flex flex-col justify-between shadow-sm relative overflow-hidden">
        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <div 
                key={idx} 
                className={`flex gap-3 max-w-[85%] ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border ${
                  isUser 
                    ? 'bg-blue-600/10 border-blue-500/20 text-blue-600' 
                    : 'bg-indigo-600/10 border-indigo-500/20 text-indigo-600'
                }`}>
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className={`rounded-xl p-3.5 text-xs leading-relaxed ${
                  isUser 
                    ? 'bg-blue-600 text-white font-semibold' 
                    : 'bg-white border border-slate-200 text-slate-700 shadow-xs'
                }`}>
                  {/* Simplistic markdown bold and line breaks parsing */}
                  {m.content.split('\n').map((line, lIdx) => {
                    // Quick bold pattern parsing
                    const parts = line.split('**');
                    return (
                      <p key={lIdx} className={lIdx > 0 ? 'mt-2' : ''}>
                        {parts.map((p, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="font-bold text-blue-700">{p}</strong> : p)}
                      </p>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-3 max-w-[80%]">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/10 border border-indigo-500/20 text-indigo-600 flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="bg-white rounded-xl px-4 py-3 border border-slate-200 flex items-center gap-2 shadow-xs">
                <span className="text-xs font-mono text-slate-400 animate-pulse">Assistant is compiling response...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips Row */}
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex gap-1.5 overflow-x-auto scroller-hidden">
          {SUGGESTION_CHIPS.map((chip) => (
            <button
              key={chip}
              onClick={() => handleChipClick(chip)}
              className="bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-600 hover:text-slate-800 border border-slate-250 text-[10px] px-2.5 py-1 rounded-full shrink-0 transition-all font-medium cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
          className="p-3 bg-white border-t border-slate-200 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message to AI Copilot..."
            className="flex-1 bg-slate-50 border border-slate-250 rounded-lg px-3.5 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 transition-all"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className={`px-4 py-2 rounded-lg text-xs font-bold text-white shadow-xs flex items-center gap-1.5 transition-all cursor-pointer ${
              !input.trim() || isLoading 
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                : 'bg-blue-600 hover:bg-blue-500'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
