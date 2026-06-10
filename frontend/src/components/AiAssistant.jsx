import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User, Sparkles } from 'lucide-react';

export default function AiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'bot', text: "Hello! I am your Smart Parking System Virtual Assistant. Ask me anything about EV chargers, dynamic pricing, or booking refunds!" }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const botResponses = {
    ev: "⚡ EV Charging slots include premium 22kW fast chargers. EV slots have a base price multiplier of 1.3x. Driver accounts can connect their battery models upon reservation to view real-time state-of-charge tracking directly on their dashboards!",
    pricing: "📈 Smart Parking System utilizes a state-of-the-art Dynamic Pricing Engine. Rates are computed using: base rates ($5/hr), slot type multipliers (0.8x for compact, 1.4x for EV), occupancy surge (+20% or +40% if lot capacity is heavy), and temporal peaks (+25% weekends, +30% rush hours).",
    refund: "💳 Smart Parking System provides instant full refunds for driver cancellations! If you cancel an active reservation from your driver dashboard, the slots are set back to available and our payment engine automatically rolls back the payment transaction to your credit card.",
    admin: "🔑 Administrators have full dashboard controls. Admins can put slot bays under maintenance, terminating active driver slots in-place. If an Admin terminates your booking, a cancellation notification and credit receipt are pushed to your dashboard immediately."
  };

  const handleSend = (text) => {
    if (!text.trim()) return;

    // Add user message
    const userMsg = { sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // Analyze matching FAQ keyword
    let responseText = "Thank you for asking! Smart Parking System is a premium reservation platform. You can search slots, click available spaces, checkout via 3D credit cards, and track active bookings. For specific topics, please choose from the Quick Help links below.";
    
    const lowerText = text.toLowerCase();
    if (lowerText.includes('ev') || lowerText.includes('charge')) {
      responseText = botResponses.ev;
    } else if (lowerText.includes('price') || lowerText.includes('cost') || lowerText.includes('rate') || lowerText.includes('surge')) {
      responseText = botResponses.pricing;
    } else if (lowerText.includes('refund') || lowerText.includes('cancel')) {
      responseText = botResponses.refund;
    } else if (lowerText.includes('admin') || lowerText.includes('notify') || lowerText.includes('cancel booking')) {
      responseText = botResponses.admin;
    }

    // Dynamic typing delay simulation
    setTimeout(() => {
      setIsTyping(false);
      setMessages(prev => [...prev, { sender: 'bot', text: responseText }]);
    }, 1000);
  };

  return (
    <div className="ai-assistant-container">
      {/* Floating Toggle Bubble */}
      {!isOpen && (
        <div className="ai-assistant-bubble" onClick={() => setIsOpen(true)}>
          <MessageSquare size={28} />
          {/* Pulsing indicator */}
          <div style={{
            position: 'absolute',
            top: '2px',
            right: '2px',
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            background: 'var(--state-available)',
            border: '2px solid white',
            boxShadow: '0 0 6px var(--state-available)'
          }} />
        </div>
      )}

      {/* Expanded Glass Chat Window */}
      {isOpen && (
        <div className="glass-panel ai-chat-window animate-slide" style={{
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
          background: 'var(--bg-glass-heavy)'
        }}>
          {/* Header */}
          <div style={{
            padding: '16px 20px',
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(139, 92, 246, 0.15))',
            borderBottom: '1px solid var(--border-glass)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bot size={20} color="var(--accent-primary)" />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>Smart Parking Assistant</div>
                <div style={{ fontSize: '0.65rem', color: 'var(--state-available)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--state-available)' }} /> Live Helper
                </div>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)} 
              style={{ color: 'var(--text-secondary)', padding: '4px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Messages Logs Area */}
          <div style={{
            flex: 1,
            padding: '20px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            {messages.map((m, idx) => (
              <div 
                key={idx} 
                style={{
                  display: 'flex',
                  justifyContent: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  alignItems: 'flex-start',
                  gap: '8px'
                }}
              >
                {m.sender === 'bot' && (
                  <div style={{
                    padding: '6px',
                    borderRadius: '50%',
                    background: 'rgba(59, 130, 246, 0.15)',
                    color: 'var(--accent-primary)',
                    display: 'flex'
                  }}>
                    <Bot size={14} />
                  </div>
                )}
                
                <div style={{
                  maxWidth: '80%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '0.8rem',
                  lineHeight: 1.4,
                  textAlign: 'left',
                  background: m.sender === 'user' 
                    ? 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))' 
                    : 'rgba(255,255,255,0.05)',
                  color: m.sender === 'user' ? 'white' : 'var(--text-primary)',
                  border: m.sender === 'bot' ? '1px solid var(--border-glass)' : 'none',
                  borderRadiusTopRight: m.sender === 'user' ? '2px' : '12px',
                  borderRadiusTopLeft: m.sender === 'bot' ? '2px' : '12px'
                }}>
                  {m.text}
                </div>
              </div>
            ))}

            {isTyping && (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <div style={{ padding: '6px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.15)', color: 'var(--accent-primary)' }}><Bot size={14} /></div>
                <div style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--border-glass)',
                  padding: '10px 16px',
                  borderRadius: '12px',
                  display: 'flex',
                  gap: '4px'
                }}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-secondary)', animation: 'pulseGlow 1s infinite' }} />
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-secondary)', animation: 'pulseGlow 1s infinite 0.2s' }} />
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-secondary)', animation: 'pulseGlow 1s infinite 0.4s' }} />
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Quick FAQ links */}
          <div style={{
            padding: '10px 20px',
            borderTop: '1px solid rgba(255,255,255,0.03)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            background: 'rgba(0,0,0,0.1)'
          }}>
            <button onClick={() => handleSend('Tell me about EV space rules')} style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '4px 10px', color: 'var(--text-secondary)' }}>⚡ EV Charging</button>
            <button onClick={() => handleSend('How does surge pricing work?')} style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '4px 10px', color: 'var(--text-secondary)' }}>📈 Surge Rates</button>
            <button onClick={() => handleSend('Can I get a refund?')} style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '4px 10px', color: 'var(--text-secondary)' }}>💳 Refunds</button>
          </div>

          {/* Text Input Footer */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(inputText); }}
            style={{
              padding: '12px 20px',
              borderTop: '1px solid var(--border-glass)',
              display: 'flex',
              gap: '8px'
            }}
          >
            <input 
              type="text" 
              className="form-control" 
              placeholder="Ask a question..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{ padding: '8px 14px', fontSize: '0.8rem', borderRadius: '20px' }}
            />
            <button 
              type="submit" 
              style={{
                background: 'var(--accent-primary)',
                color: 'white',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
