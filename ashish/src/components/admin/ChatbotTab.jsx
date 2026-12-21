import React, { useState } from "react";

export function ChatbotTab({ portfolio, onSaveSection, toast }) {
  const ch = portfolio.chat || {};
  const [name, setName] = useState(ch.name || "Lakshmi");
  const [title, setTitle] = useState(ch.title || "ask-lakshmi.ai");
  const [model, setModel] = useState(ch.model || "gemini-2.5-flash");
  const [greeting, setGreeting] = useState(ch.greeting || "");
  const [suggestionsStr, setSuggestionsStr] = useState((ch.suggestions || []).join("\n"));
  const [geminiKey, setGeminiKey] = useState(ch.geminiKey || "");

  async function handleSubmit(e) {
    e.preventDefault();
    const next = {
      ...ch,
      name,
      title,
      model,
      greeting,
      suggestions: suggestionsStr.split("\n").map(s => s.trim()).filter(Boolean),
      geminiKey
    };
    try {
      await onSaveSection("chat", next, "Chatbot settings saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div className="card-head">
        <div>
          <h2>AI Assistant (Lakshmi) Settings</h2>
          <p className="card-sub">Answers visitor questions using Gemini API (if key set) or live SQLite portfolio facts.</p>
        </div>
        <button className="btn btn-primary" type="submit">
          Save Settings
        </button>
      </div>

      <div className="grid-3">
        <div className="field">
          <label>Assistant Name</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="field">
          <label>Header Title</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label>Gemini Model</label>
          <input type="text" value={model} onChange={e => setModel(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label>Greeting Message</label>
        <textarea rows="2" value={greeting} onChange={e => setGreeting(e.target.value)} />
      </div>

      <div className="field">
        <label>Quick Suggestions (one per line)</label>
        <textarea rows="4" value={suggestionsStr} onChange={e => setSuggestionsStr(e.target.value)} />
      </div>

      <div className="field">
        <label>Gemini API Key (stored securely on server, never sent to frontend)</label>
        <input
          type="password"
          value={geminiKey}
          onChange={e => setGeminiKey(e.target.value)}
          placeholder="AIza... (optional)"
        />
        <span className="field-hint">Leave blank to use the built-in smart portfolio facts responder.</span>
      </div>

      <button className="btn btn-primary" type="submit">
        Save Chatbot Settings
      </button>
    </form>
  );
}
