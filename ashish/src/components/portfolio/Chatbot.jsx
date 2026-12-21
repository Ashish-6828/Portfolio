import React, { useEffect, useMemo, useRef, useState } from "react";
import { BrandIcon, cleanDigits } from "./Shared";

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[s]));
}

function formatBotHtml(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/(https?:\/\/[^\s<]+[^\s<.,)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
    .replace(/\n/g, "<br>");
}

function BotAvatarIcon() {
  return (
    <svg className="bot-icon" viewBox="0 0 48 48" aria-hidden="true">
      <line x1="24" y1="6" x2="24" y2="12" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="5" r="3" fill="#7CF5C8" />
      <rect x="4" y="21" width="5" height="11" rx="2.5" fill="#fff" opacity=".85" />
      <rect x="39" y="21" width="5" height="11" rx="2.5" fill="#fff" opacity=".85" />
      <rect x="8" y="12" width="32" height="28" rx="11" fill="#fff" />
      <rect x="12.5" y="17" width="23" height="17" rx="7.5" fill="#1E1B4B" />
      <ellipse cx="19" cy="24.5" rx="2.6" ry="3.2" fill="#7CF5C8" />
      <ellipse cx="29" cy="24.5" rx="2.6" ry="3.2" fill="#7CF5C8" />
      <path d="M20 29.6q4 2.6 8 0" fill="none" stroke="#7CF5C8" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function createChatClient(data) {
  const chat = data.chat || {};
  const profile = data.profile || {};
  const cfg = data.config || {};

  function localReply(q) {
    const s = q.toLowerCase();
    const projects = (data.featured || [])
      .map(p => ({ name: p.title, text: p.desc, stack: (p.stack || []).join(", ") }))
      .concat(
        (data.workbench || []).flatMap(c =>
          (c.items || []).map(it => ({ name: it.name, text: it.what, stack: it.stack }))
        )
      );
    for (const p of projects) {
      const clean = p.name.toLowerCase().replace(/[^a-z0-9 ]/g, "");
      const first = clean.split(" ")[0];
      if (s.includes(clean) || (first.length > 4 && s.includes(first))) {
        return `**${p.name}**: ${p.text}\nBuilt with ${p.stack}.`;
      }
    }
    if (/(hire|freelance|available|contact|email|reach)/.test(s)) {
      return `Use the enquiry form at the bottom of this page to reach ${profile.shortName} directly.${cfg.email ? " Email: " + cfg.email : ""}`;
    }
    if (/(experience|work now|job|company)/.test(s)) {
      return (data.experience || []).map(j => `**${j.role}** at ${j.company} (${j.period})`).join("\n");
    }
    if (/(skill|stack|tech|tools)/.test(s)) {
      return (data.skills || []).map(sk => `**${sk.area}**: ${sk.tools.join(", ")}`).join("\n");
    }
    return `I can tell you about ${profile.shortName}'s work, projects, skills, education or how to reach him.`;
  }

  return {
    async ask(question, history) {
      try {
        const res = await fetch(chat.endpoint || "/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history.slice(-12) })
        });
        if (!res.ok) throw new Error("endpoint " + res.status);
        const json = await res.json();
        if (!json?.reply) throw new Error("empty");
        return json.reply;
      } catch {
        return localReply(question);
      }
    }
  };
}

export function Chatbot({ data }) {
  const chat = data.chat || {};
  const cfg = data.config || {};
  const waDigits = cleanDigits(cfg.whatsapp || cfg.phone || "");
  const client = useMemo(() => createChatClient(data), [data]);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [showSugg, setShowSugg] = useState(false);
  const [busy, setBusy] = useState(false);

  const historyRef = useRef([]);
  const greetedRef = useRef(false);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const launchRef = useRef(null);

  function toggle(nextState) {
    const val = nextState === undefined ? !open : nextState;
    setOpen(val);
    if (val && !greetedRef.current) {
      greetedRef.current = true;
      setMessages(prev => [...prev, { role: "model", html: formatBotHtml(chat.greeting || "Hi!") }]);
      setShowSugg(true);
    }
    if (val) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  function send(text) {
    const q = (text || "").trim();
    if (!q || busy) return;
    setBusy(true);
    historyRef.current.push({ role: "user", text: q });
    setMessages(prev => [...prev, { role: "user", html: formatBotHtml(q) }, { role: "model", typing: true }]);
    if (inputRef.current) inputRef.current.value = "";
    setShowSugg(false);

    client
      .ask(q, historyRef.current)
      .then(reply => {
        historyRef.current.push({ role: "model", text: reply });
        setMessages(prev =>
          prev.map((m, idx) => (idx === prev.length - 1 && m.typing ? { role: "model", html: formatBotHtml(reply) } : m))
        );
      })
      .finally(() => setBusy(false));
  }

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const onEsc = e => {
      if (e.key === "Escape" && open) {
        toggle(false);
        launchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  });

  const blockKb = flag => document.body.classList.toggle("kb-block", flag);

  return (
    <div
      className={`chat${open ? " is-open" : ""}`}
      id="fabs"
      onPointerEnter={() => blockKb(true)}
      onPointerLeave={() => blockKb(false)}
    >
      {waDigits && (
        <a
          className="fab-wa"
          href={`https://wa.me/${waDigits}`}
          target="_blank"
          rel="noopener"
          aria-label="Chat on WhatsApp"
        >
          <BrandIcon name="whatsapp" />
        </a>
      )}
      <button
        className="chat-launch"
        type="button"
        aria-expanded={String(open)}
        aria-controls="chatPanel"
        aria-label={`Chat with ${chat.name || "Lakshmi"}, the AI assistant`}
        ref={launchRef}
        onClick={() => toggle()}
      >
        <BotAvatarIcon />
        <i className="chat-online" aria-hidden="true" />
      </button>

      <section
        className="chat-panel"
        id="chatPanel"
        role="dialog"
        aria-label={`Chat with ${chat.name || "Lakshmi"}`}
        hidden={!open}
      >
        <div className="chat-bar">
          <span className="chat-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="chat-title">{chat.title}</span>
          <button
            className="chat-close"
            type="button"
            aria-label="Close chat"
            onClick={() => {
              toggle(false);
              launchRef.current?.focus();
            }}
          >
            ×
          </button>
        </div>

        <div className="chat-who">
          <span className="chat-who-icon">
            <BotAvatarIcon />
          </span>
          <div>
            <b>{chat.name || "Lakshmi"}</b>
            <span>{data.profile.shortName}'s AI assistant · can make mistakes</span>
          </div>
        </div>

        <div className="chat-log" aria-live="polite" data-lenis-prevent="" ref={logRef}>
          {messages.map((m, i) => (
            <div
              key={i + (m.typing ? "t" : "")}
              className={`msg ${m.role === "user" ? "msg-user" : "msg-bot"}`}
              {...(m.typing ? {} : { dangerouslySetInnerHTML: { __html: m.html } })}
            >
              {m.typing ? (
                <span className="typing">
                  <i />
                  <i />
                  <i />
                </span>
              ) : null}
            </div>
          ))}
        </div>

        <div className="chat-sugg">
          {showSugg &&
            (chat.suggestions || []).map(sugg => (
              <button key={sugg} type="button" onClick={() => send(sugg)}>
                {sugg}
              </button>
            ))}
        </div>

        <form
          className="chat-form"
          onSubmit={e => {
            e.preventDefault();
            send(inputRef.current?.value);
          }}
        >
          <input
            type="text"
            name="q"
            placeholder={`Ask about ${data.profile.shortName}'s work, skills, projects…`}
            autoComplete="off"
            maxLength={500}
            aria-label="Your message"
            ref={inputRef}
          />
          <button type="submit" aria-label="Send">
            →
          </button>
        </form>
      </section>
    </div>
  );
}
