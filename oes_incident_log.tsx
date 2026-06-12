import { useState, useEffect } from "react";

const STATUSES = [
  { value: "Unchanged", color: "#e8f5e9", text: "#2e7d32", border: "#a5d6a7" },
  { value: "Stable",    color: "#e8f5e9", text: "#2e7d32", border: "#a5d6a7" },
  { value: "Impacted",  color: "#fff8e1", text: "#f57f17", border: "#ffe082" },
  { value: "Disrupted", color: "#ffebee", text: "#c62828", border: "#ef9a9a" },
  { value: "Unknown",   color: "#f5f5f5", text: "#555",    border: "#ccc"    },
];

const statusStyle = (val) => STATUSES.find(s => s.value === val) || STATUSES[4];

const LIFELINES = [
  { id: "safety",    label: "Safety & Security",       subs: ["Law Enforcement - Security","Fire Service","Search and Rescue","Government Service","Community Safety"] },
  { id: "food",      label: "Food, Hydration, Shelter", subs: ["Food","Hydration","Shelter","Agriculture"] },
  { id: "health",    label: "Health and Medical",       subs: ["Medical Care","Public Health","Patient Movement","Medical Supply Chain","Fatality Management"] },
  { id: "energy",    label: "Energy (Power & Fuel)",    subs: ["Power Grid","Fuel"] },
  { id: "comms",     label: "Communications",           subs: ["Infrastructure","Responder Communications","Alerts, Warnings, and Messages","Finance","911 and Dispatch"] },
  { id: "transport", label: "Transportation",           subs: ["Highway - Roadway - Motor Vehicle","Mass Transit","Railway","Aviation","Maritime"] },
  { id: "hazmat",    label: "Hazardous Materials",      subs: ["Facilities","HAZMAT, Pollutants, Contaminants"] },
  { id: "water",     label: "Water Systems",            subs: ["Potable Water Infrastructure","Wastewater Management"] },
];

const STORAGE_KEY = "humco_form309_v2";
const GREEN = "#1a4a2e";
const ACCENT = "#2e7d32";
const CUI_RED = "#c62828";

const blankLifelines = () => Object.fromEntries(LIFELINES.map(l => [
  l.id, { overall: "Unchanged", overallNotes: "", subs: Object.fromEntries(l.subs.map(s => [s, { status: "Unchanged", notes: "" }])) }
]));

const blankForm = () => ({ incidentName: "", location: "Humboldt County, California - County-Wide (All locations)", reviewedBy: "", compiledBy: "", overview: "", lifelines: blankLifelines() });

const calcOverall = (subs) => {
  const vals = Object.values(subs).map(s => s.status);
  if (vals.some(v => v === "Disrupted")) return "Disrupted";
  const impacted = vals.filter(v => v === "Impacted").length;
  if (impacted / vals.length >= 0.51) return "Disrupted";
  if (impacted > 0) return "Impacted";
  if (vals.every(v => v === "Unchanged")) return "Unchanged";
  return "Stable";
};

const nowStr = () => {
  const d = new Date();
  return `${d.getMonth()+1}/${d.getDate()}/${d.getFullYear()} at ${d.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}`;
};

const StatusPill = ({ val, onChange, small }) => (
  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
    {STATUSES.map(s => {
      const active = val === s.value;
      return (
        <button key={s.value} onClick={() => onChange(s.value)} style={{
          fontSize: small ? 10 : 11, padding: small ? "2px 7px" : "3px 10px",
          borderRadius: 4, cursor: "pointer",
          border: `1px solid ${active ? s.border : "var(--color-border-tertiary)"}`,
          background: active ? s.color : "transparent",
          color: active ? s.text : "var(--color-text-secondary)",
          fontWeight: active ? 500 : 400
        }}>{s.value}</button>
      );
    })}
  </div>
);

