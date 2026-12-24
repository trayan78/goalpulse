'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

const ADMIN_PASS = 'btagol2026';
const h = React.createElement;

export default function Home() {
  const [lang, setLang] = useState('bg');
  const [matches, setMatches] = useState([]);
  const [visitors, setVisitors] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const [showAdmin, setShowAdmin] = useState(false);
  const [isAdminAuth, setIsAdminAuth] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    match_date: new Date().toISOString().slice(0, 16),
    league_bg: '', league_en: '',
    home_team_bg: '', home_team_en: '',
    away_team_bg: '', away_team_en: '',
    prediction_1x2: '1',
    prediction_goals: 'Над 2.5 / Over 2.5',
    prediction_btts: 'Да / Yes',
    correct_score: '2:1',
    ht_ft: '1/1',
    confidence: 75,
    analysis_bg: '', analysis_en: '',
    status: 'pending', actual_score: ''
  });

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true);
    const { data } = await supabase.from('matches').select('*').order('match_date', { ascending: false }).limit(100);
    if (data) setMatches(data);
    const { data: vData } = await supabase.rpc('increment_visitors');
    if (vData) setVisitors(vData);
    setLoading(false);
  }  function handleLogin(e) {
    e.preventDefault();
    if (passInput === ADMIN_PASS) setIsAdminAuth(true);
    else alert(lang === 'bg' ? 'Грешна парола!' : 'Wrong password!');
  }

  function startEdit(m) {
    setEditId(m.id);
    setForm({
      match_date: m.match_date ? m.match_date.slice(0, 16) : new Date().toISOString().slice(0, 16),
      league_bg: m.league_bg || '', league_en: m.league_en || '',
      home_team_bg: m.home_team_bg || '', home_team_en: m.home_team_en || '',
      away_team_bg: m.away_team_bg || '', away_team_en: m.away_team_en || '',
      prediction_1x2: m.prediction_1x2 || '1',
      prediction_goals: m.prediction_goals || 'Над 2.5 / Over 2.5',
      prediction_btts: m.prediction_btts || 'Да / Yes',
      correct_score: m.correct_score || '1:0',
      ht_ft: m.ht_ft || 'X/1',
      confidence: m.confidence || 70,
      analysis_bg: m.analysis_bg || '', analysis_en: m.analysis_en || '',
      status: m.status || 'pending', actual_score: m.actual_score || ''
    });
    setShowAdmin(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveMatch(e) {
    e.preventDefault();
    const payload = { ...form, match_date: new Date(form.match_date).toISOString(), confidence: Number(form.confidence), is_manual: true };
    if (editId) await supabase.from('matches').update(payload).eq('id', editId);
    else await supabase.from('matches').insert([payload]);
    setEditId(null);
    setForm({
      match_date: new Date().toISOString().slice(0, 16),
      league_bg: '', league_en: '', home_team_bg: '', home_team_en: '',
      away_team_bg: '', away_team_en: '', prediction_1x2: '1',
      prediction_goals: 'Над 2.5 / Over 2.5', prediction_btts: 'Да / Yes',
      correct_score: '2:1', ht_ft: '1/1', confidence: 75,
      analysis_bg: '', analysis_en: '', status: 'pending', actual_score: ''
    });
    fetchData();
    alert(lang === 'bg' ? 'Записано успешно!' : 'Saved successfully!');
  }

  async function handleDelete(id) {
    if (!confirm(lang === 'bg' ? 'Изтриване на мача?' : 'Delete match?')) return;
    await supabase.from('matches').delete().eq('id', id);
    fetchData();
  }
  const finished = matches.filter(m => m.status === 'won' || m.status === 'lost');
  const wonCount = matches.filter(m => m.status === 'won').length;
  const winRate = finished.length > 0 ? Math.round((wonCount / finished.length) * 100) : 78;

  const filteredMatches = matches.filter(m => {
    if (filter === 'pending') return m.status === 'pending';
    if (filter === 'archive') return m.status === 'won' || m.status === 'lost';
    return true;
  });

  const t = {
    subtitle: lang === 'bg' ? 'Алгоритмични футболни прогнози и анализи' : 'Algorithmic Football Predictions & Insights',
    all: lang === 'bg' ? 'Всички мачове' : 'All Matches',
    today: lang === 'bg' ? 'Предстоящи' : 'Upcoming',
    archive: lang === 'bg' ? 'Архив и Резултати' : 'Archive & Results',
    winRate: lang === 'bg' ? 'Успеваемост' : 'Accuracy',
    visitors: lang === 'bg' ? 'Посетители' : 'Visitors',
    total: lang === 'bg' ? 'Прогнози' : 'Predictions',
    tip1x2: lang === 'bg' ? 'Краен изход' : '1X2 Tip',
    goals: lang === 'bg' ? 'Голове' : 'Goals',
    btts: lang === 'bg' ? 'Гол/Гол' : 'BTTS',
    score: lang === 'bg' ? 'Точен рез.' : 'Correct Score',
    htft: lang === 'bg' ? 'ПП / КИ' : 'HT / FT',
    conf: lang === 'bg' ? 'Сигурност' : 'Confidence',
    noMatches: lang === 'bg' ? 'Все още няма добавени мачове. Влез в Админ или изчакай дневния алгоритъм.' : 'No matches yet. Open Admin or wait for daily algorithm.',
    won: lang === 'bg' ? 'ПОЗНАТА' : 'WON',
    lost: lang === 'bg' ? 'НЕПОЗНАТА' : 'LOST',
    pending: lang === 'bg' ? 'ОЧАКВА СЕ' : 'PENDING'
  };

  const logoSvg = h('svg', { width: 44, height: 32, viewBox: '0 0 64 44', fill: 'none' },
    h('path', { d: 'M2 22C10 8 21 2 32 2C43 2 54 8 62 22C54 36 43 42 32 42C21 42 10 36 2 22Z', fill: '#f3f4f6', stroke: '#10b981', strokeWidth: 3 }),
    h('circle', { cx: 32, cy: 22, r: 13, fill: '#1f2937', stroke: '#10b981', strokeWidth: 2 }),
    h('polygon', { points: '32,14 37,18 35,24 29,24 27,18', fill: '#ffffff' }),
    h('line', { x1: 32, y1: 9, x2: 32, y2: 14, stroke: '#ffffff', strokeWidth: 1.5 }),
    h('line', { x1: 43, y1: 16, x2: 37, y2: 18, stroke: '#ffffff', strokeWidth: 1.5 }),
    h('line', { x1: 39, y1: 31, x2: 35, y2: 24, stroke: '#ffffff', strokeWidth: 1.5 }),
    h('line', { x1: 25, y1: 31, x2: 29, y2: 24, stroke: '#ffffff', strokeWidth: 1.5 }),
    h('line', { x1: 21, y1: 16, x2: 27, y2: 18, stroke: '#ffffff', strokeWidth: 1.5 })
  );

  const inpStyle = { padding: '8px', borderRadius: '6px', border: '1px solid #ccc' };
  return h('div', { style: { minHeight: '100vh', backgroundColor: '#e5e7eb', color: '#1f2937' } },
    h('header', { style: { backgroundColor: '#374151', color: '#ffffff', padding: '14px 20px', boxShadow: '0 2px 6px rgba(0,0,0,0.15)' } },
      h('div', { style: { maxWidth: '1000px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
          logoSvg,
          h('div', null,
            h('div', { style: { fontSize: '24px', fontWeight: '900', letterSpacing: '1.5px', lineHeight: 1 } }, 'BTA', h('span', { style: { color: '#10b981' } }, 'GOL')),
            h('div', { style: { fontSize: '11px', color: '#d1d5db', marginTop: '2px' } }, t.subtitle)
          )
        ),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
          h('button', { onClick: () => setLang(lang === 'bg' ? 'en' : 'bg'), style: { backgroundColor: '#4b5563', color: '#fff', border: '1px solid #6b7280', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' } }, lang === 'bg' ? '🇬🇧 EN' : '🇧🇬 BG'),
          h('button', { onClick: () => setShowAdmin(!showAdmin), style: { backgroundColor: '#10b981', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' } }, showAdmin ? (lang === 'bg' ? 'Затвори Админ' : 'Close Admin') : (lang === 'bg' ? '⚙️ Админ' : '⚙️ Admin'))
        )
      )
    ),
    h('main', { style: { maxWidth: '1000px', margin: '0 auto', padding: '20px 16px' } },
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '20px' } },
        h('div', { style: { backgroundColor: '#f3f4f6', padding: '14px', borderRadius: '10px', border: '1px solid #d1d5db', textAlign: 'center' } },
          h('div', { style: { fontSize: '12px', color: '#6b7280' } }, t.total),
          h('div', { style: { fontSize: '22px', fontWeight: 'bold', color: '#111827' } }, matches.length)
        ),
        h('div', { style: { backgroundColor: '#f3f4f6', padding: '14px', borderRadius: '10px', border: '1px solid #d1d5db', textAlign: 'center' } },
          h('div', { style: { fontSize: '12px', color: '#6b7280' } }, t.winRate),
          h('div', { style: { fontSize: '22px', fontWeight: 'bold', color: '#059669' } }, winRate + '%')
        ),
        h('div', { style: { backgroundColor: '#f3f4f6', padding: '14px', borderRadius: '10px', border: '1px solid #d1d5db', textAlign: 'center' } },
          h('div', { style: { fontSize: '12px', color: '#6b7280' } }, t.visitors),
          h('div', { style: { fontSize: '22px', fontWeight: 'bold', color: '#111827' } }, visitors)
        )
      ),
      showAdmin && h('div', { style: { backgroundColor: '#f9fafb', padding: '20px', borderRadius: '12px', border: '2px solid #9ca3af', marginBottom: '24px' } },
        !isAdminAuth ? h('form', { onSubmit: handleLogin, style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } },
          h('strong', null, lang === 'bg' ? 'Админ вход:' : 'Admin Login:'),
          h('input', { type: 'password', placeholder: lang === 'bg' ? 'Парола...' : 'Password...', value: passInput, onChange: e => setPassInput(e.target.value), style: { padding: '8px 12px', borderRadius: '6px', border: '1px solid #9ca3af' } }),
          h('button', { type: 'submit', style: { backgroundColor: '#374151', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' } }, lang === 'bg' ? 'Влез' : 'Login')
        ) : h('form', { onSubmit: handleSaveMatch },
          h('h3', { style: { marginTop: 0 } }, editId ? 'Редактиране на мач' : 'Добавяне на нов мач (BG / EN)'),
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginBottom: '10px' } },
            h('input', { type: 'datetime-local', value: form.match_date, onChange: e => setForm({ ...form, match_date: e.target.value }), required: true, style: inpStyle }),
            h('input', { placeholder: 'Първенство (BG)', value: form.league_bg, onChange: e => setForm({ ...form, league_bg: e.target.value }), required: true, style: inpStyle }),
            h('input', { placeholder: 'League (EN)', value: form.league_en, onChange: e => setForm({ ...form, league_en: e.target.value }), required: true, style: inpStyle }),
            h('input', { placeholder: 'Домакин (BG)', value: form.home_team_bg, onChange: e => setForm({ ...form, home_team_bg: e.target.value }), required: true, style: inpStyle }),
            h('input', { placeholder: 'Home Team (EN)', value: form.home_team_en, onChange: e => setForm({ ...form, home_team_en: e.target.value }), required: true, style: inpStyle }),
            h('input', { placeholder: 'Гост (BG)', value: form.away_team_bg, onChange: e => setForm({ ...form, away_team_bg: e.target.value }), required: true, style: inpStyle }),
            h('input', { placeholder: 'Away Team (EN)', value: form.away_team_en, onChange: e => setForm({ ...form, away_team_en: e.target.value }), required: true, style: inpStyle }),
            h('input', { placeholder: '1X2 (напр. 1)', value: form.prediction_1x2, onChange: e => setForm({ ...form, prediction_1x2: e.target.value }), style: inpStyle }),
            h('input', { placeholder: 'Голове (Над 2.5 / Over 2.5)', value: form.prediction_goals, onChange: e => setForm({ ...form, prediction_goals: e.target.value }), style: inpStyle }),
            h('input', { placeholder: 'Гол/Гол (Да / Yes)', value: form.prediction_btts, onChange: e => setForm({ ...form, prediction_btts: e.target.value }), style: inpStyle }),
            h('input', { placeholder: 'Точен резултат (2:1)', value: form.correct_score, onChange: e => setForm({ ...form, correct_score: e.target.value }), style: inpStyle }),
            h('input', { placeholder: 'ПП/КИ (X/1)', value: form.ht_ft, onChange: e => setForm({ ...form, ht_ft: e.target.value }), style: inpStyle }),
            h('input', { type: 'number', placeholder: 'Сигурност %', value: form.confidence, onChange: e => setForm({ ...form, confidence: e.target.value }), style: inpStyle }),
            h('select', { value: form.status, onChange: e => setForm({ ...form, status: e.target.value }), style: inpStyle },
              h('option', { value: 'pending' }, 'Очаква се (pending)'),
              h('option', { value: 'won' }, 'Позната (won)'),
              h('option', { value: 'lost' }, 'Непозната (lost)')
            ),
            h('input', { placeholder: 'Краен резултат (напр. 2:1)', value: form.actual_score, onChange: e => setForm({ ...form, actual_score: e.target.value }), style: inpStyle })
          ),
          h('textarea', { placeholder: 'Кратък анализ на Български...', value: form.analysis_bg, onChange: e => setForm({ ...form, analysis_bg: e.target.value }), rows: 2, style: { width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc', marginBottom: '8px', boxSizing: 'border-box' } }),
          h('textarea', { placeholder: 'Short analysis in English...', value: form.analysis_en, onChange: e => setForm({ ...form, analysis_en: e.target.value }), rows: 2, style: { width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc', marginBottom: '10px', boxSizing: 'border-box' } }),
          h('div', { style: { display: 'flex', gap: '10px' } },
            h('button', { type: 'submit', style: { backgroundColor: '#059669', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' } }, editId ? 'Запази промените' : 'Добави мача'),
            editId && h('button', { type: 'button', onClick: () => setEditId(null), style: { backgroundColor: '#6b7280', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '6px', cursor: 'pointer' } }, 'Отказ')
          )
        )
      ),
      h('div', { style: { display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' } },
        ['all', 'pending', 'archive'].map(f =>
          h('button', { key: f, onClick: () => setFilter(f), style: { backgroundColor: filter === f ? '#374151' : '#f3f4f6', color: filter === f ? '#fff' : '#374151', border: '1px solid #9ca3af', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' } },
            f === 'all' ? t.all : f === 'pending' ? t.today : t.archive
          )
        )
      ),
      loading ? h('div', { style: { textAlign: 'center', padding: '40px' } }, 'Зареждане...') :
      filteredMatches.length === 0 ? h('div', { style: { backgroundColor: '#f3f4f6', padding: '30px', borderRadius: '12px', textAlign: 'center', border: '1px solid #d1d5db' } }, t.noMatches) :
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
        filteredMatches.map(m => {
          const dateStr = new Date(m.match_date).toLocaleString(lang === 'bg' ? 'bg-BG' : 'en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
          const goalsDisplay = m.prediction_goals ? (m.prediction_goals.includes('/') ? m.prediction_goals.split('/')[lang === 'bg' ? 0 : 1].trim() : m.prediction_goals) : '-';
          const bttsDisplay = m.prediction_btts ? (m.prediction_btts.includes('/') ? m.prediction_btts.split('/')[lang === 'bg' ? 0 : 1].trim() : m.prediction_btts) : '-';
          const analysisTxt = lang === 'bg' ? m.analysis_bg : m.analysis_en;

          return h('div', { key: m.id, style: { backgroundColor: '#f9fafb', borderRadius: '12px', padding: '16px', border: '1px solid #cbd5e1', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' } },
            h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: '#6b7280', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' } },
              h('span', null, '🏆 ', h('strong', null, lang === 'bg' ? m.league_bg : m.league_en), ' • 🕒 ' + dateStr),
              h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                m.actual_score && h('span', { style: { fontWeight: 'bold', color: '#111827' } }, '(' + m.actual_score + ')'),
                h('span', { style: { padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', backgroundColor: m.status === 'won' ? '#d1fae5' : m.status === 'lost' ? '#fee2e2' : '#e5e7eb', color: m.status === 'won' ? '#065f46' : m.status === 'lost' ? '#991b1b' : '#374151' } },
                  m.status === 'won' ? '✅ ' + t.won : m.status === 'lost' ? '❌ ' + t.lost : '⏳ ' + t.pending
                ),
                isAdminAuth && h('button', { onClick: () => startEdit(m), style: { padding: '2px 8px', cursor: 'pointer' } }, '✏️'),
                isAdminAuth && h('button', { onClick: () => handleDelete(m.id), style: { padding: '2px 8px', cursor: 'pointer', color: 'red' } }, '🗑️')
              )
            ),
            h('div', { style: { fontSize: '19px', fontWeight: '800', color: '#111827', marginBottom: '14px' } },
              (lang === 'bg' ? m.home_team_bg : m.home_team_en) + ' vs ' + (lang === 'bg' ? m.away_team_bg : m.away_team_en)
            ),
            h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '8px', marginBottom: '12px' } },
              h('div', { style: { backgroundColor: '#e5e7eb', padding: '8px', borderRadius: '8px', textAlign: 'center' } }, h('div', { style: { fontSize: '11px', color: '#4b5563' } }, t.tip1x2), h('div', { style: { fontWeight: 'bold', fontSize: '15px', color: '#059669' } }, m.prediction_1x2)),
              h('div', { style: { backgroundColor: '#e5e7eb', padding: '8px', borderRadius: '8px', textAlign: 'center' } }, h('div', { style: { fontSize: '11px', color: '#4b5563' } }, t.goals), h('div', { style: { fontWeight: 'bold', fontSize: '14px' } }, goalsDisplay)),
              h('div', { style: { backgroundColor: '#e5e7eb', padding: '8px', borderRadius: '8px', textAlign: 'center' } }, h('div', { style: { fontSize: '11px', color: '#4b5563' } }, t.btts), h('div', { style: { fontWeight: 'bold', fontSize: '14px' } }, bttsDisplay)),
              h('div', { style: { backgroundColor: '#e5e7eb', padding: '8px', borderRadius: '8px', textAlign: 'center' } }, h('div', { style: { fontSize: '11px', color: '#4b5563' } }, t.score), h('div', { style: { fontWeight: 'bold', fontSize: '15px' } }, m.correct_score)),
              h('div', { style: { backgroundColor: '#e5e7eb', padding: '8px', borderRadius: '8px', textAlign: 'center' } }, h('div', { style: { fontSize: '11px', color: '#4b5563' } }, t.htft), h('div', { style: { fontWeight: 'bold', fontSize: '15px' } }, m.ht_ft)),
              h('div', { style: { backgroundColor: '#e5e7eb', padding: '8px', borderRadius: '8px', textAlign: 'center' } }, h('div', { style: { fontSize: '11px', color: '#4b5563' } }, t.conf), h('div', { style: { fontWeight: 'bold', fontSize: '15px', color: '#059669' } }, m.confidence + '%'))
            ),
            analysisTxt && h('div', { style: { backgroundColor: '#f3f4f6', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', color: '#374151', borderLeft: '3px solid #10b981' } }, analysisTxt)
          );
        })
      )
    ),
    h('footer', { style: { textAlign: 'center', padding: '20px', fontSize: '12px', color: '#6b7280', marginTop: '30px' } },
      '© ' + new Date().getFullYear() + ' BTAGOL • ' + (lang === 'bg' ? 'Всички прогнози са със статистическа и информативна цел (18+).' : 'All predictions are for statistical and informational purposes (18+).')
    )
  );
}      '© ' + new Date().getFullYear() + ' BTAGOL • ' + (lang === 'bg' ? 'Всички прогнози са със статистическа и информативна цел (18+).' : 'All predictions are for statistical and informational purposes (18+).')
    )
  );
}


      
        
        

        
