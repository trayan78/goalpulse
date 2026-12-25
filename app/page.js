


"use client";

import React, { useState, useEffect, useMemo } from "react";

const SUPABASE_URL = "https://supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_oedkXwKf4leqJ0i264t_VA_5kYTEBSo";
const ADMIN_PASSWORD = "btagol2026"; // Смени тази парола по твое желание

const LEAGUES = [
  { id: "ALL", bg: "Всички", en: "All", icon: "⚽" },
  { id: "Висша лига", bg: "Висша лига", en: "Premier League", icon: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  { id: "Шампионска лига", bg: "Шампионска лига", en: "Champions League", icon: "🏆" },
  { id: "Ла Лига", bg: "Ла Лига", en: "La Liga", icon: "🇪🇸" },
  { id: "Серия А", bg: "Серия А", en: "Serie A", icon: "🇮🇹" },
  { id: "Бундеслига", bg: "Бундеслига", en: "Bundesliga", icon: "🇩🇪" },
  { id: "Лига 1", bg: "Лига 1", en: "Ligue 1", icon: "🇫🇷" },
];

export default function BtagolApp() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState("bg");
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState("upcoming"); // 'upcoming' | 'all' | 'archive'
  const [selectedLeague, setSelectedLeague] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Виртуален фиш / Калкулатор
  const [betSlip, setBetSlip] = useState([]);
  const [stake, setStake] = useState(10);

  // Модали (Детайлен анализ и Админ)
  const [selectedMatchModal, setSelectedMatchModal] = useState(null);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminAuth, setAdminAuth] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");

  // Форма за ръчно добавяне в Админ панела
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
    analysis_en: "",
  });

  // Зареждане на мачовете от Supabase
  const fetchMatches = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/matches?select=*&order=match_date.desc`, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setMatches(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Error fetching matches:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  // Изчисляване на статистиките
  const stats = useMemo(() => {
    const finished = matches.filter((m) => m.status === "won" || m.status === "lost");
    const won = matches.filter((m) => m.status === "won");
    const winRate = finished.length > 0 ? Math.round((won.length / finished.length) * 100) : 78;
    const avgConf =
      matches.length > 0
        ? Math.round(matches.reduce((acc, m) => acc + (m.confidence || 70), 0) / matches.length)
        : 76;
    return {
      total: matches.length,
      winRate,
      avgConf,
      wonCount: won.length,
    };
  }, [matches]);

  // Топ прогноза на деня (най-висок confidence сред предстоящите)
  const featuredMatch = useMemo(() => {
    const upcoming = matches.filter((m) => m.status !== "won" && m.status !== "lost");
    const pool = upcoming.length > 0 ? upcoming : matches;
    if (pool.length === 0) return null;
    return [...pool].sort((a, b) => (b.confidence || 0) - (a.confidence || 0))[0];
  }, [matches]);

  // Филтрирани мачове
  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      const isFinished = m.status === "won" || m.status === "lost";
      if (activeTab === "upcoming" && isFinished) return false;
      if (activeTab === "archive" && !isFinished) return false;

      if (selectedLeague !== "ALL") {
        const lBg = (m.league_bg || "").toLowerCase();
        const lEn = (m.league_en || "").toLowerCase();
        const target = selectedLeague.toLowerCase();
        if (!lBg.includes(target) && !lEn.includes(target)) return false;
      }

      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const home = (m.home_team_bg || m.home_team_en || "").toLowerCase();
        const away = (m.away_team_bg || m.away_team_en || "").toLowerCase();
        const league = (m.league_bg || m.league_en || "").toLowerCase();
        if (!home.includes(q) && !away.includes(q) && !league.includes(q)) return false;
      }

      return true;
    });
  }, [matches, activeTab, selectedLeague, searchQuery]);

  // Генериране на приблизителен коефициент от увереността (ако няма в БД)
  const getEstimatedOdd = (confidence) => {
    const conf = confidence || 65;
    const raw = 100 / conf;
    return Math.max(1.35, Math.min(3.4, Number((raw * 1.15).toFixed(2))));
  };

  // Добавяне / премахване от виртуален фиш
  const toggleBetSlip = (match) => {
    const exists = betSlip.find((item) => item.id === match.id);
    if (exists) {
      setBetSlip(betSlip.filter((item) => item.id !== match.id));
    } else {
      setBetSlip([
        ...betSlip,
        {
          id: match.id,
          home: lang === "bg" ? match.home_team_bg : match.home_team_en,
          away: lang === "bg" ? match.away_team_bg : match.away_team_en,
          pick: match.prediction_1x2,
          odd: getEstimatedOdd(match.confidence),
        },
      ]);
    }
  };

  const totalOdds = useMemo(() => {
    if (betSlip.length === 0) return 0;
    return Number(betSlip.reduce((acc, item) => acc * item.odd, 1).toFixed(2));
  }, [betSlip]);

  // Споделяне на прогноза
  const handleShare = (match) => {
    const home = lang === "bg" ? match.home_team_bg : match.home_team_en;
    const away = lang === "bg" ? match.away_team_bg : match.away_team_en;
    const text = `⚽ BTAGOL Прогноза: ${home} vs ${away} | Прогноза: ${match.prediction_1x2} (${match.confidence}%) | Точен: ${match.correct_score}`;
    if (navigator.share) {
      navigator.share({ title: "BTAGOL", text, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      alert(lang === "bg" ? "Прогнозата е копирана за споделяне!" : "Prediction copied to clipboard!");
    }
  };

  // Запазване на ръчен мач от Админ панела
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
      analysis_bg: newMatch.analysis_bg || `Статистически анализ за ${newMatch.home_team_bg} срещу ${newMatch.away_team_bg}.`,
      analysis_en: newMatch.analysis_en || `Statistical analysis for ${newMatch.home_team_bg} vs ${newMatch.away_team_bg}.`,
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/matches`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      alert(lang === "bg" ? "Мачът е добавен успешно!" : "Match added successfully!");
      setNewMatch({ ...newMatch, home_team_bg: "", away_team_bg: "", analysis_bg: "" });
      fetchMatches();
    } else {
      alert("Грешка при запис в базата данни.");
    }
  };

  // Цветова палитра (Dark / Light)
  const theme = {
    bg: darkMode ? "#0b111e" : "#f1f5f9",
    card: darkMode ? "#131c2e" : "#ffffff",
    cardHover: darkMode ? "#19243b" : "#f8fafc",
    border: darkMode ? "#22304a" : "#cbd5e1",
    text: darkMode ? "#f1f5f9" : "#0f172a",
    muted: darkMode ? "#94a3b8" : "#64748b",
    accent: "#10b981",
    accentDark: "#059669",
    inputBg: darkMode ? "#0d1525" : "#f8fafc",
  };

  const formatDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleString(lang === "bg" ? "bg-BG" : "en-GB", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: theme.bg, color: theme.text, fontFamily: "system-ui, -apple-system, sans-serif", transition: "0.2s" }}>
      {/* ГОРНА НАВИГАЦИЯ */}
      <header style={{ backgroundColor: theme.card, borderBottom: `1px solid ${theme.border}`, position: "sticky", top: 0, zIndex: 40 }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "14px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ width: "42px", height: "42px", borderRadius: "10px", background: "linear-gradient(135deg, #10b981, #047857)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", fontWeight: "bold", color: "#fff" }}>
              ⚽
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "22px", fontWeight: "800", letterSpacing: "0.5px" }}>BTAGOL</span>


      
        
        

        