// ── Lifeline icon circle ──
const LL_ICONS = {
  safety:    { paths: ["M12 1L3 5v6c0 5.25 3.75 10.15 9 11.35C17.25 21.15 21 16.25 21 11V5L12 1z"], viewBox: "0 0 24 24" },
  food: { viewBox: "0 0 24 24", component: (color) => (
    <g fill={color}>
      <polygon points="2,11 12,2 22,11 20,11 20,13 18,13 18,11 6,11 6,13 4,13 4,11" />
      <rect x="3" y="12" width="2" height="10"/>
      <rect x="19" y="12" width="2" height="10"/>
      <rect x="3" y="20" width="18" height="2"/>
      <path d="M10 14 C10 14 7 17.5 7 19.5 C7 21.4 8.3 23 10 23 C11.7 23 13 21.4 13 19.5 C13 17.5 10 14 10 14Z"/>
      <path d="M15.2 13v2.5h-.3v2h.3V23h1.6v-5.5h.3v-2h-.3V13z"/>
      <rect x="15.2" y="13" width=".4" height="2.5"/>
      <rect x="16.8" y="13" width=".4" height="2.5"/>
      <path d="M18.5 13 C18.5 13 20.5 14.5 20.5 16.5 L20.5 23 L19.2 23 L19.2 13 Z"/>
    </g>
  )},
  health:    { paths: ["M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14l-5-5 1.41-1.41L12 14.17l7.59-7.59L21 8l-9 9z","M13 9h-2V7h2v2zm0 4h-2v-6h2v6z"], viewBox: "0 0 24 24" },
  energy:    { paths: ["M7 2v11h3v9l7-12h-4l4-8z"], viewBox: "0 0 24 24" },
  comms:     { paths: ["M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z"], viewBox: "0 0 24 24" },
  transport: { paths: ["M20 8H4V6h16v2zm-2-6H6L4 6h16l-2-4zM4 18h16v2H4v-2zm16-8H4v8h16v-8zM9 14H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2z"], viewBox: "0 0 24 24" },
  hazmat:    { paths: ["M12 2L1 21h22L12 2zm0 3.5L20.5 19h-17L12 5.5zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z"], viewBox: "0 0 24 24" },
  water:     { paths: ["M12 2c-5.33 4.55-8 8.48-8 11.8 0 4.98 3.8 8.2 8 8.2s8-3.22 8-8.2c0-3.32-2.67-7.25-8-11.8z"], viewBox: "0 0 24 24" },
};

const STATUS_BORDER = {
  Unchanged: "#1a4a8a",
  Stable:    "#1a4a8a",
  Impacted:  "#f57f17",
  Disrupted: "#c62828",
  Unknown:   "#888",
};

const LLIcon = ({ llId, label, status, size = 56 }) => {
  const s = statusStyle(status);
  const borderColor = STATUS_BORDER[status] || "#1a4a8a";
  const icon = LL_ICONS[llId];
  const shortLabel = label.replace("(Power & Fuel)", "(Power & Fuel)");
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
      <div style={{
        width: size, height: size, borderRadius: "50%",
        border: `3px solid ${borderColor}`,
        background: "#fff",
        display: "flex", alignItems: "center", justifyContent: "center",
        boxSizing: "border-box", flexShrink: 0,
        boxShadow: `0 0 0 2px ${borderColor}33`
      }}>
        {icon && (
          <svg viewBox={icon.viewBox} width={size * 0.52} height={size * 0.52} fill={borderColor}>
            {icon.component ? icon.component(borderColor) : icon.paths.map((p, i) => <path key={i} d={p} />)}
          </svg>
        )}
      </div>
      <div style={{ fontSize: 9, color: "var(--color-text-primary)", textAlign: "center", lineHeight: 1.25, maxWidth: size + 10, fontWeight: 500 }}>{shortLabel}</div>
      <div style={{ fontSize: 9, fontWeight: 600, color: s.text, background: s.color, padding: "1px 6px", borderRadius: 3 }}>{status}</div>
    </div>
  );
};

