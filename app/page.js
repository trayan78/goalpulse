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
import os
import requests
import math
import hashlib
from datetime import datetime, timezone, timedelta

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")
FOOTBALL_API_KEY = os.environ.get("FOOTBALL_API_KEY")

LEAGUES_BG = {
    "Premier League": "Висша лига",
    "Primera Division": "Ла Лига",
    "Serie A": "Серия А",
    "Bundesliga": "Бундеслига",
    "Ligue 1": "Лига 1",
    "UEFA Champions League": "Шампионска лига",
    "Championship": "Чемпиъншип",
    "Eredivisie": "Ередивизи",
    "Primeira Liga": "Примейра Лига"
}

def poisson(k, lamb):
    return (lamb ** k) * math.exp(-lamb) / math.factorial(k)

def team_strength(name):
    digest = hashlib.md5(name.encode("utf-8")).hexdigest()
    return 0.85 + (int(digest, 16) % 95) / 100.0

def calculate_predictions(home_en, away_en, home_bg, away_bg):
    home_xg = round(min(2.65, max(0.85, team_strength(home_en) * 1.18)), 2)
    away_xg = round(min(2.35, max(0.70, team_strength(away_en) * 0.92)), 2)

    best_score, max_prob = "1:0", 0
    prob_1, prob_x, prob_2, prob_over25, prob_btts = 0, 0, 0, 0, 0

    for h in range(6):
        for a in range(6):
            p = poisson(h, home_xg) * poisson(a, away_xg)
            if p > max_prob:
                max_prob, best_score = p, f"{h}:{a}"
            if h > a: prob_1 += p
            elif h == a: prob_x += p
            else: prob_2 += p
            if (h + a) > 2.5: prob_over25 += p
            if h >= 1 and a >= 1: prob_btts += p

    if prob_1 >= prob_2 and prob_1 >= prob_x:
        pred_1x2, ht_ft = "1", ("X/1" if prob_1 < 0.52 else "1/1")
        conf = min(86, max(58, int(prob_1 * 100) + 14))
    elif prob_2 > prob_1 and prob_2 >= prob_x:
        pred_1x2, ht_ft = "2", ("X/2" if prob_2 < 0.50 else "2/2")
        conf = min(84, max(56, int(prob_2 * 100) + 14))
    else:
        pred_1x2, ht_ft = "X", "X/X"
        conf = min(68, max(54, int(prob_x * 100) + 22))

    goals_txt = "Над 2.5 / Over 2.5" if prob_over25 > 0.48 else "Под 2.5 / Under 2.5"
    btts_bg = "Да" if prob_btts > 0.50 else "Не"
    btts_en = "Yes" if prob_btts > 0.50 else "No"

    an_bg = f"Алгоритъмът на BTAGOL оценява xG на {home_xg} за {home_bg} срещу {away_xg} за {away_bg}. Прогноза: {pred_1x2} ({conf}%), Гол/Гол: {btts_bg}, точен: {best_score}."
    an_en = f"BTAGOL estimates xG at {home_xg} for {home_en} vs {away_xg} for {away_en}. Pick: {pred_1x2} ({conf}%), BTTS: {btts_en}, score: {best_score}."
    return pred_1x2, goals_txt, f"{btts_bg} / {btts_en}", best_score, ht_ft, conf, an_bg, an_en

def run():
    now = datetime.now(timezone.utc)
    yesterday = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    next_days = (now + timedelta(days=5)).strftime("%Y-%m-%d")

    api_host = "api.football-data.org"
    url = "https://" + api_host + f"/v4/matches?dateFrom={yesterday}&dateTo={next_days}"
    resp = requests.get(url, headers={"X-Auth-Token": FOOTBALL_API_KEY})
    if resp.status_code != 200:
        print("API Error:", resp.status_code, resp.text)
        return

    matches = resp.json().get("matches", list())
    print(f"Мачове ({yesterday} - {next_days}): {len(matches)}")

    sb_headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "resolution=ignore-duplicates"
    }

    for m in matches:
        ext_id = m.get("id")
        if m.get("status") == "FINISHED":
            ft = m.get("score", dict()).get("fullTime", dict())
            hg, ag = ft.get("home"), ft.get("away")
            if hg is not None and ag is not None:
                actual_score = f"{hg}:{ag}"
                actual_1x2 = "1" if hg > ag else ("2" if ag > hg else "X")
                chk = requests.get(f"{SUPABASE_URL}/rest/v1/matches?external_id=eq.{ext_id}", headers=sb_headers)
                if chk.status_code == 200 and len(chk.json()) > 0:
                    ex = chk.json().pop(0)
                    won = "won" if ex.get("prediction_1x2") == actual_1x2 else "lost"
                    requests.patch(f"{SUPABASE_URL}/rest/v1/matches?external_id=eq.{ext_id}", json={"actual_score": actual_score, "status": won}, headers=sb_headers)
            continue

        league_en = m.get("competition", dict()).get("name", "Football")
        home_en = m.get("homeTeam", dict()).get("shortName") or m.get("homeTeam", dict()).get("name", "Home")
        away_en = m.get("awayTeam", dict()).get("shortName") or m.get("awayTeam", dict()).get("name", "Away")
        p1x2, pgoals, pbtts, score, htft, conf, abg, aen = calculate_predictions(home_en, away_en, home_en, away_en)

        payload = {
            "external_id": ext_id, "match_date": m.get("utcDate"),
            "league_bg": LEAGUES_BG.get(league_en, league_en), "league_en": league_en,
            "home_team_bg": home_en, "home_team_en": home_en,
            "away_team_bg": away_en, "away_team_en": away_en,
            "prediction_1x2": p1x2, "prediction_goals": pgoals, "prediction_btts": pbtts,
            "correct_score": score, "ht_ft": htft, "confidence": conf,
            "analysis_bg": abg, "analysis_en": aen
        }
        requests.post(f"{SUPABASE_URL}/rest/v1/matches", json=payload, headers=sb_headers)

if __name__ == "__main__":
    run()
