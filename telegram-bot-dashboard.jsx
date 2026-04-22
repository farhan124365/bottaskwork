import { useState, useRef } from "react";

const initialRules = [
  { id: 1, trigger: "hi", replyText: "👋 Welcome! Thanks for reaching out.\n\nType 'plan a', 'plan b' or 'price' to explore our plans.", replyImage: null, imageName: null },
  { id: 2, trigger: "plan a", replyText: "📦 *Plan A Details*\n\n✅ Feature 1\n✅ Feature 2\n✅ Feature 3\n\n💰 Price: ₹499/month\n\nScan the QR code below to pay 👇", replyImage: null, imageName: "qr_plan_a.png" },
  { id: 3, trigger: "price", replyText: "💰 *Our Plans:*\n\n🔹 Plan A — ₹499/month\n🔹 Plan B — ₹999/month\n🔹 Plan C — ₹1499/month\n\nType a plan name for full details!", replyImage: null, imageName: null },
];

const IS = { width: "100%", padding: "10px 14px", background: "rgba(0,195,255,0.05)", border: "1px solid rgba(0,195,255,0.2)", borderRadius: "8px", color: "#e0e6f0", fontFamily: "'Courier New', monospace", fontSize: "12px", outline: "none", boxSizing: "border-box" };

export default function App() {
  const [token, setToken] = useState("");
  const [tokenSaved, setTokenSaved] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [rules, setRules] = useState(initialRules);
  const [botStatus, setBotStatus] = useState("stopped");
  const [tab, setTab] = useState("rules");
  const [logs, setLogs] = useState(["System ready. Bot is offline."]);
  const [newTrigger, setNewTrigger] = useState("");
  const [newReply, setNewReply] = useState("");
  const [newImg, setNewImg] = useState(null);
  const [newImgName, setNewImgName] = useState(null);
  const addRef = useRef();
  const [editId, setEditId] = useState(null);
  const [editTrig, setEditTrig] = useState("");
  const [editRep, setEditRep] = useState("");
  const [editImg, setEditImg] = useState(null);
  const [editImgName, setEditImgName] = useState(null);
  const editRef = useRef();
  const [aiPhoto, setAiPhoto] = useState(null);
  const [aiB64, setAiB64] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("Read all text and information in this photo and generate a helpful customer support reply based on its content.");
  const aiRef = useRef();
  const [testInput, setTestInput] = useState("");

  const log = (m) => { const t = new Date().toLocaleTimeString("en-IN"); setLogs(p => [`[${t}] ${m}`, ...p].slice(0, 60)); };

  const saveToken = () => { if (token.trim().length < 20) return; setTokenSaved(true); setShowToken(false); log("✅ Bot token saved successfully."); };

  const toggle = () => {
    if (!tokenSaved) { log("❌ Please save your Bot Token first!"); setShowToken(true); return; }
    if (botStatus === "stopped") {
      setBotStatus("running");
      log("🟢 Bot started! Listening for messages...");
      log(`📋 ${rules.length} auto-reply rules loaded.`);
      log("🤖 AI photo-reading feature: ACTIVE");
    } else { setBotStatus("stopped"); log("🔴 Bot stopped."); }
  };

  const pickImg = (e, setI, setN) => {
    const f = e.target.files[0]; if (!f) return;
    setN(f.name);
    const r = new FileReader();
    r.onload = ev => setI(ev.target.result);
    r.readAsDataURL(f);
  };

  const addRule = () => {
    if (!newTrigger.trim() || !newReply.trim()) return;
    setRules(p => [...p, { id: Date.now(), trigger: newTrigger.toLowerCase().trim(), replyText: newReply.trim(), replyImage: newImg, imageName: newImgName }]);
    log(`➕ New rule added: "${newTrigger}"${newImg ? " (+ image)" : ""}`);
    setNewTrigger(""); setNewReply(""); setNewImg(null); setNewImgName(null);
  };

  const delRule = (id) => { const r = rules.find(r => r.id === id); setRules(p => p.filter(r => r.id !== id)); log(`🗑️ Rule deleted: "${r?.trigger}"`); };

  const startEdit = (r) => { setEditId(r.id); setEditTrig(r.trigger); setEditRep(r.replyText); setEditImg(r.replyImage); setEditImgName(r.imageName); };

  const saveEdit = () => {
    setRules(p => p.map(r => r.id === editId ? { ...r, trigger: editTrig.toLowerCase().trim(), replyText: editRep.trim(), replyImage: editImg, imageName: editImgName } : r));
    log(`✏️ Rule updated: "${editTrig}"`); setEditId(null);
  };

  const simulate = (msg) => {
    if (!msg.trim()) return;
    const rule = rules.find(r => r.trigger === msg.toLowerCase().trim());
    log(`💬 User sent: "${msg}"`);
    if (rule) { log(`🤖 Bot replied: "${rule.replyText.slice(0, 60)}..."`); if (rule.replyImage || rule.imageName) log(`🖼️ Bot also sent: ${rule.imageName || "image"}`); }
    else log(`⚠️ No rule matched for "${msg}"`);
  };

  const analyze = async () => {
    if (!aiB64) return;
    setAiLoading(true); setAiResult(null); log("🤖 AI photo analysis started...");
    try {
      const b64 = aiB64.split(",")[1];
      const mt = aiB64.split(";")[0].split(":")[1];
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 1000,
          messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: mt, data: b64 } }, { type: "text", text: aiPrompt }] }]
        })
      });
      const d = await res.json();
      const txt = d.content?.find(b => b.type === "text")?.text || "No result found.";
      setAiResult(txt); log("✅ AI photo analysis complete!");
    } catch (e) { setAiResult("❌ Error: " + e.message); log("❌ AI analysis failed: " + e.message); }
    setAiLoading(false);
  };

  const handleAiFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    setAiResult(null);
    const r = new FileReader();
    r.onload = ev => { setAiB64(ev.target.result); setAiPhoto(URL.createObjectURL(f)); };
    r.readAsDataURL(f);
  };

  const TB = (id, label) => (
    <button key={id} onClick={() => setTab(id)} style={{ padding: "8px 14px", background: tab === id ? "rgba(0,195,255,0.15)" : "transparent", border: `1px solid ${tab === id ? "rgba(0,195,255,0.5)" : "rgba(255,255,255,0.08)"}`, borderRadius: "8px", color: tab === id ? "#00c3ff" : "#4a7a9b", fontFamily: "'Courier New', monospace", fontSize: "11px", cursor: "pointer", letterSpacing: "1px" }}>
      {label}
    </button>
  );

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #07070e 0%, #0b1520 60%, #07101a 100%)", fontFamily: "'Courier New', monospace", color: "#dde8f5" }}>

      {/* HEADER */}
      <div style={{ background: "rgba(0,180,255,0.04)", borderBottom: "1px solid rgba(0,180,255,0.18)", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ width: "40px", height: "40px", background: "linear-gradient(135deg, #0077bb, #00b8f0)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px" }}>✈️</div>
          <div>
            <div style={{ fontSize: "16px", fontWeight: "bold", color: "#00c3ff", letterSpacing: "3px" }}>TELEGRAM BOT</div>
            <div style={{ fontSize: "9px", color: "#3a6880", letterSpacing: "4px" }}>AUTO-REPLY · IMAGE SEND · AI VISION</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "5px 14px", borderRadius: "20px", background: botStatus === "running" ? "rgba(0,255,120,0.08)" : "rgba(255,50,50,0.08)", border: `1px solid ${botStatus === "running" ? "rgba(0,255,120,0.35)" : "rgba(255,50,50,0.35)"}`, fontSize: "10px", letterSpacing: "2px" }}>
            <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: botStatus === "running" ? "#00ff88" : "#ff4040", boxShadow: botStatus === "running" ? "0 0 7px #00ff88" : "0 0 7px #ff4040", animation: botStatus === "running" ? "pulse 1.5s infinite" : "none" }} />
            {botStatus === "running" ? "LIVE" : "OFFLINE"}
          </div>
          <button onClick={toggle} style={{ padding: "8px 20px", background: botStatus === "running" ? "linear-gradient(135deg,#e03030,#aa0000)" : "linear-gradient(135deg,#00c3ff,#0077cc)", border: "none", borderRadius: "8px", color: "#fff", fontFamily: "'Courier New', monospace", fontSize: "12px", fontWeight: "bold", cursor: "pointer", letterSpacing: "1px" }}>
            {botStatus === "running" ? "⏹ STOP BOT" : "▶ START BOT"}
          </button>
        </div>
      </div>

      <div style={{ padding: "22px", maxWidth: "980px", margin: "0 auto" }}>

        {/* STATS ROW */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "18px" }}>
          {[
            { label: "TOTAL RULES", value: rules.length, color: "#00c3ff", icon: "📋" },
            { label: "IMAGE RULES", value: rules.filter(r => r.replyImage || r.imageName).length, color: "#ffc107", icon: "🖼️" },
            { label: "BOT STATUS", value: botStatus === "running" ? "LIVE" : "OFFLINE", color: botStatus === "running" ? "#00ff88" : "#ff4040", icon: botStatus === "running" ? "🟢" : "🔴" },
          ].map((s, i) => (
            <div key={i} style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,195,255,0.12)", borderRadius: "10px", padding: "14px 18px" }}>
              <div style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "2px", marginBottom: "6px" }}>{s.icon} {s.label}</div>
              <div style={{ fontSize: "22px", fontWeight: "bold", color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* TOKEN BAR */}
        <div style={{ background: "rgba(0,0,0,0.25)", border: `1px solid ${tokenSaved ? "rgba(0,255,120,0.3)" : "rgba(255,190,0,0.3)"}`, borderRadius: "10px", padding: "12px 18px", marginBottom: "14px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "18px" }}>🔑</span>
            <div>
              <div style={{ fontSize: "11px", fontWeight: "bold", color: tokenSaved ? "#00ff88" : "#ffc107", letterSpacing: "1px" }}>{tokenSaved ? "✅ BOT TOKEN SAVED" : "⚠️ BOT TOKEN REQUIRED"}</div>
              <div style={{ fontSize: "10px", color: "#3a6070" }}>{tokenSaved ? `${token.slice(0, 8)}${"•".repeat(10)} — Token active` : "Get your token from @BotFather on Telegram"}</div>
            </div>
          </div>
          <button onClick={() => setShowToken(!showToken)} style={{ padding: "6px 14px", background: "transparent", border: "1px solid rgba(0,195,255,0.35)", borderRadius: "6px", color: "#00c3ff", fontFamily: "'Courier New', monospace", fontSize: "11px", cursor: "pointer" }}>
            {tokenSaved ? "CHANGE TOKEN" : "ENTER TOKEN"}
          </button>
        </div>

        {showToken && (
          <div style={{ background: "rgba(0,0,0,0.35)", border: "1px solid rgba(0,195,255,0.18)", borderRadius: "10px", padding: "14px", marginBottom: "14px" }}>
            <div style={{ fontSize: "10px", color: "#3a6070", marginBottom: "7px", letterSpacing: "1px" }}>PASTE YOUR TELEGRAM BOT TOKEN BELOW</div>
            <div style={{ display: "flex", gap: "8px" }}>
              <input value={token} onChange={e => setToken(e.target.value)} placeholder="1234567890:ABCdefGHIjklMNOpqrSTUvwx..." style={IS} />
              <button onClick={saveToken} style={{ padding: "10px 20px", background: "linear-gradient(135deg,#00c3ff,#0077cc)", border: "none", borderRadius: "8px", color: "#fff", fontFamily: "'Courier New', monospace", fontSize: "12px", fontWeight: "bold", cursor: "pointer", whiteSpace: "nowrap" }}>SAVE</button>
            </div>
          </div>
        )}

        {/* TABS */}
        <div style={{ display: "flex", gap: "5px", marginBottom: "18px", flexWrap: "wrap" }}>
          {TB("rules", `📋 RULES (${rules.length})`)}
          {TB("add", "➕ ADD RULE")}
          {TB("test", "🧪 TEST BOT")}
          {TB("ai", "🤖 AI PHOTO READ")}
          {TB("logs", "📟 LOGS")}
        </div>

        {/* ── RULES TAB ── */}
        {tab === "rules" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {rules.length === 0 && <div style={{ textAlign: "center", padding: "40px", color: "#3a6070", fontSize: "13px" }}>No rules yet. Go to "ADD RULE" to create one.</div>}
            {rules.map(rule => (
              <div key={rule.id} style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,195,255,0.13)", borderRadius: "10px", padding: "15px" }}>
                {editId === rule.id ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
                    <div>
                      <label style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "1px", display: "block", marginBottom: "5px" }}>TRIGGER KEYWORD</label>
                      <input value={editTrig} onChange={e => setEditTrig(e.target.value)} style={IS} />
                    </div>
                    <div>
                      <label style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "1px", display: "block", marginBottom: "5px" }}>BOT REPLY TEXT</label>
                      <textarea value={editRep} onChange={e => setEditRep(e.target.value)} rows={3} style={{ ...IS, resize: "vertical" }} />
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <input ref={editRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => pickImg(e, setEditImg, setEditImgName)} />
                      <button onClick={() => editRef.current.click()} style={{ padding: "7px 14px", background: "rgba(255,193,7,0.1)", border: "1px solid rgba(255,193,7,0.3)", borderRadius: "6px", color: "#ffc107", fontFamily: "'Courier New', monospace", fontSize: "11px", cursor: "pointer" }}>
                        🖼️ {editImgName ? "CHANGE IMAGE" : "ADD IMAGE"}
                      </button>
                      {editImg && <img src={editImg} alt="" style={{ width: "46px", height: "46px", objectFit: "cover", borderRadius: "6px", border: "1px solid rgba(0,195,255,0.3)" }} />}
                      {editImgName && <span style={{ fontSize: "10px", color: "#4a7a9b" }}>{editImgName}</span>}
                      {editImgName && <button onClick={() => { setEditImg(null); setEditImgName(null); }} style={{ fontSize: "10px", color: "#ff6060", background: "transparent", border: "none", cursor: "pointer" }}>✕ Remove</button>}
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button onClick={saveEdit} style={{ padding: "7px 16px", background: "linear-gradient(135deg,#00ee77,#00aa55)", border: "none", borderRadius: "6px", color: "#000", fontFamily: "'Courier New', monospace", fontSize: "11px", fontWeight: "bold", cursor: "pointer" }}>SAVE CHANGES</button>
                      <button onClick={() => setEditId(null)} style={{ padding: "7px 14px", background: "transparent", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "6px", color: "#aaa", fontFamily: "'Courier New', monospace", fontSize: "11px", cursor: "pointer" }}>CANCEL</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "14px" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "1px" }}>TRIGGER:</span>
                        <span style={{ padding: "2px 11px", borderRadius: "4px", background: "rgba(0,195,255,0.1)", border: "1px solid rgba(0,195,255,0.3)", color: "#00c3ff", fontSize: "12px", fontWeight: "bold" }}>"{rule.trigger}"</span>
                        {(rule.replyImage || rule.imageName) && <span style={{ padding: "2px 8px", borderRadius: "4px", background: "rgba(255,193,7,0.1)", border: "1px solid rgba(255,193,7,0.3)", color: "#ffc107", fontSize: "10px" }}>🖼️ SENDS IMAGE</span>}
                      </div>
                      <div style={{ fontSize: "11px", color: "#90a8c0", whiteSpace: "pre-wrap", background: "rgba(255,255,255,0.025)", borderRadius: "6px", padding: "8px 10px", lineHeight: "1.6" }}>{rule.replyText}</div>
                      {rule.replyImage && (
                        <div style={{ marginTop: "8px" }}>
                          <div style={{ fontSize: "10px", color: "#3a6070", marginBottom: "4px" }}>REPLY IMAGE:</div>
                          <img src={rule.replyImage} alt={rule.imageName} style={{ maxWidth: "110px", maxHeight: "70px", objectFit: "cover", borderRadius: "6px", border: "1px solid rgba(0,195,255,0.25)" }} />
                        </div>
                      )}
                      {!rule.replyImage && rule.imageName && <div style={{ fontSize: "10px", color: "#ffc107", marginTop: "5px" }}>📎 Attached: {rule.imageName}</div>}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <button onClick={() => startEdit(rule)} style={{ padding: "6px 12px", background: "rgba(255,193,7,0.1)", border: "1px solid rgba(255,193,7,0.3)", borderRadius: "6px", color: "#ffc107", fontSize: "11px", cursor: "pointer", fontFamily: "'Courier New', monospace" }}>✏️ EDIT</button>
                      <button onClick={() => delRule(rule.id)} style={{ padding: "6px 12px", background: "rgba(255,50,50,0.1)", border: "1px solid rgba(255,50,50,0.3)", borderRadius: "6px", color: "#ff6060", fontSize: "11px", cursor: "pointer", fontFamily: "'Courier New', monospace" }}>🗑️ DEL</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── ADD RULE TAB ── */}
        {tab === "add" && (
          <div style={{ background: "rgba(0,0,0,0.28)", border: "1px solid rgba(0,195,255,0.13)", borderRadius: "12px", padding: "24px" }}>
            <div style={{ fontSize: "14px", color: "#00c3ff", letterSpacing: "2px", marginBottom: "20px" }}>➕ CREATE NEW AUTO-REPLY RULE</div>

            <div style={{ marginBottom: "14px" }}>
              <label style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "2px", display: "block", marginBottom: "6px" }}>TRIGGER KEYWORD <span style={{ color: "#ff6060" }}>*</span></label>
              <input value={newTrigger} onChange={e => setNewTrigger(e.target.value)} placeholder='e.g.  "hi"  "plan a"  "price"  "help"' style={IS} />
              <div style={{ fontSize: "10px", color: "#2a4a5a", marginTop: "4px" }}>When user sends this word/phrase → bot will reply automatically</div>
            </div>

            <div style={{ marginBottom: "14px" }}>
              <label style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "2px", display: "block", marginBottom: "6px" }}>BOT REPLY TEXT <span style={{ color: "#ff6060" }}>*</span></label>
              <textarea value={newReply} onChange={e => setNewReply(e.target.value)} rows={5} placeholder={"Type the bot's reply here...\n\nTelegram formatting works:\n*bold*  _italic_  emojis ✅"} style={{ ...IS, resize: "vertical", lineHeight: "1.6" }} />
            </div>

            <div style={{ marginBottom: "22px" }}>
              <label style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "2px", display: "block", marginBottom: "8px" }}>ATTACH IMAGE / QR CODE <span style={{ color: "#3a6070" }}>(optional)</span></label>
              <input ref={addRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => pickImg(e, setNewImg, setNewImgName)} />
              <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
                <button onClick={() => addRef.current.click()} style={{ padding: "11px 20px", background: "rgba(255,193,7,0.07)", border: "2px dashed rgba(255,193,7,0.35)", borderRadius: "8px", color: "#ffc107", fontFamily: "'Courier New', monospace", fontSize: "12px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                  📷 UPLOAD IMAGE / QR CODE
                </button>
                {newImg && (
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <img src={newImg} alt="" style={{ width: "58px", height: "58px", objectFit: "cover", borderRadius: "8px", border: "1px solid rgba(0,195,255,0.3)" }} />
                    <div>
                      <div style={{ fontSize: "11px", color: "#00ff88", marginBottom: "3px" }}>✅ {newImgName}</div>
                      <button onClick={() => { setNewImg(null); setNewImgName(null); }} style={{ fontSize: "10px", color: "#ff6060", background: "transparent", border: "none", cursor: "pointer", padding: "0" }}>✕ Remove</button>
                    </div>
                  </div>
                )}
              </div>
              {newImg && newTrigger && (
                <div style={{ marginTop: "10px", padding: "9px 12px", background: "rgba(0,255,120,0.04)", border: "1px solid rgba(0,255,120,0.18)", borderRadius: "6px", fontSize: "11px", color: "#3a8a5a" }}>
                  ✅ When user types "{newTrigger}" → bot sends text reply + this image
                </div>
              )}
            </div>

            <button onClick={addRule} disabled={!newTrigger.trim() || !newReply.trim()} style={{ padding: "12px 28px", background: !newTrigger.trim() || !newReply.trim() ? "rgba(0,195,255,0.2)" : "linear-gradient(135deg,#00c3ff,#0077cc)", border: "none", borderRadius: "8px", color: "#fff", fontFamily: "'Courier New', monospace", fontSize: "13px", fontWeight: "bold", cursor: !newTrigger.trim() || !newReply.trim() ? "not-allowed" : "pointer", letterSpacing: "1px" }}>
              ➕ ADD RULE
            </button>
          </div>
        )}

        {/* ── TEST TAB ── */}
        {tab === "test" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ background: "rgba(0,0,0,0.28)", border: "1px solid rgba(0,195,255,0.13)", borderRadius: "12px", padding: "20px" }}>
              <div style={{ fontSize: "11px", color: "#3a6070", letterSpacing: "2px", marginBottom: "14px" }}>QUICK TEST — Click a trigger to simulate:</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {rules.map(rule => (
                  <button key={rule.id} onClick={() => { simulate(rule.trigger); setTab("logs"); }} style={{ padding: "8px 16px", background: "rgba(0,195,255,0.08)", border: "1px solid rgba(0,195,255,0.25)", borderRadius: "20px", color: "#00c3ff", fontFamily: "'Courier New', monospace", fontSize: "12px", cursor: "pointer" }}>
                    "{rule.trigger}" {rule.replyImage || rule.imageName ? "🖼️" : ""}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ background: "rgba(0,0,0,0.28)", border: "1px solid rgba(0,195,255,0.13)", borderRadius: "12px", padding: "20px" }}>
              <div style={{ fontSize: "11px", color: "#3a6070", letterSpacing: "2px", marginBottom: "10px" }}>CUSTOM MESSAGE TEST:</div>
              <div style={{ display: "flex", gap: "10px" }}>
                <input value={testInput} onChange={e => setTestInput(e.target.value)} placeholder="Type any message to test..." style={{ ...IS }} onKeyDown={e => { if (e.key === "Enter") { simulate(testInput); setTab("logs"); setTestInput(""); } }} />
                <button onClick={() => { simulate(testInput); setTab("logs"); setTestInput(""); }} style={{ padding: "10px 20px", background: "linear-gradient(135deg,#00c3ff,#0077cc)", border: "none", borderRadius: "8px", color: "#fff", fontFamily: "'Courier New', monospace", fontSize: "12px", cursor: "pointer", whiteSpace: "nowrap" }}>SEND</button>
              </div>
            </div>
          </div>
        )}

        {/* ── AI PHOTO READ TAB ── */}
        {tab === "ai" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ padding: "14px 18px", background: "rgba(110,30,220,0.08)", border: "1px solid rgba(110,30,220,0.28)", borderRadius: "10px", fontSize: "12px", color: "#b07cf8", lineHeight: "1.7" }}>
              <div style={{ fontWeight: "bold", letterSpacing: "1px", marginBottom: "4px" }}>🤖 AI PHOTO READING FEATURE</div>
              <div>When a user sends a photo to your bot → the bot reads all text inside that photo using AI and sends an automatic reply.</div>
              <div style={{ color: "#7050b0", fontSize: "11px", marginTop: "3px" }}>Test below: upload any photo and see what the AI reads.</div>
            </div>

            <div style={{ background: "rgba(0,0,0,0.28)", border: "1px solid rgba(0,195,255,0.13)", borderRadius: "12px", padding: "18px" }}>
              <label style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "2px", display: "block", marginBottom: "7px" }}>AI INSTRUCTION — What should the bot do with the photo?</label>
              <textarea value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} rows={2} style={{ ...IS, resize: "vertical" }} />
            </div>

            <div style={{ background: "rgba(0,0,0,0.28)", border: "1px solid rgba(0,195,255,0.13)", borderRadius: "12px", padding: "20px" }}>
              <label style={{ fontSize: "10px", color: "#3a6070", letterSpacing: "2px", display: "block", marginBottom: "12px" }}>UPLOAD PHOTO TO TEST</label>
              <input ref={aiRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleAiFile} />
              {!aiPhoto ? (
                <div onClick={() => aiRef.current.click()} style={{ border: "2px dashed rgba(110,30,220,0.35)", borderRadius: "10px", padding: "40px", textAlign: "center", cursor: "pointer", color: "#6040a0", transition: "all 0.2s" }}>
                  <div style={{ fontSize: "32px", marginBottom: "8px" }}>📸</div>
                  <div style={{ fontSize: "13px" }}>Click to upload a photo</div>
                  <div style={{ fontSize: "10px", marginTop: "4px", color: "#402870" }}>JPG, PNG, WebP supported</div>
                </div>
              ) : (
                <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", alignItems: "flex-start" }}>
                  <div style={{ position: "relative" }}>
                    <img src={aiPhoto} alt="" style={{ maxWidth: "190px", maxHeight: "190px", objectFit: "contain", borderRadius: "10px", border: "1px solid rgba(110,30,220,0.35)" }} />
                    <button onClick={() => { setAiPhoto(null); setAiB64(null); setAiResult(null); }} style={{ position: "absolute", top: "-8px", right: "-8px", width: "22px", height: "22px", borderRadius: "50%", background: "#e03030", border: "none", color: "#fff", fontSize: "11px", cursor: "pointer" }}>✕</button>
                  </div>
                  <div style={{ flex: 1, minWidth: "160px" }}>
                    <button onClick={analyze} disabled={aiLoading} style={{ padding: "12px 22px", background: aiLoading ? "rgba(110,30,220,0.25)" : "linear-gradient(135deg,#8a22e0,#5a10b0)", border: "none", borderRadius: "8px", color: "#fff", fontFamily: "'Courier New', monospace", fontSize: "12px", fontWeight: "bold", cursor: aiLoading ? "wait" : "pointer", width: "100%", marginBottom: "10px", letterSpacing: "1px" }}>
                      {aiLoading ? "⏳ ANALYZING PHOTO..." : "🤖 ANALYZE WITH AI"}
                    </button>
                    {aiLoading && <div style={{ textAlign: "center", color: "#9060d0", fontSize: "11px" }}>AI is reading your photo...</div>}
                  </div>
                </div>
              )}
            </div>

            {aiResult && (
              <div style={{ background: "rgba(0,0,0,0.35)", border: "1px solid rgba(0,255,100,0.28)", borderRadius: "12px", padding: "20px" }}>
                <div style={{ fontSize: "10px", color: "#00ff88", letterSpacing: "2px", marginBottom: "10px" }}>🤖 AI GENERATED REPLY:</div>
                <div style={{ fontSize: "13px", color: "#b8d8b8", lineHeight: "1.7", whiteSpace: "pre-wrap", background: "rgba(0,255,100,0.025)", borderRadius: "7px", padding: "13px" }}>{aiResult}</div>
                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                  <button onClick={() => { navigator.clipboard.writeText(aiResult); log("📋 AI reply copied to clipboard!"); }} style={{ padding: "7px 14px", background: "transparent", border: "1px solid rgba(0,255,100,0.28)", borderRadius: "6px", color: "#00ff88", fontFamily: "'Courier New', monospace", fontSize: "11px", cursor: "pointer" }}>📋 COPY REPLY</button>
                  <button onClick={() => { setAiPhoto(null); setAiB64(null); setAiResult(null); }} style={{ padding: "7px 14px", background: "transparent", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", color: "#888", fontFamily: "'Courier New', monospace", fontSize: "11px", cursor: "pointer" }}>🔄 TRY ANOTHER PHOTO</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── LOGS TAB ── */}
        {tab === "logs" && (
          <div style={{ background: "rgba(0,0,0,0.45)", border: "1px solid rgba(0,195,255,0.13)", borderRadius: "12px", padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <span style={{ color: "#3a6070", letterSpacing: "2px", fontSize: "11px" }}>ACTIVITY LOGS</span>
              <button onClick={() => setLogs(["Logs cleared."])} style={{ padding: "4px 12px", background: "transparent", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "4px", color: "#3a6070", fontSize: "10px", cursor: "pointer", fontFamily: "'Courier New', monospace" }}>CLEAR ALL</button>
            </div>
            <div style={{ maxHeight: "400px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "3px" }}>
              {logs.map((l, i) => (
                <div key={i} style={{ padding: "5px 9px", borderRadius: "4px", background: i === 0 ? "rgba(0,195,255,0.04)" : "transparent", color: l.includes("❌") ? "#ff6060" : l.includes("🟢") || l.includes("✅") ? "#00ee88" : l.includes("🤖") || l.includes("⏳") ? "#b07cf8" : l.includes("💬") ? "#ffc107" : "#6a8aa8", borderLeft: i === 0 ? "2px solid rgba(0,195,255,0.35)" : "2px solid transparent", fontSize: "11px" }}>
                  {l}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETUP GUIDE */}
        <div style={{ marginTop: "22px", padding: "14px 18px", background: "rgba(255,193,7,0.03)", border: "1px solid rgba(255,193,7,0.12)", borderRadius: "10px", fontSize: "11px", color: "#6a5828", lineHeight: "2" }}>
          <div style={{ color: "#ffc107", fontWeight: "bold", marginBottom: "4px", letterSpacing: "1px" }}>📌 SETUP GUIDE</div>
          <div>1. Open Telegram → search <strong style={{ color: "#aaa" }}>@BotFather</strong> → type <strong style={{ color: "#aaa" }}>/newbot</strong> → get your token</div>
          <div>2. Paste the token above and click <strong style={{ color: "#aaa" }}>SAVE</strong></div>
          <div>3. Add your auto-reply rules with optional QR / image attachments</div>
          <div>4. Use <strong style={{ color: "#aaa" }}>AI Photo Read</strong> tab to test image reading</div>
          <div>5. Need 24×7 live deployment? Ask for the Python bot script!</div>
        </div>
      </div>

      <style>{`
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.35}}
        button:hover{opacity:.82}
        input::placeholder,textarea::placeholder{color:#1a3a4a}
        ::-webkit-scrollbar{width:3px}
        ::-webkit-scrollbar-thumb{background:rgba(0,195,255,0.18);border-radius:2px}
      `}</style>
    </div>
  );
}
