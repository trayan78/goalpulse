'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

// Смени тази парола с твоя тайна парола за админ панела
const ADMIN_PASS = 'btagol2026';

export default function Home() {
  const [lang, setLang] = useState('bg');
  const [matches, setMatches] = useState([]);
  const [visitors, setVisitors] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  // Админ състояния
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

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const { data } = await supabase
      .from('matches')
      .select('*')
      .order('match_date', { ascending: false })
      .limit(100);
    if (data) setMatches(data);

    const { data: vData } = await supabase.rpc('increment_visitors');
    if (vData) setVisitors(vData);
    setLoading(false);
  }

  function handleLogin(e) {
    e.preventDefault();
    if (passInput === ADMIN_PASS) {
      setIsAdminAuth(true);
    } else {
      alert(lang === 'bg' ? 'Грешна парола!' : 'Wrong password!');
    }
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
    const payload = {
      ...form,
      match_date: new Date(form.match_date).toISOString(),
      confidence: Number(form.confidence),
      is_manual: true
    };

    if (editId) {
      await supabase.from('matches').update(payload).eq('id', editId);
    } else {
      await supabase.from('matches').insert([payload]);
    }
    setEditId(null);
    setForm({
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

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#e5e7eb', color: '#1f2937' }}>
      {/* Горна лента с лого BTAGOL (Око + Топка) */}
      <header style={{ backgroundColor: '#374151', color: '#ffffff', padding: '14px 20px', boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* SVG Лого: Око с футболна топка */}
            <svg width="44" height="32" viewBox="0 0 64 44" fill="none">
              <path d="M2 22C10 8 21 2 32 2C43 2 54 8 62 22C54 36 43 42 32 42C21 42 10 36 2 22Z" fill="#f3f4f6" stroke="#10b981" strokeWidth="3"/>
              <circle cx="32" cy="22" r="13" fill="#1f2937" stroke="#10b981" strokeWidth="2"/>
              <polygon points="32,14 37,18 35,24 29,24 27,18" fill="#ffffff"/>
              <line x1="32" y1="9" x2="32" y2="14" stroke="#ffffff" strokeWidth="1.5"/>
              <line x1="43" y1="16" x2="37" y2="18" stroke="#ffffff" strokeWidth="1.5"/>
              <line x1="39" y1="31" x2="35" y2="24" stroke="#ffffff" strokeWidth="1.5"/>
              <line x1="25" y1="31" x2="29" y2="24" stroke="#ffffff" strokeWidth="1.5"/>
              <line x1="21" y1="16" x2="27" y2="18" stroke="#ffffff" strokeWidth="1.5"/>
            </svg>
            <div>
              <div style={{ fontSize: '24px', fontWeight: '900', letterSpacing: '1.5px', lineHeight: 1 }}>
                BTA<span style={{ color: '#10b981' }}>GOL</span>
              </div>
              <div style={{ fontSize: '11px', color: '#d1d5db', marginTop: '2px' }}>{t.subtitle}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setLang(lang === 'bg' ? 'en' : 'bg')}
              style={{ backgroundColor: '#4b5563', color: '#fff', border: '1px solid #6b7280', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {lang === 'bg' ? '🇬🇧 EN' : '🇧🇬 BG'}
            </button>
            <button
              onClick={() => setShowAdmin(!showAdmin)}
              style={{ backgroundColor: '#10b981', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {showAdmin ? (lang === 'bg' ? 'Затвори Админ' : 'Close Admin') : (lang === 'bg' ? '⚙️ Админ' : '⚙️ Admin')}
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px 16px' }}>
        {/* Статистика лента */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '20px' }}>
          <div style={{ backgroundColor: '#f3f4f6', padding: '14px', borderRadius: '10px', border: '1px solid #d1d5db', textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>{t.total}</div>
            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#111827' }}>{matches.length}</div>
          </div>
          <div style={{ backgroundColor: '#f3f4f6', padding: '14px', borderRadius: '10px', border: '1px solid #d1d5db', textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>{t.winRate}</div>
            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#059669' }}>{winRate}%</div>
          </div>
          <div style={{ backgroundColor: '#f3f4f6', padding: '14px', borderRadius: '10px', border: '1px solid #d1d5db', textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>{t.visitors}</div>
            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#111827' }}>{visitors}</div>
          </div>
        </div>

        {/* АДМИН ПАНЕЛ */}
        {showAdmin && (
          <div style={{ backgroundColor: '#f9fafb', padding: '20px', borderRadius: '12px', border: '2px solid #9ca3af', marginBottom: '24px' }}>
            {!isAdminAuth ? (
              <form onSubmit={handleLogin} style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <strong>{lang === 'bg' ? 'Админ вход:' : 'Admin Login:'}</strong>