export default function App() {
  const [records, setRecords]     = useState([]);
  const [view, setView]           = useState("list");
  const [form, setForm]           = useState(blankForm());
  const [editId, setEditId]       = useState(null);
  const [detailId, setDetailId]   = useState(null);
  const [loaded, setLoaded]       = useState(false);
  const [expandedLL, setExpandedLL] = useState({});

  useEffect(() => {
    (async () => {
      try { const r = await window.storage.get(STORAGE_KEY); if (r?.value) setRecords(JSON.parse(r.value)); } catch {}
      setLoaded(true);
    })();
  }, []);

  const persist = async (updated) => { setRecords(updated); try { await window.storage.set(STORAGE_KEY, JSON.stringify(updated)); } catch {} };

  const openNew    = () => { setForm(blankForm()); setEditId(null); setExpandedLL({}); setView("form"); };
  const openEdit   = (r) => { setForm(JSON.parse(JSON.stringify(r))); setEditId(r.id); setExpandedLL({}); setView("form"); };
  const openDetail = (r) => { setDetailId(r.id); setView("detail"); };
  const deleteRec  = async (id) => { await persist(records.filter(r => r.id !== id)); setView("list"); };
  const toggleLL   = (id) => setExpandedLL(e => ({ ...e, [id]: !e[id] }));

  const setLL  = (llId, field, val) => setForm(f => ({ ...f, lifelines: { ...f.lifelines, [llId]: { ...f.lifelines[llId], [field]: val } } }));
  const setSub = (llId, sub, field, val) => setForm(f => {
    const updatedSubs = { ...f.lifelines[llId].subs, [sub]: { ...f.lifelines[llId].subs[sub], [field]: val } };
    const newOverall  = field === "status" ? calcOverall(updatedSubs) : f.lifelines[llId].overall;
    return { ...f, lifelines: { ...f.lifelines, [llId]: { ...f.lifelines[llId], overall: newOverall, subs: updatedSubs } } };
  });

  const submit = async () => {
    if (!form.incidentName.trim()) return;
    const rec = { ...form, id: editId || Date.now().toString(), updatedAt: nowStr() };
    await persist(editId ? records.map(r => r.id === editId ? rec : r) : [rec, ...records]);
    setView("list"); setEditId(null);
  };

  if (!loaded) return <div style={{ padding: "2rem", color: "var(--color-text-secondary)", fontSize: 13 }}>Loading…</div>;

  // ── CUI Banner ──
  const CUIHeader = ({ full }) => (
    <div style={{ background: GREEN, borderRadius: "var(--border-radius-lg)", padding: "12px 16px", marginBottom: 14 }}>
      <div style={{ fontSize: 10, color: "#ef9a9a", fontWeight: 500, marginBottom: 3 }}>***CONTROLLED UNCLASSIFIED INFORMATION (CUI)//EMERGENCY MANAGEMENT (EMGT)*** Form-309</div>
      <div style={{ fontSize: 12, color: "#c8e6c9" }}>Humboldt County Office of Emergency Services | Humboldt County Sheriff's Office</div>
      {full && <div style={{ fontSize: 11, color: "#c8e6c9", marginTop: 1 }}>826 4th Street, Eureka, CA 95501 &nbsp;|&nbsp; 707-268-2500 &nbsp;|&nbsp; oes@co.humboldt.ca.us</div>}
      <div style={{ fontSize: 16, color: "#fff", fontWeight: 500, marginTop: 4 }}>Rapid Community Lifelines Assessment</div>
    </div>
  );

  // ══════════════ LIST ══════════════
  if (view === "list") return (
    <div style={{ padding: "1rem 0" }}>
      <CUIHeader />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{records.length} assessment{records.length !== 1 ? "s" : ""} on file</span>
        <button onClick={openNew} style={{ fontSize: 13, padding: "6px 14px" }}>+ New assessment</button>
      </div>
      {records.length === 0
        ? <div style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--color-text-secondary)", fontSize: 13 }}>No assessments logged. Create the first Form-309 entry.</div>
        : <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {records.map(rec => {
              const disrupted = LIFELINES.filter(l => rec.lifelines[l.id]?.overall === "Disrupted").length;
              const impacted  = LIFELINES.filter(l => rec.lifelines[l.id]?.overall === "Impacted").length;
              return (
                <div key={rec.id} onClick={() => openDetail(rec)} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "12px 16px", cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 3 }}>{rec.incidentName || "Untitled Assessment"}</div>
                      <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{rec.location}</div>
                      <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 3 }}>Updated: {rec.updatedAt}</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
                      {disrupted > 0 && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: "#ffebee", color: "#c62828" }}>{disrupted} disrupted</span>}
                      {impacted  > 0 && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: "#fff8e1", color: "#f57f17" }}>{impacted} impacted</span>}
                      {disrupted === 0 && impacted === 0 && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: "#e8f5e9", color: "#2e7d32" }}>All stable</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
      }
    </div>
  );

  // ══════════════ DETAIL ══════════════
  if (view === "detail") {
    const rec = records.find(r => r.id === detailId);
    if (!rec) { setView("list"); return null; }
    return (
      <div style={{ padding: "1rem 0" }}>
        <CUIHeader full />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <div style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{rec.location} &nbsp;|&nbsp; Update: {rec.updatedAt}</div>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button onClick={() => setView("list")} style={{ fontSize: 13, padding: "5px 12px" }}>← Back</button>
          <button onClick={() => openEdit(rec)}   style={{ fontSize: 13, padding: "5px 12px" }}>Edit</button>
          <button onClick={() => deleteRec(rec.id)} style={{ fontSize: 13, padding: "5px 12px", color: "var(--color-text-danger)", borderColor: "var(--color-border-danger)" }}>Delete</button>
        </div>

        {/* Incident name */}
        <div style={{ fontSize: 20, color: rec.incidentName ? "var(--color-text-primary)" : "var(--color-text-secondary)", marginBottom: 16 }}>
          {rec.incidentName || <em>Enter incident name here.</em>}
        </div>

        {/* Lifeline icon summary row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 8, marginBottom: 20 }}>
          {LIFELINES.map(l => (
            <LLIcon key={l.id} llId={l.id} label={l.label} status={rec.lifelines[l.id]?.overall || "Unchanged"} size={56} />
          ))}
        </div>

        {/* Incident overview */}
        <div style={{ border: "1px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", marginBottom: 20 }}>
          <div style={{ background: "#f0f0f0", borderBottom: "1px solid var(--color-border-tertiary)", padding: "8px 12px", fontSize: 13, fontWeight: 500 }}>
            Incident Overview — <span style={{ textDecoration: "underline", fontWeight: 400 }}>Most Pressing Concerns</span>
          </div>
          <div style={{ padding: 12, fontSize: 13, minHeight: 60, whiteSpace: "pre-wrap", color: rec.overview ? "var(--color-text-primary)" : "var(--color-text-secondary)" }}>
            {rec.overview || "No details provided."}
          </div>
        </div>

        {/* Lifeline tables */}
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>Current Community Lifeline Assessment</div>
        {LIFELINES.map(l => {
          const ll = rec.lifelines[l.id];
          const os = statusStyle(ll?.overall || "Unchanged");
          return (
            <div key={l.id} style={{ border: "1px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", marginBottom: 14, overflow: "hidden" }}>
              {/* Section header */}
              <div style={{ background: ACCENT, padding: "8px 12px" }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#fff" }}>{l.label}</span>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, tableLayout: "fixed" }}>
                <colgroup>
                  <col style={{ width: 52 }} />
                  <col style={{ width: 180 }} />
                  <col />
                </colgroup>
                <tbody>
                  {/* Overall row */}
                  <tr style={{ borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                    <td style={{ padding: "10px 8px", textAlign: "center", verticalAlign: "middle" }}>
                      <LLIcon llId={l.id} label={l.label} status={ll?.overall || "Unchanged"} size={40} />
                    </td>
                    <td style={{ padding: "10px 8px", verticalAlign: "top" }}>
                      <div style={{ fontWeight: 500 }}>Overall</div>
                      <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 2 }}>{l.label}</div>
                    </td>
                    <td style={{ padding: "10px 8px", verticalAlign: "top" }}>
                      <span style={{ display: "inline-block", padding: "2px 10px", borderRadius: 4, background: os.color, color: os.text, fontSize: 12, marginBottom: 4 }}>
                        Lifeline is {ll?.overall || "Unchanged"}.
                      </span>
                      <div style={{ color: ll?.overallNotes ? "var(--color-text-primary)" : "var(--color-text-secondary)" }}>
                        {ll?.overallNotes || "No details provided."}
                      </div>
                    </td>
                  </tr>
                  {/* Sub-component rows */}
                  {l.subs.map((sub, i) => {
                    const sb = ll?.subs?.[sub];
                    const ss = statusStyle(sb?.status || "Unchanged");
                    return (
                      <tr key={sub} style={{ borderBottom: i < l.subs.length - 1 ? "0.5px solid var(--color-border-tertiary)" : "none" }}>
                        <td style={{ padding: "8px", textAlign: "center", verticalAlign: "middle" }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", border: `1.5px solid ${ACCENT}`, margin: "0 auto", background: ss.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <div style={{ fontSize: 7, fontWeight: 600, color: ss.text, textAlign: "center", lineHeight: 1.1, padding: 2 }}>
                              {sub.split(" ").slice(0,2).join(" ")}
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "8px", verticalAlign: "top" }}>
                          <div style={{ color: "var(--color-text-primary)" }}>{sub}</div>
                          <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 2 }}>{l.label}</div>
                        </td>
                        <td style={{ padding: "8px", verticalAlign: "top" }}>
                          <span style={{ display: "inline-block", padding: "1px 8px", borderRadius: 4, background: ss.color, color: ss.text, fontSize: 11, marginBottom: 3 }}>
                            {sb?.status || "Unchanged"}
                          </span>
                          <div style={{ color: sb?.notes ? "var(--color-text-primary)" : "var(--color-text-secondary)" }}>
                            {sb?.notes || "No details provided."}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}

        {/* Footer */}
        <div style={{ marginTop: 16, fontSize: 12, color: "var(--color-text-secondary)" }}>
          Reviewed by: <strong>{rec.reviewedBy || "Name of Reviewer"}</strong> &nbsp; Compiled by: <strong>{rec.compiledBy || "Name of the person filling out this form"}</strong>
        </div>
        <div style={{ marginTop: 6, fontSize: 10, color: CUI_RED, fontWeight: 500 }}>
          ***CONTROLLED UNCLASSIFIED INFORMATION (CUI)//EMERGENCY MANAGEMENT (EMGT)*** &nbsp; Form-309_v.1.1_3/24
        </div>
      </div>
    );
  }

  // ══════════════ FORM ══════════════
  return (
    <div style={{ padding: "1rem 0" }}>
      <CUIHeader />
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <button onClick={() => { setView("list"); setEditId(null); }} style={{ fontSize: 13, padding: "5px 12px" }}>← Cancel</button>
        <span style={{ fontSize: 15, fontWeight: 500, alignSelf: "center" }}>{editId ? "Edit assessment" : "New assessment"}</span>
      </div>

      {/* Header fields */}
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>Assessment header</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 3 }}>Incident name *</label>
            <input value={form.incidentName} onChange={e => setForm(f => ({...f, incidentName: e.target.value}))} placeholder="Enter incident name here." style={{ width: "100%", boxSizing: "border-box" }} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 3 }}>Location / jurisdiction</label>
            <input value={form.location} onChange={e => setForm(f => ({...f, location: e.target.value}))} style={{ width: "100%", boxSizing: "border-box" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 3 }}>Reviewed by</label>
              <input value={form.reviewedBy} onChange={e => setForm(f => ({...f, reviewedBy: e.target.value}))} placeholder="Name of reviewer" style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 3 }}>Compiled by</label>
              <input value={form.compiledBy} onChange={e => setForm(f => ({...f, compiledBy: e.target.value}))} placeholder="Name of compiler" style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Incident overview */}
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Incident overview — most pressing concerns</div>
        <textarea value={form.overview} onChange={e => setForm(f => ({...f, overview: e.target.value}))}
          placeholder="No details provided." rows={4}
          style={{ width: "100%", boxSizing: "border-box", resize: "vertical", fontFamily: "var(--font-sans)", fontSize: 13 }} />
      </div>

      {/* Live lifeline summary row */}
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>Lifeline status summary</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 8 }}>
          {LIFELINES.map(l => (
            <LLIcon key={l.id} llId={l.id} label={l.label} status={form.lifelines[l.id]?.overall || "Unchanged"} size={52} />
          ))}
        </div>
      </div>

      {/* Lifeline sections */}
      <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 10 }}>Community lifeline assessment</div>
      {LIFELINES.map(l => {
        const ll = form.lifelines[l.id];
        const expanded = expandedLL[l.id];
        const os = statusStyle(ll.overall);
        return (
          <div key={l.id} style={{ border: "1px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", marginBottom: 10, overflow: "hidden" }}>
            <div style={{ background: ACCENT, padding: "7px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => toggleLL(l.id)}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#fff" }}>{l.label}</span>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: os.color, color: os.text, fontWeight: 500 }}>{ll.overall}</span>
              </div>
              <span style={{ fontSize: 11, color: "#c8e6c9" }}>{expanded ? "▲" : "▼"}</span>
            </div>

            {/* Overall notes */}
            <div style={{ padding: "12px 14px", borderBottom: expanded ? "0.5px solid var(--color-border-tertiary)" : "none" }}>
              <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 6 }}>Overall status (auto-calculated) — notes</div>
              <textarea value={ll.overallNotes} onChange={e => setLL(l.id, "overallNotes", e.target.value)}
                placeholder="No details provided." rows={2}
                style={{ width: "100%", boxSizing: "border-box", fontSize: 12, resize: "vertical", fontFamily: "var(--font-sans)" }} />
            </div>

            {/* Sub-components */}
            {expanded && l.subs.map((sub, i) => {
              const sb = ll.subs[sub];
              const ss = statusStyle(sb.status);
              return (
                <div key={sub} style={{ padding: "10px 14px", borderBottom: i < l.subs.length - 1 ? "0.5px solid var(--color-border-tertiary)" : "none", background: "var(--color-background-secondary)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <div style={{ width: 28, height: 28, borderRadius: "50%", border: `1.5px solid ${ACCENT}`, background: ss.color, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <div style={{ fontSize: 6, fontWeight: 600, color: ss.text, textAlign: "center", lineHeight: 1.1, padding: 2 }}>{sub.split(" ").slice(0,2).join(" ")}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>{sub}</div>
                      <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>{l.label}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
                    <div style={{ minWidth: 240 }}>
                      <StatusPill val={sb.status} onChange={v => setSub(l.id, sub, "status", v)} small />
                    </div>
                    <div style={{ flex: 1, minWidth: 160 }}>
                      <textarea value={sb.notes} onChange={e => setSub(l.id, sub, "notes", e.target.value)}
                        placeholder="No details provided." rows={2}
                        style={{ width: "100%", boxSizing: "border-box", fontSize: 12, resize: "vertical", fontFamily: "var(--font-sans)" }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}

      <button onClick={submit} style={{ width: "100%", fontSize: 14, padding: "11px 0", fontWeight: 500, marginTop: 8 }}>
        {editId ? "Save changes" : "Save assessment"}
      </button>
      <div style={{ fontSize: 10, color: CUI_RED, fontWeight: 500, textAlign: "center", marginTop: 10 }}>
        ***CONTROLLED UNCLASSIFIED INFORMATION (CUI)//EMERGENCY MANAGEMENT (EMGT)*** &nbsp; Form-309_v.1.1_3/24
      </div>
    </div>
  );
}
