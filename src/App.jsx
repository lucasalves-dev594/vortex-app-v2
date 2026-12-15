import { useState, useEffect, useRef, useCallback } from "react";
import { api, login, signup, getToken, setToken, setOnUnauthorized } from "./api.js";

const C = {
  bg:       "#080808",
  surface:  "#101010",
  card:     "#141414",
  cardHigh: "#1A1A1A",
  gold:     "#C9A84C",
  goldSoft: "#E2C97E",
  goldGlow: "#C9A84C18",
  goldBorder:"#C9A84C33",
  white:    "#F5F0E8",
  muted:    "#5A5650",
  border:   "#222222",
  green:    "#4CAF7D",
  red:      "#C0392B",
};

const tiers = [
  { name: "Bronze",   min: 0,       color: "#A66A4C", glow: "#A66A4C22", icon: "◆" },
  { name: "Prata",    min: 1000,    color: "#C9C9D4", glow: "#C9C9D422", icon: "◆◆" },
  { name: "Ouro",     min: 10000,   color: "#C9A84C", glow: "#C9A84C33", icon: "◆◆◆" },
  { name: "Platina",  min: 100000,  color: "#E2E8EC", glow: "#E2E8EC33", icon: "✦✦✦" },
  { name: "Diamante", min: 1000000, color: "#B9E8FF", glow: "#B9E8FF33", icon: "✦✦✦✦" },
];

function getTier(followers) {
  let current = tiers[0];
  for (const t of tiers) {
    if (followers >= t.min) current = t;
  }
  return current;
}

function getNextTier(followers) {
  return tiers.find(t => t.min > followers) || null;
}


// ─── Primitives ──────────────────────────────────────────────────────────────

function Divider() {
  return <div style={{ height: 1, background: C.border, margin: "4px 0 12px" }} />;
}

function Card({ children, style = {}, glow = false }) {
  return (
    <div style={{
      background: C.card,
      border: `1px solid ${glow ? C.goldBorder : C.border}`,
      borderRadius: 14,
      padding: 16,
      marginBottom: 10,
      boxShadow: glow ? `0 0 24px ${C.goldGlow}` : "none",
      ...style,
    }}>
      {children}
    </div>
  );
}

function Label({ children }) {
  return (
    <div style={{
      fontSize: 10, color: C.gold, letterSpacing: 3,
      textTransform: "uppercase", marginBottom: 10, marginTop: 6,
      fontWeight: 600,
    }}>
      {children}
    </div>
  );
}

function GoldBadge({ children }) {
  return (
    <span style={{
      background: C.goldGlow,
      border: `1px solid ${C.goldBorder}`,
      color: C.goldSoft,
      fontSize: 10, fontWeight: 700,
      padding: "3px 8px", borderRadius: 20,
      letterSpacing: 1,
    }}>
      {children}
    </span>
  );
}

function Avatar({ initial, size = 36 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: `linear-gradient(135deg, ${C.gold}, #8B6914)`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontWeight: 800, fontSize: size * 0.38, color: C.bg, flexShrink: 0,
    }}>
      {initial}
    </div>
  );
}

function TierBadge({ tier, size = "md" }) {
  const isSmall = size === "sm";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      background: tier.glow,
      border: `1px solid ${tier.color}55`,
      color: tier.color,
      fontSize: isSmall ? 9 : 11,
      fontWeight: 800,
      padding: isSmall ? "2px 7px" : "4px 10px",
      borderRadius: 20,
      letterSpacing: 1,
      textTransform: "uppercase",
    }}>
      <span style={{ fontSize: isSmall ? 8 : 10 }}>{tier.icon}</span>
      {tier.name}
    </span>
  );
}

// ─── Helpers v2 ──────────────────────────────────────────────────────────────

const field = {
  width: "100%", background: C.card, border: `1px solid ${C.border}`, borderRadius: 10,
  padding: "11px 12px", fontSize: 14, color: C.white, outline: "none", boxSizing: "border-box",
};
const goldBtn = {
  background: `linear-gradient(135deg, ${C.gold}, #8B6914)`, color: C.bg, border: "none",
  borderRadius: 10, padding: "9px 16px", fontSize: 13, fontWeight: 800, cursor: "pointer",
};
const ghostBtn = {
  background: "none", border: `1px solid ${C.goldBorder}`, color: C.goldSoft,
  borderRadius: 8, padding: "6px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer",
};
const linkBtn = { background: "none", border: "none", color: C.muted, fontSize: 11, cursor: "pointer", padding: 0, marginTop: 6 };
const errStyle = { color: C.red, fontSize: 12, margin: "6px 0" };

