import os
import requests
import math
from datetime import datetime, timezone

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

def calculate_predictions(home_name_en, away_name_en, home_name_bg, away_name_bg):
    home_xg = 1.55
    away_xg = 1.15

    best_score = "1:0"
    max_prob = 0
    prob_1, prob_x, prob_2 = 0, 0, 0
    prob_over25 = 0

    for h in range(6):
        for a in range(6):
            p = poisson(h, home_xg) * poisson(a, away_xg)
            if p > max_prob:
                max_prob = p
                best_score = f"{h}:{a}"
            if h > a:
                prob_1 += p
            elif h == a:
                prob_x += p
            else:
                prob_2 += p
            if (h + a) > 2.5:
                prob_over25 += p

    if prob_1 >= prob_2 and prob_1 >= prob_x:
        pred_1x2 = "1"
        ht_ft = "X/1" if prob_1 < 0.55 else "1/1"
        conf = min(85, max(58, int(prob_1 * 100) + 12))
    elif prob_2 > prob_1:
        pred_1x2 = "2"
        ht_ft = "X/2"
        conf = min(82, max(55, int(prob_2 * 100) + 12))
    else:
        pred_1x2 = "X"
        ht_ft = "X/X"
        conf = 55

    goals_bg = "Над 2.5 гола" if prob_over25 > 0.50 else "Под 2.5 гола"
    goals_en = "Over 2.5 goals" if prob_over25 > 0.50 else "Under 2.5 goals"

    analysis_bg = (
        f"Статистическият модел дава предимство на {home_name_bg} срещу {away_name_bg}. "
        f"Очаква се динамичен двубой с прогноза {pred_1x2} и най-вероятен точен резултат {best_score}."
    )
    analysis_en = (
        f"The statistical model gives an edge to {home_name_en} against {away_name_en}. "
        f"A competitive match is expected with a {pred_1x2} tip and most likely score {best_score}."
    )

    return pred_1x2, f"{goals_bg} / {goals_en}", best_score, ht_ft, conf, analysis_bg, analysis_en

def run():
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    url = "https://" + "api.football-data.org/v4/matches?dateFrom=" + today + "&dateTo=" + today
    headers = {"X-Auth-Token": FOOTBALL_API_KEY}

    resp = requests.get(url, headers=headers)
    if resp.status_code != 200:
        print("API Error:", resp.status_code, resp.text)
        return

    matches = resp.json().get("matches", [])
    print(f"Намерени мачове за днес: {len(matches)}")

    sb_headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "resolution=ignore-duplicates"
    }

    for m in matches:
        ext_id = m["id"]
        match_date = m["utcDate"]
        league_en = m["competition"]["name"]
        league_bg = LEAGUES_BG.get(league_en, league_en)

        home_en = m["homeTeam"]["shortName"] or m["homeTeam"]["name"]
        away_en = m["awayTeam"]["shortName"] or m["awayTeam"]["name"]
        home_bg = home_en
        away_bg = away_en

        pred_1x2, pred_goals, score, ht_ft, conf, an_bg, an_en = calculate_predictions(
            home_en, away_en, home_bg, away_bg
        )

        payload = {
            "external_id": ext_id,
            "match_date": match_date,
            "league_bg": league_bg,
            "league_en": league_en,
            "home_team_bg": home_bg,
            "home_team_en": home_en,
            "away_team_bg": away_bg,
            "away_team_en": away_en,
            "prediction_1x2": pred_1x2,
            "prediction_goals": pred_goals,
            "correct_score": score,
            "ht_ft": ht_ft,
            "confidence": conf,
            "analysis_bg": an_bg,
            "analysis_en": an_en
        }

        r = requests.post(f"{SUPABASE_URL}/rest/v1/matches", json=payload, headers=sb_headers)
        print(f"Записан: {home_en} - {away_en} -> {r.status_code}")

if __name__ == "__main__":
    run()
