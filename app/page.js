"use client";
import React, { useState, useEffect } from "react";

const h = React.createElement;
const DB_URL = "https://" + "duprptfguoljrivmmgfv" + ".supabase.co/rest/v1/matches";
const DB_KEY = "sb_publishable_oedkXwKf4leqJ0i264t_VA_5kYTEBSo";
const PASS = "btagol2026";

export default function App() {
  const [matches, setMatches] = useState(new Array());
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState("bg");
  const [dark, setDark] = useState(true);
  const [tab, setTab] = useState("all");
  const [league, setLeague] = useState("ALL");
  const [query, setQuery] = useState("");
  const [slip, setSlip] = useState(new Array());
  const [stake, setStake] = useState(10);
  const [modal, setModal] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [auth, setAuth] = useState(false);
  const [passIn, setPassIn] = useState("");
  const [homeIn, setHomeIn] = useState("");
  const [awayIn, setAwayIn] = useState("");
  const [pickIn, setPickIn] = useState("1");
  const [noteIn, setNoteIn] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch(DB_URL + "?select=*&order=match_date.desc", {
        headers: { apikey: DB_KEY, Authorization: "Bearer " + DB_KEY }
      });
      if (r.ok) setMatches(await r.json());
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => { load(); }, new Array());

  const addMatch = async (e) => {
    e.preventDefault();
    const body = {
      external_id: Math.floor(Math.random() * 9999999),
      match_date: new Date().toISOString(),
      league_bg: "Висша лига", league_en: "Premier League",
      home_team_bg: homeIn, home_team_en: homeIn,
      away_team_bg: awayIn, away_team_en: awayIn,
      prediction_1x2: pickIn, prediction_goals: "Над 2.5 / Over 2.5",
      prediction_btts: "Да / Yes", correct_score: "2:1",
      ht_ft: "1/1", confidence: 78,
      analysis_bg: noteIn || "Анализ: " + homeIn + " - " + awayIn,
      analysis_en: noteIn || "Analysis: " + homeIn + " - " + awayIn
    };
    const r = await fetch(DB_URL, {
      method: "POST",
      headers: { apikey: DB_KEY, Authorization: "Bearer " + DB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (r.ok) { setHomeIn(""); setAwayIn(""); setNoteIn(""); load(); alert("OK!"); }
  };

  const toggle = (m) => {
    if (slip.some(x => x.id === m.id)) setSlip(slip.filter(x => x.id !== m.id));
    else setSlip(slip.concat({ id: m.id, name: m.home_team_bg + " - " + m.away_team_bg, pick: m.prediction_1x2, odd: 1.85 }));
  };

  const list = matches.filter(m => {
    const fin = m.status === "won" || m.status === "lost";
    if (tab === "upcoming" && fin) return false;
    if (tab === "archive" && !fin) return false;
    if (league !== "ALL" && !(m.league_bg || "").includes(league)) return false;
    if (query && !(m.home_team_bg + " " + m.away_team_bg).toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const bg = dark ? "#0b111e" : "#f1f5f9";
  const card = dark ? "#131c2e" : "#ffffff";
  const txt = dark ? "#f1f5f9" : "#0f172a";
  const brd = dark ? "#22304a" : "#cbd5e1";
  const acc = "#10b981";
  const btn = (a) => ({ padding: "8px 14px", borderRadius: "8px", border: "1px solid " + brd, background: a ? acc : card, color: a ? "#052e16" : txt, fontWeight: "700", cursor: "pointer" });
  const inp = { padding: "10px", borderRadius: "8px", border: "1px solid " + brd, background: bg, color: txt, width: "100%", boxSizing: "border-box" };
  const odds = slip.length ? Number(slip.reduce((a, b) => a * b.odd, 1).toFixed(2)) : 0;

  return h("div", { style: { minHeight: "100vh", background: bg, color: txt, fontFamily: "sans-serif" } },
    h("div", { style: { background: card, borderBottom: "1px solid " + brd, padding: "14px 20px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" } },
      h("strong", { style: { fontSize: "22px", color: acc } }, "BTAGOL AI"),
      h("div", { style: { display: "flex", gap: "8px" } },
        h("button", { onClick: load, style: btn(false) }, lang === "bg" ? "Обнови" : "Refresh"),
        h("button", { onClick: () => setDark(!dark), style: btn(false) }, dark ? "Светъл" : "Тъмен"),
        h("button", { onClick: () => setLang(lang === "bg" ? "en" : "bg"), style: btn(false) }, lang.toUpperCase()),
        h("button", { onClick: () => setAdmin(true), style: btn(true) }, "Админ")
      )
    ),
    h("div", { style: { maxWidth: "1200px", margin: "0 auto", padding: "20px" } },
      h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "16px" } },
        new Array("ALL", "Висша лига", "Шампионска лига", "Ла Лига", "Серия А").map(l =>
          h("button", { key: l, onClick: () => setLeague(l), style: btn(league === l) }, l === "ALL" ? "Всички" : l)
        ),
        h("input", { value: query, onChange: e => setQuery(e.target.value), placeholder: "Търси отбор...", style: { ...inp, width: "200px" } })
      ),
      h("div", { style: { display: "flex", gap: "8px", marginBottom: "20px" } },
        h("button", { onClick: () => setTab("all"), style: btn(tab === "all") }, "Всички (" + matches.length + ")"),
        h("button", { onClick: () => setTab("upcoming"), style: btn(tab === "upcoming") }, "Предстоящи"),
        h("button", { onClick: () => setTab("archive"), style: btn(tab === "archive") }, "Архив")
      ),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" } },
        h("div", { style: { gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "12px" } },
          loading ? h("div", { style: { padding: "20px", background: card, borderRadius: "10px" } }, "Зареждане...") :
          list.length === 0 ? h("div", { style: { padding: "30px", background: card, borderRadius: "10px" } }, "Няма мачове. Натисни Админ (парола: btagol2026), за да добавиш.") :
          list.map(m => h("div", { key: m.id, style: { background: card, border: "1px solid " + brd, borderRadius: "12px", padding: "16px" } },
            h("div", { style: { fontSize: "12px", opacity: 0.7 } }, m.league_bg),
            h("div", { style: { fontSize: "18px", fontWeight: "800", margin: "6px 0" } }, m.home_team_bg + " vs " + m.away_team_bg),
            h("div", { style: { color: acc, fontWeight: "700", marginBottom: "10px" } }, "Прогноза: " + m.prediction_1x2 + " | Увереност: " + m.confidence + "%"),
            h("div", { style: { display: "flex", gap: "8px" } },
              h("button", { onClick: () => setModal(m), style: btn(false) }, "Анализ"),
              h("button", { onClick: () => toggle(m), style: btn(true) }, slip.some(x => x.id === m.id) ? "Премахни" : "+ Фиш")
            )
          ))
        ),
        h("div", { style: { background: card, border: "1px solid " + brd, borderRadius: "12px", padding: "18px" } },
          h("h3", { style: { marginTop: 0 } }, "Виртуален Фиш"),
          slip.map(s => h("div", { key: s.id, style: { padding: "8px", background: bg, borderRadius: "6px", marginBottom: "6px" } }, s.name + " (" + s.pick + " @ " + s.odd + ")")),
          h("div", { style: { marginTop: "12px", fontWeight: "700" } }, "Общ коеф: " + odds),
          h("input", { type: "number", value: stake, onChange: e => setStake(Number(e.target.value)), style: { ...inp, marginTop: "8px" } }),
          h("div", { style: { marginTop: "10px", color: acc, fontWeight: "800" } }, "Печалба: " + (stake * odds).toFixed(2) + " u"),
          slip.length > 0 && h("button", { onClick: () => setSlip(new Array()), style: { ...btn(false), marginTop: "10px", width: "100%" } }, "Изчисти")
        )
      )
    ),
    modal && h("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" } },
      h("div", { style: { background: card, padding: "20px", borderRadius: "12px", maxWidth: "450px", width: "100%" } },
        h("h3", null, modal.home_team_bg + " - " + modal.away_team_bg),
        h("p", null, modal.analysis_bg),
        h("button", { onClick: () => setModal(null), style: btn(true) }, "Затвори")
      )
    ),
    admin && h("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" } },
      h("div", { style: { background: card, padding: "20px", borderRadius: "12px", maxWidth: "400px", width: "100%" } },
        !auth ? h("div", null,
          h("input", { type: "password", value: passIn, onChange: e => setPassIn(e.target.value), placeholder: "Парола: btagol2026", style: inp }),
          h("button", { onClick: () => passIn === PASS ? setAuth(true) : alert("Грешка"), style: { ...btn(true), marginTop: "10px", width: "100%" } }, "Вход")
        ) : h("form", { onSubmit: addMatch, style: { display: "flex", flexDirection: "column", gap: "8px" } },
          h("input", { required: true, placeholder: "Домакин", value: homeIn, onChange: e => setHomeIn(e.target.value), style: inp }),
          h("input", { required: true, placeholder: "Гост", value: awayIn, onChange: e => setAwayIn(e.target.value), style: inp }),
          h("input", { placeholder: "Знак (1, X, 2)", value: pickIn, onChange: e => setPickIn(e.target.value), style: inp }),
          h("input", { placeholder: "Анализ", value: noteIn, onChange: e => setNoteIn(e.target.value), style: inp }),
          h("button", { type: "submit", style: btn(true) }, "Запази")
        ),
        h("button", { onClick: () => setAdmin(false), style: { ...btn(false), marginTop: "10px", width: "100%" } }, "Затвори")
      )
    )
  );
}
