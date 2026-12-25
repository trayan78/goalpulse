"use client";
import React, { useState, useEffect, useMemo } from "react";

const PROJECT_REF = "duprptfguoljrivmmgfv";
const SUPABASE_URL = "https://" + PROJECT_REF + ".supabase.co";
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
  const [selectedMatchModal, setSelectedMatchModal] = useState(null);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminAuth, setAdminAuth] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [newMatch, setNewMatch] = useState({
    league_bg: "Висша лига",
    league_en: "Premier League",
    home_team_bg: "",
    away_team_bg: "",
    match_date: new Date().toISOString().slice(0, 16),
    prediction_1x2: "1",
    prediction_goals: "Над 2.5 / Over 2.5",
    prediction_btts: "Да / Yes",
    correct_score: "2:1",
    ht_ft: "1/1",
    confidence: 78,
    analysis_bg: "",
  });

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/matches?select=*&order=match_date.desc`, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMatches(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMatches(); }, []);

  const stats = useMemo(() => {
    const finished = matches.filter((m) => m.status === "won" || m.status === "lost");
    const won = matches.filter((m) => m.status === "won");
    const winRate = finished.length > 0 ? Math.round((won.length / finished.length) * 100) : 78;
    const avgConf = matches.length > 0 ? Math.round(matches.reduce((a, m) => a + (m.confidence || 70), 0) / matches.length) : 76;
    return { total: matches.length, winRate, avgConf, wonCount: won.length };
  }, [matches]);

  const featuredMatch = useMemo(() => {
    const upcoming = matches.filter((m) => m.status !== "won" && m.status !== "lost");
    const pool = upcoming.length > 0 ? upcoming : matches;
    return pool.length > 0 ? [...pool].sort((a, b) => (b.confidence || 0) - (a.confidence || 0))[0] : null;
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      const isFinished = m.status === "won" || m.status === "lost";
      if (activeTab === "upcoming" && isFinished) return false;
      if (activeTab === "archive" && !isFinished) return false;
      if (selectedLeague !== "ALL") {
        const target = selectedLeague.toLowerCase();
        if (!(m.league_bg || "").toLowerCase().includes(target) && !(m.league_en || "").toLowerCase().includes(target)) return false;
      }
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const text = `${m.home_team_bg} ${m.home_team_en} ${m.away_team_bg} ${m.away_team_en} ${m.league_bg}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [matches, activeTab, selectedLeague, searchQuery]);

  const getOdd = (conf) => Math.max(1.35, Math.min(3.4, Number(((100 / (conf || 65)) * 1.15).toFixed(2))));

  const toggleSlip = (m) => {
    if (betSlip.some((b) => b.id === m.id)) {
      setBetSlip(betSlip.filter((b) => b.id !== m.id));
    } else {
      setBetSlip([...betSlip, {
        id: m.id,
        home: lang === "bg" ? m.home_team_bg : m.home_team_en,
        away: lang === "bg" ? m.away_team_bg : m.away_team_en,
        pick: m.prediction_1x2,
        odd: getOdd(m.confidence),
      }]);
    }
  };

  const totalOdds = betSlip.length === 0 ? 0 : Number(betSlip.reduce((a, b) => a * b.odd, 1).toFixed(2));

  const handleShare = (m) => {
    const text = `BTAGOL: ${m.home_team_bg} vs ${m.away_team_bg} | ${m.prediction_1x2} (${m.confidence}%)`;
    navigator.clipboard.writeText(text);
    alert(lang === "bg" ? "Прогнозата е копирана!" : "Copied!");
  };

  const handleAddMatch = async (e) => {
    e.preventDefault();
    const payload = {
      external_id: Math.floor(Math.random() * 10000000),
      match_date: new Date(newMatch.match_date).toISOString(),
      league_bg: newMatch.league_bg,
      league_en: newMatch.league_en,
      home_team_bg: newMatch.home_team_bg,
      home_team_en: newMatch.home_team_bg,
      away_team_bg: newMatch.away_team_bg,
      away_team_en: newMatch.away_team_bg,
      prediction_1x2: newMatch.prediction_1x2,
      prediction_goals: newMatch.prediction_goals,
      prediction_btts: newMatch.prediction_btts,
      correct_score: newMatch.correct_score,
      ht_ft: newMatch.ht_ft,
      confidence: Number(newMatch.confidence),
      analysis_bg: newMatch.analysis_bg || `Анализ за ${newMatch.home_team_bg} - ${newMatch.away_team_bg}`,
      analysis_en: newMatch.analysis_bg || `Analysis for ${newMatch.home_team_bg} - ${newMatch.away_team_bg}`,
    };
    const res = await fetch(`${SUPABASE_URL}/rest/v1/matches`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      alert("Добавено!");
      setNewMatch({ ...newMatch, home_team_bg: "", away_team_bg: "", analysis_bg: "" });
      fetchMatches();
    }
  };

  const t = {
    bg: darkMode ? "#0b111e" : "#f1f5f9",
    card: darkMode ? "#131c2e" : "#ffffff",
    border: darkMode ? "#22304a" : "#cbd5e1",
    text: darkMode ? "#f1f5f9" : "#0f172a",
    muted: darkMode ? "#94a3b8" : "#64748b",
    accent: "#10b981",
    inp: darkMode ? "#0d1525" : "#f8fafc",
  };

  const fmtDate = (iso) => iso ? new Date(iso).toLocaleString("bg-BG", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div style={{ minHeight: "100vh", backgroundColor: t.bg, color: t.text, fontFamily: "system-ui, sans-serif" }}>
      <header style={{ backgroundColor: t.card, borderBottom: `1px solid ${t.border}`, position: "sticky", top: 0, zIndex: 40 }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "14px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#10b981", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", color: "#052e16" }}>BG</div>
            <div>
              <div style={{ fontSize: "20px", fontWeight: "800" }}>BTAGOL <span style={{ fontSize: "11px", color: t.accent, border: `1px solid ${t.accent}`, padding: "2px 6px", borderRadius: "6px" }}>AI</span></div>
              <div style={{ fontSize: "12px", color: t.muted }}>{lang === "bg" ? "Алгоритмични футболни прогнози" : "Algorithmic Football Predictions"}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={fetchMatches} style={{ padding: "8px 12px", borderRadius: "8px", border: `1px solid ${t.border}`, background: t.inp, color: t.text, cursor: "pointer" }}>{lang === "bg" ? "Обнови" : "Refresh"}</button>
            <button onClick={() => setDarkMode(!darkMode)} style={{ padding: "8px 12px", borderRadius: "8px", border: `1px solid ${t.border}`, background: t.inp, color: t.text, cursor: "pointer" }}>{darkMode ? "Светъл" : "Тъмен"}</button>
            <button onClick={() => setLang(lang === "bg" ? "en" : "bg")} style={{ padding: "8px 12px", borderRadius: "8px", border: `1px solid ${t.border}`, background: t.inp, color: t.text, cursor: "pointer", fontWeight: "700" }}>{lang === "bg" ? "EN" : "BG"}</button>
            <button onClick={() => setShowAdminModal(true)} style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: "#1e293b", color: "#fff", cursor: "pointer" }}>{lang === "bg" ? "Админ" : "Admin"}</button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: "1280px", margin: "0 auto", padding: "24px 20px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "14px", marginBottom: "24px" }}>
          <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: "12px", padding: "16px" }}>
            <div style={{ fontSize: "12px", color: t.muted }}>{lang === "bg" ? "Прогнози" : "Predictions"}</div>
            <div style={{ fontSize: "24px", fontWeight: "800" }}>{stats.total}</div>
          </div>
          <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: "12px", padding: "16px" }}>
            <div style={{ fontSize: "12px", color: t.muted }}>{lang === "bg" ? "Успеваемост" : "Win Rate"}</div>
            <div style={{ fontSize: "24px", fontWeight: "800", color: t.accent }}>{stats.winRate}%</div>
          </div>
