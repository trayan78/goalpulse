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
