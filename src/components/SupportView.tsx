import React, { useEffect, useState } from 'react';
import {
  Headphones,
  Sparkles,
  ArrowRight,
  Send,
  MessageSquare,
  Lightbulb,
  X,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { ApiService } from '../lib/api';
import { API_URL } from '../services/api';
import AgenticChat from './AgenticChat';

type SupportLink = { id: string; label: string; desc: string; icon: string; url: string };
type SupportAgent = { id: string; name: string; tagline: string };

const FALLBACK_LINKS: SupportLink[] = [
  { id: 'telegram', label: 'Telegram', desc: 'Join our channel for updates & live chat', icon: 'telegram', url: 'https://t.me/hamropay_support' },
  { id: 'instagram', label: 'Instagram', desc: 'DM us — we reply fast', icon: 'instagram', url: 'https://instagram.com/hamropay' },
  { id: 'youtube', label: 'YouTube', desc: 'Tutorials & product videos', icon: 'youtube', url: 'https://youtube.com/hamropay' },
  { id: 'whatsapp', label: 'WhatsApp', desc: 'Message us directly on WhatsApp', icon: 'whatsapp', url: 'https://wa.me/9779800000000' }
];
const ICON_COLOR: Record<string, string> = { telegram: '#2AABEE', instagram: '#ee2a7b', youtube: '#ff0000', whatsapp: '#25D366', facebook: '#1877F2', email: '#ff1e4b', phone: '#2bf29a', link: '#ff1e4b' };
const ICON_CLASS = (i: string) => (['telegram', 'instagram', 'youtube', 'whatsapp'].includes(i) ? i : 'telegram');
const ICON_NODE = (i: string) => {
  const st = { width: 22, height: 22 };
  if (i === 'telegram') return <Send style={st} />;
  if (i === 'whatsapp' || i === 'phone') return <Headphones style={st} />;
  if (i === 'youtube') return <Sparkles style={st} />;
  return <MessageSquare style={st} />;
};

interface SupportViewProps {
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  profileName: string;
  profileEmail: string;
}

export default function SupportView({ showToast, profileName, profileEmail }: SupportViewProps) {
  const [topic, setTopic] = useState('Payment link issue');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [links, setLinks] = useState<SupportLink[]>(FALLBACK_LINKS);
  const [agents, setAgents] = useState<SupportAgent[]>([]);
  const [chatOpen, setChatOpen] = useState(false);

  // Links + AI agents admin panel se aate hain
  useEffect(() => {
    let dead = false;
    fetch(`${API_URL}/api/support/config`)
      .then((r) => r.json())
      .then((j) => {
        if (dead || !j?.success) return;
        if (Array.isArray(j.links)) setLinks(j.links);
        if (Array.isArray(j.agents)) setAgents(j.agents);
      })
      .catch(() => { /* fallback links stay */ });
    return () => { dead = true; };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!message.trim()) {
      showToast('Please type a message before submitting.', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await ApiService.submitSupport(topic, message, profileName, profileEmail);
      if (response?.success && !response?.isSimulated) {
        showToast('Your support ticket was submitted successfully to our backend.', 'success');
      } else {
        showToast('Support ticket registered successfully.', 'success');
      }
      setMessage('');
      setIsModalOpen(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit support ticket', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialClick = (name: string, url: string) => {
    if (url && url !== '#') {
      window.open(url, '_blank', 'noopener');
    } else {
      showToast(`Opening ${name} support channel…`, 'info');
    }
  };

  if (chatOpen && agents.length > 0) {
    return (
      <div className="support-container">
        <AgenticChat agents={agents} email={profileEmail} onBack={() => setChatOpen(false)} showToast={showToast} />
      </div>
    );
  }

  return (
    <div className="support-container">
      {/* Hero Section */}
      <div className="hero-support">
        <div className="hero-orb o1" />
        <div className="hero-orb o2" />

        <div className="hero-icon">
          <Headphones />
        </div>

        <h1 className="hero-title">
          Need help? <span className="grad">We're here.</span>
        </h1>
        <p className="hero-sub">
          Pick any channel below — our team and AI assistant are ready to help you out, 24/7.
        </p>

        <div className="hero-pills">
          {agents.length > 0 && (
            <span className="hero-pill">
              <span className="dot" />
              AI Assistant online
            </span>
          )}
          <span className="hero-pill secondary">
            <span className="dot" />
            Avg. reply &lt; 5 min
          </span>
        </div>
      </div>

      {/* Primary — Agentic Support */}
      <div className="section-head">
        <span className="section-head-title">Fastest Support</span>
        <span className="section-head-line" />
      </div>

      {agents.length > 0 ? (
        <div className="agentic-card" onClick={() => setChatOpen(true)}>
          <div className="agentic-icon">
            <Sparkles />
          </div>
          <div className="agentic-body">
            <div className="agentic-title-row">
              <span className="agentic-title">Agentic Support</span>
              <span className="agentic-tag">New</span>
            </div>
            <div className="agentic-desc">
              Chat with <strong>{agents.map((a) => a.name).join(' / ')}</strong> — switch model, keep your chat history.
            </div>
          </div>
          <div className="agentic-arrow">
            <ArrowRight />
          </div>
        </div>
      ) : (
        <div className="agentic-card" onClick={() => setIsModalOpen(true)}>
          <div className="agentic-icon">
            <Sparkles />
          </div>
          <div className="agentic-body">
            <div className="agentic-title-row">
              <span className="agentic-title">Support Ticket</span>
            </div>
            <div className="agentic-desc">Describe your issue and our team will get back to you.</div>
          </div>
          <div className="agentic-arrow">
            <ArrowRight />
          </div>
        </div>
      )}

      {/* Social Support Channels */}
      <div className="section-head" style={{ marginTop: '24px' }}>
        <span className="section-head-title">Chat with us</span>
        <span className="section-head-line" />
      </div>

      <div className="support-grid">
        {links.map((l) => (
          <div
            key={l.id}
            className="social-card"
            onClick={() => handleSocialClick(l.label, l.url)}
            style={{ '--accent': ICON_COLOR[l.icon] || '#ff1e4b' } as React.CSSProperties}
          >
            <div className={`social-icon ${ICON_CLASS(l.icon)}`}>{ICON_NODE(l.icon)}</div>
            <div className="social-body">
              <span className="social-title">{l.label}</span>
              <span className="social-desc">{l.desc}</span>
            </div>
            <div className="social-arrow">
              <ArrowRight />
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Help Bar */}
      <div className="help-bar">
        <div className="help-bar-left">
          <div className="help-bar-icon">
            <Lightbulb />
          </div>
          <div className="help-bar-text">
            <strong>Still need help?</strong>
            <span>Our team replies within minutes, day or night.</span>
          </div>
        </div>
        <button
          className="help-bar-btn"
          onClick={() => setIsModalOpen(true)}
        >
          <MessageSquare />
          <span>Start a chat / Submit Ticket</span>
        </button>
      </div>

      {/* Ticket Modal */}
      {isModalOpen && (
        <div className="hp-w-modal-scrim" onClick={() => setIsModalOpen(false)}>
          <div className="hp-w-credit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hp-w-modal-head">
              <div className="hp-w-modal-head-icon">
                <Headphones />
              </div>
              <div className="hp-w-modal-head-text">
                <div className="hp-w-modal-title">Submit Support Ticket</div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="hp-w-modal-close">
                <X />
              </button>
            </div>

            <div className="hp-w-credit-body">
              <form onSubmit={handleSubmit}>
                <div className="hp-w-field">
                  <div className="hp-w-field-label">
                    <span>Support Category</span>
                    <span className="req">*</span>
                  </div>
                  <div className="hp-w-input-wrap-f">
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="hp-w-input-field"
                      style={{ background: 'rgba(20, 5, 10, 0.9)', color: '#fff' }}
                    >
                      <option value="Payment link issue">Payment link issue</option>
                      <option value="Hamro Credits & Fees">Hamro Credits & Fees</option>
                      <option value="Account access">Account access</option>
                      <option value="Other">Other merchant issue</option>
                    </select>
                  </div>
                </div>

                <div className="hp-w-field">
                  <div className="hp-w-field-label">
                    <span>How can we help?</span>
                    <span className="req">*</span>
                  </div>
                  <div className="hp-w-input-wrap-f">
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your issue or question in detail..."
                      className="hp-w-input-field"
                      style={{ resize: 'vertical', paddingTop: '10px' }}
                      required
                    />
                  </div>
                </div>

                <div className="hp-w-modal-foot" style={{ borderTop: 'none', padding: '12px 0 0' }}>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="hp-w-modal-btn hp-w-btn-cancel"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="hp-w-modal-btn hp-w-btn-proceed"
                  >
                    {loading ? <Loader2 className="animate-spin" /> : <span>Submit Ticket</span>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