function useLoad(fn, deps) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const reload = useCallback(async () => {
    try {
      const data = await fnRef.current();
      setState({ loading: false, data, error: null });
    } catch (e) {
      setState(s => ({ loading: false, data: s.data, error: e.message }));
    }
  }, []);
  useEffect(() => { reload(); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload };
}

function Status({ state, children }) {
  if (state.loading) {
    return <div style={{ color: C.muted, textAlign: "center", padding: "28px 0", fontSize: 13 }}>
      Carregando... (na primeira vez o servidor pode levar até 1 minuto para acordar)
    </div>;
  }
  if (state.error && !state.data) {
    return <Card>
      <div style={errStyle}>{state.error}</div>
      <button style={ghostBtn} onClick={state.reload}>Tentar de novo</button>
    </Card>;
  }
  return children;
}

const firstName = (n = "") => n.split(" ")[0] || n;

function timeAgo(iso) {
  const s = /[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + "Z";
  const min = Math.max(0, Math.floor((Date.now() - new Date(s).getTime()) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.floor(min / 60)} h`;
  return `${Math.floor(min / 1440)} d`;
}

function toExercise(ex) {
  const m = /^(\d+)x(\d+)$/.exec(ex.sets);
  return { name: ex.name, sets: m ? Number(m[1]) : 1, reps: m ? Number(m[2]) : 1 };
}

// ─── Formulários ─────────────────────────────────────────────────────────────

function SupplementForm({ onSaved, onCancel }) {
  const [f, setF] = useState({ name: "", size: "", unit: "g", cont: "", time: "08:00" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const sup = await api("/supplements", { method: "POST", body: {
        name: f.name.trim(), serving_size: Number(f.size), unit: f.unit, container_servings: Number(f.cont),
      } });
      await api("/reminders", { method: "POST", body: { supplement_id: sup.id, time_of_day: f.time } });
      await onSaved();
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };
  return (
    <Card>
      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <input style={field} placeholder="Nome do suplemento" aria-label="Nome do suplemento" required maxLength={120} value={f.name} onChange={set("name")} />
        <div style={{ display: "flex", gap: 8 }}>
          <input style={field} type="number" min="0.1" step="any" placeholder="Tamanho da porção" aria-label="Tamanho da porção" required value={f.size} onChange={set("size")} />
          <select style={{ ...field, width: 90 }} aria-label="Unidade" value={f.unit} onChange={set("unit")}>
            {["g", "mg", "mcg", "ml", "caps", "tabs"].map(u => <option key={u}>{u}</option>)}
          </select>
        </div>
        <input style={field} type="number" min="1" step="any" placeholder="Porções na embalagem" aria-label="Porções na embalagem" required value={f.cont} onChange={set("cont")} />
        <label style={{ fontSize: 11, color: C.muted }}>Horário do lembrete diário</label>
        <input style={field} type="time" aria-label="Horário do lembrete" required value={f.time} onChange={set("time")} />
        {err && <div style={errStyle}>{err}</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button style={goldBtn} disabled={busy}>{busy ? "Salvando..." : "Salvar suplemento"}</button>
          <button type="button" style={ghostBtn} onClick={onCancel}>Cancelar</button>
        </div>
      </form>
    </Card>
  );
}

function OutingForm({ onSaved, onCancel }) {
  const [f, setF] = useState({ name: "", kind: "Natureza", when: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await api("/outings", { method: "POST", body: { name: f.name.trim(), kind: f.kind, when_text: f.when.trim() || null } });
      await onSaved();
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };
  return (
    <Card>
      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <input style={field} placeholder="Nome do rolê" aria-label="Nome do rolê" required maxLength={120} value={f.name} onChange={set("name")} />
        <div style={{ display: "flex", gap: 8 }}>
          <select style={field} aria-label="Tipo do rolê" value={f.kind} onChange={set("kind")}>
            {["Natureza", "Gastronomia", "Cultura", "Esporte", "Social", "Outro"].map(k => <option key={k}>{k}</option>)}
          </select>
          <input style={field} placeholder="Quando? (ex.: Sáb 07h)" aria-label="Quando" maxLength={40} value={f.when} onChange={set("when")} />
        </div>
        {err && <div style={errStyle}>{err}</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button style={goldBtn} disabled={busy}>{busy ? "Salvando..." : "Salvar rolê"}</button>
          <button type="button" style={ghostBtn} onClick={onCancel}>Cancelar</button>
        </div>
      </form>
    </Card>
  );
}

// ─── Home ────────────────────────────────────────────────────────────────────

function HomeTab({ openGuide, refreshKey }) {
  const st = useLoad(() => api("/home/today"), [refreshKey]);
  const [err, setErr] = useState("");
  const [showSup, setShowSup] = useState(false);
  const [showOut, setShowOut] = useState(false);
  const run = async (fn) => {
    setErr("");
    try { await fn(); await st.reload(); } catch (e) { setErr(e.message); }
  };
  const d = st.data;
  const weekday = new Date().toLocaleDateString("pt-BR", { weekday: "long" });

  return (
    <div>
      <Status state={st}>
        {d && (<>
          <Label>Treino de hoje</Label>
          <Card glow>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 12, color: C.muted, textTransform: "capitalize" }}>{weekday}</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>
                  {d.workout.rest ? "Dia de descanso 😴" : d.workout.title}
                </div>
              </div>
              {d.workout.rest ? null : d.workout.done ? <GoldBadge>Concluído</GoldBadge> : (
                <button style={goldBtn} onClick={() => openGuide({ title: d.workout.title, exercises: d.workout.exercises, finishable: true })}>
                  Iniciar
                </button>
              )}
            </div>
          </Card>

          <Label>Suplementos</Label>
          {d.supplements.length === 0 && (
            <Card style={{ padding: "12px 16px" }}>
              <div style={{ fontSize: 13, color: C.muted }}>Nenhum suplemento para hoje. Adicione o primeiro abaixo.</div>
            </Card>
          )}
          {d.supplements.map(s => (
            <Card key={s.reminder_id} style={{ padding: "12px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{s.name}</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{s.dose} {s.unit} · {s.time_of_day}</div>
                </div>
                {s.taken
                  ? <span style={{ fontSize: 11, fontWeight: 700, color: C.green }}>Tomado</span>
                  : <button style={ghostBtn} onClick={() => run(() => api(`/supplements/${s.supplement_id}/intake`, { method: "POST", body: { reminder_id: s.reminder_id } }))}>
                      Confirmar tomada
                    </button>}
              </div>
              {s.late && !s.taken && <div style={{ fontSize: 11, color: C.red, marginTop: 6 }}>Atrasado</div>}
              <button style={linkBtn} aria-label={`Remover ${s.name}`} onClick={() => run(() => api(`/supplements/${s.supplement_id}`, { method: "DELETE" }))}>remover</button>
            </Card>
          ))}
          {showSup
            ? <SupplementForm onCancel={() => setShowSup(false)} onSaved={async () => { setShowSup(false); await st.reload(); }} />
            : <button style={ghostBtn} onClick={() => setShowSup(true)}>+ Adicionar suplemento</button>}

          <Label>Rolê da semana</Label>
          {d.outings.length === 0 && (
            <Card style={{ padding: "12px 16px" }}>
              <div style={{ fontSize: 13, color: C.muted }}>Nenhum rolê planejado. Que tal marcar um?</div>
            </Card>
          )}
          {d.outings.map(o => (
            <Card key={o.id} style={{ padding: "12px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{o.name}</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{o.kind}{o.when_text ? ` · ${o.when_text}` : ""}</div>
                </div>
                <button style={linkBtn} aria-label={`Remover rolê ${o.name}`} onClick={() => run(() => api(`/outings/${o.id}`, { method: "DELETE" }))}>remover</button>
              </div>
            </Card>
          ))}
          {showOut
            ? <OutingForm onCancel={() => setShowOut(false)} onSaved={async () => { setShowOut(false); await st.reload(); }} />
            : <button style={ghostBtn} onClick={() => setShowOut(true)}>+ Adicionar rolê</button>}
          {err && <div style={errStyle}>{err}</div>}
        </>)}
      </Status>
    </div>
  );
}

// ─── Execução guiada ─────────────────────────────────────────────────────────

function ExerciseModal({ title, exercises, finishable, onClose, onFinish }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ex = exercises[activeIdx];
  const isLast = activeIdx === exercises.length - 1;

  const finish = async () => {
    setBusy(true); setErr("");
    try { await onFinish(); } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.82)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(4px)",
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 400, background: "linear-gradient(160deg, #141108, #0a0a0a)",
        border: `1px solid ${C.goldBorder}`, borderRadius: 20,
        boxShadow: `0 0 60px ${C.goldGlow}`, overflow: "hidden", maxHeight: "88vh",
        display: "flex", flexDirection: "column",
      }}>
        <div style={{ padding: "16px 18px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 9, color: C.gold, letterSpacing: 3, textTransform: "uppercase", fontWeight: 700 }}>Execução Guiada · Lyra</div>
            <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>{title}</div>
          </div>
          <button onClick={onClose} aria-label="Fechar" style={{ background: "none", border: `1px solid ${C.border}`, color: C.muted, borderRadius: 8, width: 30, height: 30, fontSize: 14, cursor: "pointer" }}>✕</button>
        </div>

        {!ex ? (
          <div style={{ padding: 24, fontSize: 13, color: C.muted }}>Este treino ainda não tem exercícios cadastrados.</div>
        ) : (<>
          <div style={{ display: "flex", gap: 6, padding: "12px 18px 0", overflowX: "auto" }}>
            {exercises.map((e, i) => (
              <button key={e.name} onClick={() => setActiveIdx(i)} style={{
                background: i === activeIdx ? `linear-gradient(135deg, ${C.gold}, #8B6914)` : C.card,
                border: `1px solid ${i === activeIdx ? C.gold : C.border}`,
                color: i === activeIdx ? C.bg : C.muted, borderRadius: 20, padding: "6px 12px",
                fontSize: 11, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap",
              }}>{e.name}</button>
            ))}
          </div>

          <div style={{ padding: "16px 18px 8px", overflowY: "auto", flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>{ex.name}</div>
            <div style={{ fontSize: 12, color: C.gold, fontWeight: 700, marginBottom: 14 }}>{ex.sets}</div>
            <div style={{ fontSize: 10, color: C.muted, letterSpacing: 2, textTransform: "uppercase", marginBottom: 10, fontWeight: 700 }}>Pontos de atenção</div>
            {ex.tips.map((tip, i) => (
              <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                <div style={{ width: 18, height: 18, borderRadius: "50%", background: C.goldGlow, border: `1px solid ${C.goldBorder}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: C.goldSoft, fontWeight: 800, flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                <div style={{ fontSize: 13, color: "#D8D4C8", lineHeight: 1.4 }}>{tip}</div>
              </div>
            ))}
            {err && <div style={errStyle}>{err}</div>}
          </div>

          <div style={{ display: "flex", gap: 8, padding: "12px 18px 18px" }}>
            <button disabled={activeIdx === 0} onClick={() => setActiveIdx(i => Math.max(0, i - 1))} style={{
              flex: 1, padding: "11px 0", borderRadius: 10, background: "none", border: `1px solid ${C.border}`,
              color: activeIdx === 0 ? C.muted : C.white, fontWeight: 700, fontSize: 13,
              cursor: activeIdx === 0 ? "default" : "pointer", opacity: activeIdx === 0 ? 0.4 : 1,
            }}>← Anterior</button>
            {isLast && finishable ? (
              <button disabled={busy} onClick={finish} style={{ ...goldBtn, flex: 1, padding: "11px 0" }}>
                {busy ? "Salvando..." : "Concluir treino"}
              </button>
            ) : (
              <button disabled={isLast} onClick={() => setActiveIdx(i => Math.min(exercises.length - 1, i + 1))} style={{
                ...goldBtn, flex: 1, padding: "11px 0", cursor: isLast ? "default" : "pointer", opacity: isLast ? 0.5 : 1,
              }}>Próximo →</button>
            )}
          </div>
        </>)}
      </div>
    </div>
  );
}

// ─── Treino ──────────────────────────────────────────────────────────────────

function TreinoTab({ openGuide, refreshKey }) {
  const st = useLoad(async () => {
    const [week, lib] = await Promise.all([api("/plan/week"), api("/exercises/library")]);
    return { week, lib };
  }, [refreshKey]);
  const [err, setErr] = useState("");
  const change = async (weekday, title) => {
    setErr("");
    try { await api(`/plan/${weekday}`, { method: "PUT", body: { title } }); await st.reload(); }
    catch (e) { setErr(e.message); }
  };
  const d = st.data;

  return (
    <div>
      <Status state={st}>
        {d && (<>
          <Label>Semana atual</Label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginBottom: 16 }}>
            {d.week.map(day => (
              <div key={day.weekday} style={{
                background: day.done ? C.goldGlow : C.card,
                border: `1px solid ${day.is_today ? C.gold : day.done ? C.goldBorder : C.border}`,
                borderRadius: 10, padding: "8px 0", textAlign: "center",
              }}>
                <div style={{ fontSize: 9, color: C.muted, letterSpacing: 1 }}>{day.label}</div>
                <div style={{ fontSize: 13, marginTop: 4, color: day.done ? C.goldSoft : C.muted }}>{day.done ? "✦" : "·"}</div>
              </div>
            ))}
          </div>

          {d.week.map(day => {
            const titles = d.lib.titles.includes(day.title) ? d.lib.titles : [day.title, ...d.lib.titles];
            return (
              <Card key={day.weekday} style={{ padding: "13px 16px" }}>
                <div
                  onClick={() => !day.rest && openGuide({ title: day.title, exercises: d.lib.library[day.title] || [], finishable: day.is_today && !day.done })}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: day.rest ? "default" : "pointer" }}
                >
                  <div>
                    <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1 }}>{day.label.toUpperCase()}{day.is_today ? " · HOJE" : ""}</div>
                    <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>
                      {day.title} {!day.rest && <span style={{ color: C.gold, fontSize: 11 }}>▶</span>}
                    </div>
                  </div>
                  <GoldBadge>{day.done ? "Concluído" : day.rest ? "Rest" : "Pendente"}</GoldBadge>
                </div>
                <select
                  aria-label={`Trocar treino de ${day.label}`}
                  value={day.title}
                  onChange={e => change(day.weekday, e.target.value)}
                  style={{ ...field, marginTop: 10, padding: "6px 8px", fontSize: 12 }}
                >
                  {titles.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </Card>
            );
          })}
          {err && <div style={errStyle}>{err}</div>}
        </>)}
      </Status>
    </div>
  );
}

// ─── Comunidade ──────────────────────────────────────────────────────────────

function ComunidadeTab({ refreshKey }) {
  const st = useLoad(async () => {
    const [groups, feed] = await Promise.all([api("/community/groups"), api("/community/feed")]);
    return { groups, feed };
  }, [refreshKey]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const run = async (fn) => {
    setErr("");
    try { await fn(); await st.reload(); } catch (e) { setErr(e.message); }
  };
  const publish = () => run(async () => {
    await api("/community/posts", { method: "POST", body: { text } });
    setText("");
  });
  const d = st.data;

  return (
    <div>
      <Status state={st}>
        {d && (<>
          <Label>Grupos</Label>
          {d.groups.map(g => (
            <Card key={g.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: C.goldGlow, border: `1px solid ${C.goldBorder}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{g.icon}</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{g.name}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                      {g.members} {g.members === 1 ? "membro" : "membros"}{g.meeting ? ` · ${g.meeting}` : ""}
                    </div>
                  </div>
                </div>
                <button
                  style={g.joined ? { ...ghostBtn, color: C.muted, borderColor: C.border } : ghostBtn}
                  aria-label={`${g.joined ? "Sair do grupo" : "Entrar no grupo"} ${g.name}`}
                  onClick={() => run(() => api(`/community/groups/${g.id}/join`, { method: g.joined ? "DELETE" : "POST" }))}
                >{g.joined ? "Sair" : "Entrar"}</button>
              </div>
            </Card>
          ))}

          <Label>Publicar</Label>
          <Card>
            <textarea
              aria-label="Escreva uma publicação" placeholder="Compartilhe seu treino, uma meta, um rolê..."
              maxLength={500} rows={3} value={text} onChange={e => setText(e.target.value)}
              style={{ ...field, resize: "none", fontFamily: "inherit" }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
              <span style={{ fontSize: 11, color: C.muted }}>{text.length}/500</span>
              <button style={{ ...goldBtn, opacity: text.trim() ? 1 : 0.5 }} disabled={!text.trim()} onClick={publish}>Publicar</button>
            </div>
          </Card>

          <Label>Feed</Label>
          {d.feed.length === 0 && (
            <Card><div style={{ fontSize: 13, color: C.muted }}>Ainda não há publicações. Seja o primeiro a publicar.</div></Card>
          )}
          {d.feed.map(post => (
            <Card key={post.id}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <Avatar initial={post.author.name[0]} size={34} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>{post.author.name}</span>
                      <TierBadge tier={getTier(post.author.followers)} size="sm" />
                      <span style={{ color: C.muted, fontSize: 11 }}>· {timeAgo(post.created_at)}</span>
                    </div>
                    {post.author.is_me ? (
                      <button style={linkBtn} aria-label="Apagar publicação" onClick={() => run(() => api(`/community/posts/${post.id}`, { method: "DELETE" }))}>apagar</button>
                    ) : (
                      <button
                        aria-label={`${post.author.is_following ? "Deixar de seguir" : "Seguir"} ${post.author.name}`}
                        onClick={() => run(() => api(`/community/follow/${post.author.id}`, { method: post.author.is_following ? "DELETE" : "POST" }))}
                        style={{
                          flexShrink: 0,
                          background: post.author.is_following ? "none" : `linear-gradient(135deg, ${C.gold}, #8B6914)`,
                          border: `1px solid ${post.author.is_following ? C.border : C.gold}`,
                          color: post.author.is_following ? C.muted : C.bg,
                          borderRadius: 8, padding: "4px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer",
                        }}
                      >{post.author.is_following ? "Seguindo" : "Seguir"}</button>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: "#C8C4B8", marginTop: 4, lineHeight: 1.5, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{post.text}</div>
                </div>
              </div>
            </Card>
          ))}
          {err && <div style={errStyle}>{err}</div>}
        </>)}
      </Status>
    </div>
  );
}

// ─── Perfil ──────────────────────────────────────────────────────────────────

function PerfilTab({ user, onLogout, onUser }) {
  const st = useLoad(() => api("/community/me"), []);
  const [weight, setWeight] = useState(user.weight_kg ?? "");
  const [msg, setMsg] = useState("");
  const followers = st.data?.followers ?? 0;
  const tier = getTier(followers);
  const nextTier = getNextTier(followers);
  const progress = nextTier ? Math.min(100, ((followers - tier.min) / (nextTier.min - tier.min)) * 100) : 100;

  const saveWeight = async () => {
    setMsg("");
    try {
      const u = await api("/auth/me", { method: "PATCH", body: { weight_kg: Number(weight) } });
      onUser(u);
      setMsg("Peso salvo.");
    } catch (e) { setMsg(e.message); }
  };

  return (
    <div>
      <Card glow style={{ textAlign: "center", padding: "24px 16px" }}>
        <div style={{
          width: 80, height: 80, borderRadius: "50%", background: `linear-gradient(135deg, ${C.gold}, #8B6914)`,
          display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 30,
          color: C.bg, margin: "0 auto 12px", boxShadow: `0 0 32px ${C.goldGlow}`,
        }}>{user.name[0]}</div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>{firstName(user.name)}</div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}><TierBadge tier={tier} /></div>
        <div style={{ display: "flex", justifyContent: "center", gap: 28, marginTop: 18 }}>
          {[[followers, "Seguidores"], [st.data?.following ?? 0, "Seguindo"], [st.data?.posts ?? 0, "Publicações"]].map(([val, lbl]) => (
            <div key={lbl} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 22, fontWeight: 900, color: C.goldSoft }}>{val}</div>
              <div style={{ fontSize: 10, color: C.muted, letterSpacing: 1, textTransform: "uppercase" }}>{lbl}</div>
            </div>
          ))}
        </div>
        {nextTier && (
          <div style={{ marginTop: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 10, color: C.muted, letterSpacing: 1 }}>{tier.name.toUpperCase()}</span>
              <span style={{ fontSize: 10, color: nextTier.color, letterSpacing: 1, fontWeight: 700 }}>
                {nextTier.name.toUpperCase()} EM {(nextTier.min - followers).toLocaleString("pt-BR")}
              </span>
            </div>
            <div style={{ background: C.border, borderRadius: 3, height: 4 }}>
              <div style={{ width: `${progress}%`, height: "100%", borderRadius: 3, background: `linear-gradient(90deg, ${tier.color}, ${nextTier.color})` }} />
            </div>
          </div>
        )}
      </Card>

      <Label>Sistema de níveis Vortex</Label>
      <Card style={{ padding: "14px 16px" }}>
        {tiers.map((t, i) => (
          <div key={t.name} style={{
            display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0",
            borderBottom: i < tiers.length - 1 ? `1px solid ${C.border}` : "none", opacity: t.name === tier.name ? 1 : 0.55,
          }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: t.color }}>{t.icon}</span>
              <span style={{ fontSize: 13, fontWeight: t.name === tier.name ? 800 : 500, color: t.name === tier.name ? C.white : C.muted }}>{t.name}</span>
            </div>
            <span style={{ fontSize: 11, color: C.muted }}>{t.min === 0 ? "0+" : `${t.min.toLocaleString("pt-BR")}+`}</span>
          </div>
        ))}
      </Card>

      <Label>Meu perfil</Label>
      <Card style={{ padding: "12px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 14, color: C.muted }}>E-mail</span>
          <span style={{ fontSize: 13, fontWeight: 700, wordBreak: "break-all", textAlign: "right" }}>{user.email}</span>
        </div>
      </Card>
      <Card style={{ padding: "12px 16px" }}>
        <label htmlFor="peso" style={{ fontSize: 14, color: C.muted }}>Peso (kg)</label>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input id="peso" style={field} type="number" min="21" max="399" step="0.1" placeholder="Ex.: 78" value={weight} onChange={e => setWeight(e.target.value)} />
          <button style={goldBtn} disabled={!weight} onClick={saveWeight}>Salvar</button>
        </div>
        {msg && <div style={{ fontSize: 12, color: C.goldSoft, marginTop: 6 }}>{msg}</div>}
      </Card>

      <button style={{ ...ghostBtn, width: "100%", marginTop: 10, padding: "12px 0" }} onClick={onLogout}>Sair da conta</button>
    </div>
  );
}

// ─── Login ───────────────────────────────────────────────────────────────────

function LoginScreen({ onAuth }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState("login"); // "login" | "signup"

  const inputStyle = {
    width: "100%",
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    padding: "14px 16px",
    fontSize: 14,
    color: C.white,
    outline: "none",
    boxSizing: "border-box",
  };

  const submit = async () => {
    setError("");
    if (mode === "signup" && !name.trim()) return setError("Informe seu nome.");
    if (!email.trim() || !password) return setError("Informe e-mail e senha.");
    setBusy(true);
    try {
      await onAuth({ mode, name: name.trim(), email: email.trim(), password });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div style={{
      background: `radial-gradient(circle at 50% 20%, #14110a, ${C.bg} 60%)`,
      minHeight: "100vh", color: C.white,
      fontFamily: "'Inter', system-ui, sans-serif",
      display: "flex", flexDirection: "column",
      maxWidth: 420, margin: "0 auto",
      padding: "0 28px",
    }}>
      {/* Logo + tagline */}
      <div style={{
        flex: "0 0 auto",
        display: "flex", flexDirection: "column", alignItems: "center",
        paddingTop: "18vh", paddingBottom: 36,
      }}>
        <div style={{
          width: 96, height: 96, borderRadius: 26,
          background: `radial-gradient(circle at 40% 35%, #1a1400, #0a0a0a)`,
          border: `1px solid ${C.goldBorder}`,
          boxShadow: `0 0 50px ${C.goldGlow}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 22,
        }}>
          <svg width="56" height="56" viewBox="0 0 160 160">
            <defs>
              <radialGradient id="gLogin" cx="42%" cy="38%" r="65%">
                <stop offset="0%" stopColor="#F0D878"/>
                <stop offset="40%" stopColor="#C9A84C"/>
                <stop offset="100%" stopColor="#6B4F10"/>
              </radialGradient>
            </defs>
            <path d="M 80 80 C 80 71, 87 64, 96 64 C 112 64, 124 76, 124 92 C 124 114, 106 130, 84 130 C 56 130, 34 108, 34 80 C 34 46, 62 18, 96 18 C 136 18, 164 50, 164 90"
              fill="none" stroke="url(#gLogin)" strokeWidth="7" strokeLinecap="round"/>
            <path d="M 80 80 C 80 75, 75 70, 70 70 C 62 70, 56 76, 56 84 C 56 96, 66 106, 80 106 C 100 106, 116 90, 116 70 C 116 44, 96 26, 72 26"
              fill="none" stroke="url(#gLogin)" strokeWidth="5" strokeLinecap="round" opacity="0.75"/>
            <circle cx="80" cy="80" r="4.5" fill="#E2C97E"/>
          </svg>
        </div>

        <div style={{
          fontSize: 26, fontWeight: 900, letterSpacing: 7,
          textTransform: "uppercase",
          background: `linear-gradient(90deg, #8B6914, ${C.goldSoft}, #8B6914)`,
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}>
          VORTEX
        </div>
        <div style={{
          fontSize: 11, color: C.muted, letterSpacing: 4,
          textTransform: "uppercase", marginTop: 8,
        }}>
          Live in Motion
        </div>
      </div>

      {/* Form */}
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 22 }}>
          {["login", "signup"].map(m => (
            <button key={m} onClick={() => setMode(m)} style={{
              flex: 1, padding: "10px 0", borderRadius: 10,
              background: mode === m ? C.goldGlow : "none",
              border: `1px solid ${mode === m ? C.goldBorder : C.border}`,
              color: mode === m ? C.goldSoft : C.muted,
              fontSize: 13, fontWeight: 700, cursor: "pointer",
            }}>
              {m === "login" ? "Entrar" : "Criar conta"}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode === "signup" && (
            <input
              type="text"
              placeholder="Nome"
              value={name}
              onChange={e => setName(e.target.value)}
              style={inputStyle}
            />
          )}
          <input
            type="email"
            placeholder="E-mail"
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={inputStyle}
          />
          <input
            type="password"
            placeholder={mode === "signup" ? "Senha (mínimo 8 caracteres)" : "Senha"}
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && submit()}
            style={inputStyle}
          />
        </div>

        {error && (
          <div role="alert" style={{ color: C.red, fontSize: 12, marginTop: 12 }}>{error}</div>
        )}

        <button
          onClick={submit}
          disabled={busy}
          style={{
            width: "100%", marginTop: 22,
            background: `linear-gradient(135deg, ${C.gold}, #8B6914)`,
            color: C.bg, border: "none", borderRadius: 12,
            padding: "15px 0", fontSize: 14, fontWeight: 800,
            letterSpacing: 1, cursor: "pointer",
            boxShadow: `0 4px 24px ${C.goldGlow}`,
          }}
        >
          {busy ? "Aguarde..." : mode === "login" ? "Entrar no Vortex" : "Criar minha conta"}
        </button>
        {busy && (
          <div style={{ fontSize: 11, color: C.muted, marginTop: 10, textAlign: "center" }}>
            Na primeira vez o servidor pode levar até 1 minuto para acordar.
          </div>
        )}

      </div>

      <div style={{ textAlign: "center", paddingBottom: 28 }}>
        <span style={{ fontSize: 11, color: C.muted }}>
          Protótipo em teste: seus dados de treino e suplementos ficam guardados no servidor do Vortex.
        </span>
      </div>
    </div>
  );
}


// ─── Root ─────────────────────────────────────────────────────────────────────

const TABS = [
  { label: "Home",       icon: "⚡" },
  { label: "Treino",     icon: "💪" },
  { label: "Comunidade", icon: "🌀" },
  { label: "Perfil",     icon: "👤" },
];

export default function VortexApp() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(() => !!getToken());
  const [activeTab, setActiveTab] = useState(0);
  const [guide, setGuide] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    setOnUnauthorized(() => { setUser(null); setGuide(null); });
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api("/auth/me").then(setUser).catch(() => {}).finally(() => setBooting(false));
  }, []);

  const handleAuth = async ({ mode, name, email, password }) => {
    if (mode === "signup") await signup({ name, email, password });
    else await login(email, password);
    setUser(await api("/auth/me"));
    setActiveTab(0);
  };
  const logout = () => { setToken(null); setUser(null); setGuide(null); setActiveTab(0); };

  const finishWorkout = async () => {
    await api("/workouts", { method: "POST", body: { title: guide.title, exercises: guide.exercises.map(toExercise) } });
    setGuide(null);
    setRefresh(r => r + 1);
  };

  if (booting) {
    return (
      <div style={{ background: C.bg, minHeight: "100vh", color: C.muted, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter', system-ui, sans-serif", fontSize: 13 }}>
        Carregando...
      </div>
    );
  }
  if (!user) return <LoginScreen onAuth={handleAuth} />;

  const Tab = [HomeTab, TreinoTab, ComunidadeTab, PerfilTab][activeTab];
  const today = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" });

  return (
    <div style={{
      background: C.bg, minHeight: "100vh", color: C.white,
      fontFamily: "'Inter', system-ui, sans-serif",
      display: "flex", flexDirection: "column",
      maxWidth: 420, margin: "0 auto", position: "relative",
    }}>
      <div style={{ padding: "18px 20px 12px", borderBottom: `1px solid ${C.border}`, background: C.bg, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 10, color: C.muted, letterSpacing: 3, textTransform: "uppercase" }}>{today}</div>
            <div style={{ fontSize: 21, fontWeight: 800, marginTop: 2 }}>Olá, {firstName(user.name)} 👋</div>
          </div>
          <Avatar initial={user.name[0]} size={36} />
        </div>
      </div>

      <div style={{ textAlign: "center", padding: "8px 0 4px", borderBottom: `1px solid ${C.border}`, background: C.surface }}>
        <span style={{
          fontSize: 13, fontWeight: 900, letterSpacing: 6, textTransform: "uppercase",
          background: `linear-gradient(90deg, #8B6914, ${C.goldSoft}, #8B6914)`,
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>VORTEX</span>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "14px 14px 90px" }}>
        <Tab openGuide={setGuide} refreshKey={refresh} user={user} onLogout={logout} onUser={setUser} />
      </div>

      {guide && (
        <ExerciseModal
          title={guide.title}
          exercises={guide.exercises}
          finishable={guide.finishable}
          onClose={() => setGuide(null)}
          onFinish={finishWorkout}
        />
      )}

      <div style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 420, background: C.surface, borderTop: `1px solid ${C.border}`,
        display: "flex", zIndex: 20,
      }}>
        {TABS.map((tab, i) => (
          <button key={tab.label} onClick={() => setActiveTab(i)} style={{
            flex: 1, padding: "10px 0 14px", background: "none", border: "none", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            color: activeTab === i ? C.goldSoft : C.muted, transition: "color 0.2s",
          }}>
            <span style={{ fontSize: 17 }}>{tab.icon}</span>
            <span style={{ fontSize: 9, fontWeight: activeTab === i ? 700 : 400, letterSpacing: 1 }}>{tab.label.toUpperCase()}</span>
            {activeTab === i && (
              <div style={{ width: 16, height: 1.5, background: `linear-gradient(90deg, ${C.gold}, ${C.goldSoft})`, borderRadius: 2, marginTop: -1 }} />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
