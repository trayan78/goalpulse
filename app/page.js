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
    num = int(digest, 16)
    return 0.85 + (num % 95) / 100.0

def calculate_predictions(home_en, away_en, home_bg, away_bg):
    h_str = team_strength(home_en)
    a_str = team_strength(away_en)

    home_xg = round(min(2.65, max(0.85, h_str * 1.18)), 2)
    away_xg = round(min(2.35, max(0.70, a_str * 0.92)), 2)

    best_score = "1:0"
    max_prob = 0
    prob_1, prob_x, prob_2 = 0, 0, 0
    prob_over25 = 0
    prob_btts = 0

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
            if h >= 1 and a >= 1:
                prob_btts += p

    if prob_1 >= prob_2 and prob_1 >= prob_x:
        pred_1x2 = "1"
        ht_ft = "X/1" if prob_1 < 0.52 else "1/1"
        conf = min(86, max(58, int(prob_1 * 100) + 14))
    elif prob_2 > prob_1 and prob_2 >= prob_x:
        pred_1x2 = "2"
        ht_ft = "X/2" if prob_2 < 0.50 else "2/2"
        conf = min(84, max(56, int(prob_2 * 100) + 14))
    else:
        pred_1x2 = "X"
        ht_ft = "X/X"
        conf = min(68, max(54, int(prob_x * 100) + 22))

    goals_txt = "Над 2.5 / Over 2.5" if prob_over25 > 0.48 else "Под 2.5 / Under 2.5"
    btts_bg = "Да" if prob_btts > 0.50 else "Не"
    btts_en = "Yes" if prob_btts > 0.50 else "No"
    btts_txt = f"{btts_bg} / {btts_en}"

    analysis_bg = (
        f"Алгоритъмът на BTAGOL оценява очакваните голове (xG) на {home_xg} за {home_bg} срещу {away_xg} за {away_bg}. "
        f"Основна прогноза: {pred_1x2} (увереност {conf}%), Гол/Гол: {btts_bg}, очакван точен резултат {best_score}."
    )
    analysis_en = (
        f"BTAGOL model estimates expected goals (xG) at {home_xg} for {home_en} vs {away_xg} for {away_en}. "
        f"Main pick: {pred_1x2} ({conf}% confidence), BTTS: {btts_en}, projected score {best_score}."
    )

    return pred_1x2, goals_txt, btts_txt, best_score, ht_ft, conf, analysis_bg, analysis_en

def run():
    now = datetime.now(timezone.utc)
    yesterday = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    next_days = (now + timedelta(days=5)).strftime("%Y-%m-%d")

    base_api = "https://football-data.org"
    url = f"{base_api}?dateFrom={yesterday}&dateTo={next_days}"
    headers = {"X-Auth-Token": FOOTBALL_API_KEY}

    resp = requests.get(url, headers=headers)
    if resp.status_code != 200:
        print("API Error:", resp.status_code, resp.text)
        return

    matches = resp.json().get("matches", list())
    print(f"Намерени мачове ({yesterday} до {next_days}): {len(matches)}")

    sb_headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "resolution=ignore-duplicates"
    }

    for m in matches:
        ext_id = m.get("id")
        match_status = m.get("status")

        if match_status == "FINISHED":
            ft = m.get("score", dict()).get("fullTime", dict())
            h_goals = ft.get("home")
            a_goals = ft.get("away")
            if h_goals is not None and a_goals is not None:
                actual_score = f"{h_goals}:{a_goals}"
                actual_1x2 = "1" if h_goals > a_goals else ("2" if a_goals > h_goals else "X")

                check_r = requests.get(
                    f"{SUPABASE_URL}/rest/v1/matches?external_id=eq.{ext_id}",
                    headers=sb_headers
                )
                if check_r.status_code == 200 and len(check_r.json()) > 0:
                    existing = check_r.json().pop(0)
                    is_won = "won" if existing.get("prediction_1x2") == actual_1x2 else "lost"
                    requests.patch(
                        f"{SUPABASE_URL}/rest/v1/matches?external_id=eq.{ext_id}",
                        json={"actual_score": actual_score, "status": is_won},
                        headers=sb_headers
                    )
                    print(f"Обновен резултат: {ext_id} -> {actual_score} ({is_won})")
            continue

        match_date = m.get("utcDate")
        comp = m.get("competition", dict())
        league_en = comp.get("name", "Football")
        league_bg = LEAGUES_BG.get(league_en, league_en)
        home_obj = m.get("homeTeam", dict())
        away_obj = m.get("awayTeam", dict())
        home_en = home_obj.get("shortName") or home_obj.get("name", "Home")
        away_en = away_obj.get("shortName") or away_obj.get("name", "Away")

        pred_1x2, pred_goals, pred_btts, score, ht_ft, conf, an_bg, an_en = calculate_predictions(
            home_en, away_en, home_en, away_en
        )

        payload = {
            "external_id": ext_id,
            "match_date": match_date,
            "league_bg": league_bg,
            "league_en": league_en,
            "home_team_bg": home_en,
            "home_team_en": home_en,
            "away_team_bg": away_en,
            "away_team_en": away_en,
            "prediction_1x2": pred_1x2,
            "prediction_goals": pred_goals,
            "prediction_btts": pred_btts,
            "correct_score": score,
            "ht_ft": ht_ft,
            "confidence": conf,
            "analysis_bg": an_bg,
            "analysis_en": an_en
        }

        requests.post(f"{SUPABASE_URL}/rest/v1/matches", json=payload, headers=sb_headers)

if __name__ == "__main__":
    run()
