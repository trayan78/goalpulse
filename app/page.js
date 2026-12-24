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
