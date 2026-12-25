"use client";
import React, { useState, useEffect, useMemo } from "react";

const h = React.createElement;
const SUPABASE_URL = "https://supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_oedkXwKf4leqJ0i264t_VA_5kYTEBSo";
const ADMIN_PASSWORD = "btagol2026";

const LEAGUES = [
  { id: "ALL", bg: "Всички", en: "All" },
  { id: "Висша лига", bg: "Висша лига", en: "Premier League" },
  { id: "Шампионска лига", bg: "Шампионска лига", en: "Champions League" },
  { id: "Ла Лига", bg: "Ла Лига", en: "La Liga" },
  { id: "Серия А", bg: "Серия А", en: "Serie A" },
  { id: "Бундеслига", bg: "Бундеслига", en: "Bundesliga" },
  { id: "Лига 1", bg: "Лига 1", en: "Ligue 1" },
];

export default function BtagolApp() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState("bg");
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState("upcoming");
  const [selectedLeague, setSelectedLeague] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [betSlip, setBetSlip] = useState([]);
  const [stake, setStake] = useState(10);
  const [modalMatch, setModalMatch] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminAuth, setAdminAuth] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [form, setForm] = useState({
    league_bg: "Висша лига", league_en: "Premier League",
    home_team_bg: "", away_team_bg: "",
    match_date: new Date().toISOString().slice(0, 16),
    prediction_1x2: "1", prediction_goals: "Над 2.5 / Over 2.5",
    prediction_btts: "Да / Yes", correct_score: "2:1",
    ht_ft: "1/1", confidence: 78, analysis_bg: "",
  });

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const res = await fetch(SUPABASE_URL + "/rest/v1/matches?select=*&order=match_date.desc", {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY },
      });
      if (res.ok) {
        const data = await res.json();
        setMatches(Array.isArray(data) ? data : []);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchMatches(); }, []);

    const stats = useMemo(() => {
    const fin = matches.filter((m) => m.status === "won" || m.status === "lost");
    const won = matches.filter((m) => m.status === "won");
    const winRate = fin.length ? Math.round((won.length / fin.length) * 100) : 78;
    const avgConf = matches.length ? Math.round(matches.reduce((a, m) => a + (m.confidence || 70), 0) / matches.length) : 76;
    return { total: matches.length, winRate, avgConf, wonCount: won.length };
  }, [matches]);

  const featured = useMemo(() => {
    const up = matches.filter((m) => m.status !== "won" && m.status !== "lost");
    const pool = up.length ? up : matches;
    return pool.length ? [...pool].sort((a, b) => (b.confidence || 0) - (a.confidence || 0))[0] : null;
  }, [matches]);

  const filtered = useMemo(() => {
    return matches.filter((m) => {
      const isFin = m.status === "won" || m.status === "lost";
      if (activeTab === "upcoming" && isFin) return false;
      if (activeTab === "archive" && !isFin) return false;
      if (selectedLeague !== "ALL") {
        const t = selectedLeague.toLowerCase();
        if (!(m.league_bg || "").toLowerCase().includes(t) && !(m.league_en || "").toLowerCase().includes(t)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const txt = [m.home_team_bg, m.home_team_en, m.away_team_bg, m.away_team_en, m.league_bg].join(" ").toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }, [matches, activeTab, selectedLeague, searchQuery]);

  const getOdd = (c) => Math.max(1.35, Math.min(3.4, Number(((100 / (c || 65)) * 1.15).toFixed(2))));

  const toggleSlip = (m) => {
    if (betSlip.some((b) => b.id === m.id)) setBetSlip(betSlip.filter((b) => b.id !== m.id));
    else setBetSlip([...betSlip, { id: m.id, home: lang === "bg" ? m.home_team_bg : m.home_team_en, away: lang === "bg" ? m.away_team_bg : m.away_team_en, pick: m.prediction_1x2, odd: getOdd(m.confidence) }]);
  };

  const totalOdds = betSlip.length ? Number(betSlip.reduce((a, b) => a * b.odd, 1).toFixed(2)) : 0;

  const handleShare = (m) => {
    const txt = "BTAGOL: " + m.home_team_bg + " vs " + m.away_team_bg + " | " + m.prediction_1x2 + " (" + m.confidence + "%)";
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    alert(lang === "bg" ? "Прогнозата е копирана!" : "Copied!");
  };

  const handleAddMatch = async (e) => {
    e.preventDefault();
    const payload = {
      external_id: Math.floor(Math.random() * 10000000),
      match_date: new Date(form.match_date).toISOString(),
      league_bg: form.league_bg, league_en: form.league_en,
      home_team_bg: form.home_team_bg, home_team_en: form.home_team_bg,
      away_team_bg: form.away_team_bg, away_team_en: form.away_team_bg,
      prediction_1x2: form.prediction_1x2, prediction_goals: form.prediction_goals,
      prediction_btts: form.prediction_btts, correct_score: form.correct_score,
      ht_ft: form.ht_ft, confidence: Number(form.confidence),
      analysis_bg: form.analysis_bg || "Анализ за " + form.home_team_bg + " - " + form.away_team_bg,
      analysis_en: form.analysis_bg || "Analysis for " + form.home_team_bg + " - " + form.away_team_bg,
    };
    const res = await fetch(SUPABASE_URL + "/rest/v1/matches", {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      alert(lang === "bg" ? "Мачът е добавен!" : "Added!");
      setForm({ ...form, home_team_bg: "", away_team_bg: "", analysis_bg: "" });
      fetchMatches();
    }
  };

    const t = {
    bg: darkMode ? "#0b111e" : "#f1f5f9", card: darkMode ? "#131c2e" : "#ffffff",
    border: darkMode ? "#22304a" : "#cbd5e1", text: darkMode ? "#f1f5f9" : "#0f172a",
    muted: darkMode ? "#94a3b8" : "#64748b", accent: "#10b981", inp: darkMode ? "#0d1525" : "#f8fafc",
  };
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString("bg-BG", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");
  const btn = (act) => ({ padding: "8px 14px", borderRadius: "8px", border: "1px solid " + (act ? t.accent : t.border), background: act ? t.accent : t.inp, color: act ? "#052e16" : t.text, fontWeight: "700", fontSize: "13px", cursor: "pointer" });
  const inp = { padding: "10px", borderRadius: "8px", border: "1px solid " + t.border, background: t.inp, color: t.text, fontSize: "14px", width: "100%", boxSizing: "border-box" };

  return h("div", { style: { minHeight: "100vh", backgroundColor: t.bg, color: t.text, fontFamily: "system-ui, sans-serif" } },
    h("header", { style: { backgroundColor: t.card, borderBottom: "1px solid " + t.border, position: "sticky", top: 0, zIndex: 40 } },
      h("div", { style: { maxWidth: "1280px", margin: "0 auto", padding: "14px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px" } },
        h("div", { style: { display: "flex", alignItems: "center", gap: "12px" } },
          h("div", { style: { width: "40px", height: "40px", borderRadius: "10px", background: t.accent, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", color: "#052e16" } }, "BG"),
          h("div", null,
            h("div", { style: { fontSize: "20px", fontWeight: "800" } }, "BTAGOL ", h("span", { style: { fontSize: "11px", color: t.accent, border: "1px solid " + t.accent, padding: "2px 6px", borderRadius: "6px" } }, "AI MODEL")),
            h("div", { style: { fontSize: "12px", color: t.muted } }, lang === "bg" ? "Алгоритмични футболни прогнози и анализи" : "Algorithmic Football Predictions")
          )
        ),
        h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
          h("button", { onClick: fetchMatches, style: btn(false) }, lang === "bg" ? "Обнови" : "Refresh"),
          h("button", { onClick: () => setDarkMode(!darkMode), style: btn(false) }, darkMode ? (lang === "bg" ? "Светъл" : "Light") : (lang === "bg" ? "Тъмен" : "Dark")),
          h("button", { onClick: () => setLang(lang === "bg" ? "en" : "bg"), style: btn(false) }, lang === "bg" ? "EN" : "BG"),
          h("button", { onClick: () => setShowAdmin(true), style: { ...btn(false), background: "#1e293b", color: "#fff" } }, lang === "bg" ? "Админ" : "Admin")
        )
      )
    ),
    h("main", { style: { maxWidth: "1280px", margin: "0 auto", padding: "24px 20px" } },
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "14px", marginBottom: "24px" } },
        [
          { l: lang === "bg" ? "Активни прогнози" : "Predictions", v: stats.total, c: t.text },
          { l: lang === "bg" ? "Успеваемост" : "Win Rate", v: stats.winRate + "%", c: t.accent },
          { l: lang === "bg" ? "Средна увереност" : "Avg Confidence", v: stats.avgConf + "%", c: "#38bdf8" },
          { l: lang === "bg" ? "Познати мачове" : "Won", v: stats.wonCount, c: "#fbbf24" },
        ].map((s, i) => h("div", { key: i, style: { background: t.card, border: "1px solid " + t.border, borderRadius: "12px", padding: "16px" } },
          h("div", { style: { fontSize: "12px", color: t.muted, marginBottom: "4px" } }, s.l),
          h("div", { style: { fontSize: "24px", fontWeight: "800", color: s.c } }, s.v)
        ))
      ),
      featured && h("div", { style: { background: "linear-gradient(135deg, rgba(16,185,129,0.18), rgba(19,28,46,0.95))", border: "1px solid rgba(16,185,129,0.5)", borderRadius: "16px", padding: "20px", marginBottom: "24px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "16px" } },
        h("div", null,
          h("span", { style: { background: t.accent, color: "#052e16", fontWeight: "800", fontSize: "11px", padding: "4px 8px", borderRadius: "6px" } }, lang === "bg" ? "ТОП ПРОГНОЗА НА ДЕНЯ" : "TOP PICK"),
          h("div", { style: { fontSize: "12px", color: t.muted, marginTop: "6px" } }, (lang === "bg" ? featured.league_bg : featured.league_en) + " • " + fmtDate(featured.match_date)),
          h("h2", { style: { margin: "6px 0", fontSize: "22px" } }, featured.home_team_bg, h("span", { style: { color: t.accent } }, " VS "), featured.away_team_bg),
          h("div", { style: { fontSize: "14px" } }, "Знак: ", h("strong", { style: { color: t.accent } }, featured.prediction_1x2), " • Увереност: ", h("strong", null, featured.confidence + "%"))
        ),
        h("div", { style: { display: "flex", gap: "10px" } },
          h("button", { onClick: () => setModalMatch(featured), style: btn(true) }, lang === "bg" ? "Виж анализ" : "Analysis"),
          h("button", { onClick: () => toggleSlip(featured), style: btn(false) }, betSlip.some((b) => b.id === featured.id) ? "Във фиша" : "+ Добави във фиш")
        )
      ),
      h("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "12px", marginBottom: "18px" } },
        h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } }, LEAGUES.map((l) => h("button", { key: l.id, onClick: () => setSelectedLeague(l.id), style: { ...btn(selectedLeague === l.id), borderRadius: "99px" } }, lang === "bg" ? l.bg : l.en))),
        h("input", { type: "text", value: searchQuery, onChange: (e) => setSearchQuery(e.target.value), placeholder: lang === "bg" ? "Търси отбор..." : "Search team...", style: { ...inp, width: "240px" } })
      ),
      h("div", { style: { display: "flex", gap: "8px", borderBottom: "1px solid " + t.border, paddingBottom: "12px", marginBottom: "20px" } },
        [{ id: "upcoming", bg: "Предстоящи", en: "Upcoming" }, { id: "all", bg: "Всички мачове", en: "All" }, { id: "archive", bg: "Архив", en: "Archive" }].map((tab) =>
          h("button", { key: tab.id, onClick: () => setActiveTab(tab.id), style: { padding: "8px 16px", borderRadius: "8px", border: "none", background: activeTab === tab.id ? "rgba(16,185,129,0.2)" : "transparent", color: activeTab === tab.id ? t.accent : t.muted, fontWeight: "700", cursor: "pointer" } }, lang === "bg" ? tab.bg : tab.en)
        )
      ),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "24px", alignItems: "start" } },
        h("div", { style: { gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "14px" } },
          loading ? h("div", { style: { padding: "40px", textAlign: "center", background: t.card, borderRadius: "12px" } }, "Зареждане...") :
          filtered.length === 0 ? h("div", { style: { padding: "40px", textAlign: "center", background: t.card, borderRadius: "12px", border: "1px solid " + t.border } }, lang === "bg" ? "Няма намерени мачове. Добавете прогноза през бутон Админ." : "No matches found.") :
          filtered.map((m) => {
            const inSlip = betSlip.some((b) => b.id === m.id);
            return h("div", { key: m.id, style: { background: t.card, border: "1px solid " + (inSlip ? t.accent : t.border), borderRadius: "14px", padding: "18px" } },
              h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "12px", color: t.muted, marginBottom: "10px" } },
                h("span", null, (lang === "bg" ? m.league_bg : m.league_en) + " • " + fmtDate(m.match_date)),
                m.status === "won" && h("span", { style: { color: t.accent, fontWeight: "700" } }, "ПОЗНАТ (" + m.actual_score + ")"),
                m.status === "lost" && h("span", { style: { color: "#ef4444", fontWeight: "700" } }, "НЕПОЗНАТ (" + m.actual_score + ")")
              ),
              h("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px" } },
                h("div", { style: { fontSize: "18px", fontWeight: "800" } }, m.home_team_bg, h("span", { style: { color: t.muted, fontWeight: "400" } }, " vs "), m.away_team_bg),
                h("div", { style: { display: "flex", gap: "8px" } },
                  h("span", { style: { background: "rgba(16,185,129,0.15)", color: t.accent, padding: "5px 10px", borderRadius: "8px", fontWeight: "800" } }, "Знак: " + m.prediction_1x2 + " (@" + getOdd(m.confidence) + ")"),
                  h("span", { style: { background: t.inp, border: "1px solid " + t.border, padding: "5px 10px", borderRadius: "8px", fontSize: "13px" } }, "Точен: " + m.correct_score)
                )
              ),
              h("div", { style: { marginBottom: "12px" } },
                h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" } },
                  h("span", { style: { color: t.muted } }, m.prediction_goals),
                  h("span", { style: { color: t.accent, fontWeight: "700" } }, "Увереност: " + m.confidence + "%")
                ),
                h("div", { style: { width: "100%", height: "6px", background: t.inp, borderRadius: "99px", overflow: "hidden" } }, h("div", { style: { width: (m.confidence || 65) + "%", height: "100%", background: t.accent } }))
              ),
              h("div", { style: { display: "flex", justifyContent: "space-between", paddingTop: "12px", borderTop: "1px solid " + t.border } },
                h("div", { style: { display: "flex", gap: "8px" } },
                  h("button", { onClick: () => setModalMatch(m), style: btn(false) }, lang === "bg" ? "Анализ" : "Analysis"),
