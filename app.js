import {
  SCHEMA_VERSION,
  emptyState,
  validateMovement,
  migrate,
  monthlyReport,
  lastSixMonthsReport,
  shiftMonth,
  validDate,
} from './planning.js';

const STORAGE_KEY = 'scadenzario.pwa.v4';
const LEGACY_KEYS = ['scadenzario.pwa.v3', 'scadenzario.pwa.v1'];

const app = document.querySelector('#app');

const todayIso = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatAmount(cents) {
  return (cents / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

function parseAmountCents(raw) {
  const cleaned = String(raw ?? '').trim().replaceAll('.', '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return migrate(JSON.parse(raw), todayIso());
    for (const legacyKey of LEGACY_KEYS) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const migrated = migrate(JSON.parse(legacyRaw), todayIso());
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    return emptyState();
  }
  return emptyState();
}

let state = loadState();
let currentView = 'registra';
let reportMonth = todayIso().slice(0, 7);
let reportCategoryFilter = 'all';
let formTipo = 'spesa';
let formCategoria = state.categories.spesa[0];
let editingId = null;
let toast = null;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showToast(message, isError = false) {
  toast = { message, isError };
  render();
}

function renderNav() {
  const tabs = [
    ['registra', 'Registra'],
    ['report', 'Report'],
    ['impostazioni', 'Impostazioni'],
  ];
  return `<nav class="nav-bar" aria-label="Navigazione principale">
    ${tabs.map(([id, label]) => `<button class="nav-btn" type="button" data-action="nav" data-view="${id}"${currentView === id ? ' aria-current="page"' : ''}>${label}</button>`).join('')}
  </nav>`;
}

function renderRegistra() {
  const cats = state.categories[formTipo] ?? ['Altro'];
  if (!cats.includes(formCategoria)) formCategoria = cats[0];
  const monthPrefix = todayIso().slice(0, 7);
  const recent = state.movements
    .filter((m) => m.data.startsWith(monthPrefix))
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id))
    .slice(0, 10);

  const editing = editingId ? state.movements.find((m) => m.id === editingId) : null;
  const amountVal = editing ? (editing.importoCents / 100).toFixed(2).replace('.', ',') : '';
  const dateVal = editing ? editing.data : todayIso();
  const noteVal = editing ? editing.nota : '';

  return `<section class="card">
    <div class="type-toggle" role="group" aria-label="Tipo movimento">
      ${[['spesa', 'Spesa'], ['risparmio', 'Risparmio'], ['entrata', 'Entrata']].map(([t, lbl]) =>
        `<button class="type-btn${formTipo === t ? ' active' : ''}" type="button" data-action="set-tipo" data-tipo="${t}">${lbl}</button>`
      ).join('')}
    </div>
    <form id="mov-form">
      <div class="field">
        <label for="mov-amount">Importo (€)</label>
        <input id="mov-amount" class="amount-input" name="amount" inputmode="decimal" placeholder="0,00" required value="${escapeHtml(amountVal)}" autofocus>
      </div>
      <div class="field">
        <label>Categoria</label>
        <div class="chips">
          ${cats.map((c) => `<button class="chip${formCategoria === c ? ' active' : ''}" type="button" data-action="set-cat" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>
        <input id="mov-custom-cat" name="customCat" maxlength="60" placeholder="Oppure scrivi categoria personalizzata">
      </div>
      <div class="row-2">
        <div class="field">
          <label for="mov-date">Data</label>
          <input id="mov-date" name="date" type="date" required value="${escapeHtml(dateVal)}">
        </div>
        <div class="field">
          <label for="mov-note">Nota (opzionale)</label>
          <input id="mov-note" name="note" maxlength="300" placeholder="Es. Supermercato" value="${escapeHtml(noteVal)}">
        </div>
      </div>
      <div class="row-2">
        <button class="btn btn-primary" type="submit">${editing ? 'Aggiorna' : 'Salva'}</button>
        ${editing ? '<button class="btn btn-quiet" type="button" data-action="cancel-edit">Annulla</button>' : ''}
      </div>
    </form>
  </section>
  <section class="card">
    <h2>Ultimi movimenti del mese</h2>
    ${recent.length ? `<ul class="mov-list">${recent.map((m) => `<li class="mov-item">
      <div>
        <strong>${escapeHtml(m.categoria)}</strong> · ${formatAmount(m.importoCents)}
        <div class="mov-meta">${escapeHtml(m.data)} · ${escapeHtml(m.tipo)}${m.nota ? ` · ${escapeHtml(m.nota)}` : ''}</div>
      </div>
      <div class="mov-actions">
        <button type="button" data-action="edit-mov" data-id="${escapeHtml(m.id)}" aria-label="Modifica">✎</button>
        <button type="button" data-action="del-mov" data-id="${escapeHtml(m.id)}" aria-label="Elimina">✕</button>
      </div>
    </li>`).join('')}</ul>` : '<p class="mov-meta">Nessun movimento registrato questo mese.</p>'}
  </section>`;
}

function renderSixMonthsSvg(series) {
  const maxVal = Math.max(100, ...series.flatMap((s) => [s.speseCents, s.risparmiCents]));
  const w = 360;
  const h = 140;
  const barW = 18;
  const groupW = 56;
  const bars = series.map((s, i) => {
    const x = 18 + i * groupW;
    const hSpese = Math.round((s.speseCents / maxVal) * 95);
    const hRisp = Math.round((s.risparmiCents / maxVal) * 95);
    const label = s.month.slice(5);
    return `
      <rect x="${x}" y="${110 - hSpese}" width="${barW}" height="${hSpese}" fill="#b91c1c" rx="3"/>
      <rect x="${x + barW + 4}" y="${110 - hRisp}" width="${barW}" height="${hRisp}" fill="#0369a1" rx="3"/>
      <text x="${x + barW}" y="128" font-size="11" text-anchor="middle" fill="currentColor">${escapeHtml(label)}</text>
    `;
  }).join('');

  return `<svg class="svg-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Spese e risparmi ultimi 6 mesi">
    <line x1="10" y1="110" x2="${w - 10}" y2="110" stroke="currentColor" stroke-opacity="0.25"/>
    ${bars}
  </svg>
  <p class="mov-meta">Rosso: Spese · Blu: Risparmio</p>`;
}

function renderReport() {
  const rep = monthlyReport(state.movements, reportMonth);
  const six = lastSixMonthsReport(state.movements, reportMonth);
  const cats = [...new Set(rep.movements.map((m) => m.categoria))];
  const filtered = reportCategoryFilter === 'all'
    ? rep.movements
    : rep.movements.filter((m) => m.categoria === reportCategoryFilter);

  return `<section class="card">
    <div class="month-nav">
      <button class="btn" type="button" data-action="prev-month" aria-label="Mese precedente">◀</button>
      <strong>${escapeHtml(reportMonth)}</strong>
      <button class="btn" type="button" data-action="next-month" aria-label="Mese successivo">▶</button>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><small>Entrate</small><strong class="income">${formatAmount(rep.entrateCents)}</strong></div>
      <div class="kpi"><small>Spese</small><strong class="expense">${formatAmount(rep.speseCents)}</strong></div>
      <div class="kpi"><small>Risparmio (${rep.savingsRatePercent}%)</small><strong class="saving">${formatAmount(rep.risparmioNettoCents)}</strong></div>
    </div>
    <h3>Spese per categoria</h3>
    ${rep.byCategory.length ? rep.byCategory.map((c) => `<div class="bar-row">
      <div class="bar-label"><span>${escapeHtml(c.categoria)}</span><span>${formatAmount(c.totalCents)} (${c.percent}%)</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${c.percent}%"></div></div>
    </div>`).join('') : '<p class="mov-meta">Nessuna spesa nel mese selezionato.</p>'}
  </section>
  <section class="card">
    <h3>Ultimi 6 mesi: Spese vs Risparmio</h3>
    ${renderSixMonthsSvg(six)}
  </section>
  <section class="card">
    <div class="field">
      <label for="filter-cat">Filtra movimenti per categoria</label>
      <select id="filter-cat">
        <option value="all">Tutte</option>
        ${cats.map((c) => `<option value="${escapeHtml(c)}"${reportCategoryFilter === c ? ' selected' : ''}>${escapeHtml(c)}</option>`).join('')}
      </select>
    </div>
    ${filtered.length ? `<ul class="mov-list">${filtered.map((m) => `<li class="mov-item">
      <div>
        <strong>${escapeHtml(m.categoria)}</strong> · ${formatAmount(m.importoCents)}
        <div class="mov-meta">${escapeHtml(m.data)} · ${escapeHtml(m.tipo)}${m.nota ? ` · ${escapeHtml(m.nota)}` : ''}</div>
      </div>
    </li>`).join('')}</ul>` : '<p class="mov-meta">Nessun movimento trovato.</p>'}
  </section>`;
}

function renderImpostazioni() {
  return `<section class="card">
    <h2>Profilo</h2>
    <form id="profile-form">
      <div class="field">
        <label for="profile-name">Nome (opzionale)</label>
        <input id="profile-name" name="profileName" maxlength="80" value="${escapeHtml(state.profileName)}">
      </div>
      <button class="btn btn-primary" type="submit">Salva nome</button>
    </form>
  </section>
  <section class="card">
    <h2>Backup JSON</h2>
    <div class="row-2">
      <button class="btn" type="button" data-action="export-json">Esporta backup</button>
      <label class="btn btn-quiet" style="display:flex;align-items:center;justify-content:center;">
        Importa backup
        <input id="import-json" type="file" accept="application/json" hidden>
      </label>
    </div>
  </section>
  <section class="card">
    <h2>Reset dati</h2>
    <button class="btn btn-danger" type="button" data-action="reset-all">Cancella tutti i dati</button>
  </section>
  <p class="footer-note">Dati salvati solo in questo browser (localStorage). Nessun invio a server esterni.</p>`;
}

function render() {
  const views = {
    registra: renderRegistra,
    report: renderReport,
    impostazioni: renderImpostazioni,
  };
  app.innerHTML = `
    <header class="topbar">
      <span class="brand">Scadenzario</span>
      ${state.profileName ? `<span class="profile-tag">${escapeHtml(state.profileName)}</span>` : ''}
    </header>
    ${renderNav()}
    ${toast ? `<div class="toast${toast.isError ? ' error' : ''}" role="status">${escapeHtml(toast.message)}</div>` : ''}
    <main>${(views[currentView] || renderRegistra)()}</main>
  `;
}

app.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const { action } = btn.dataset;
  toast = null;

  if (action === 'nav') {
    currentView = btn.dataset.view;
    render();
  } else if (action === 'set-tipo') {
    formTipo = btn.dataset.tipo;
    formCategoria = state.categories[formTipo][0];
    render();
  } else if (action === 'set-cat') {
    formCategoria = btn.dataset.cat;
    render();
  } else if (action === 'cancel-edit') {
    editingId = null;
    render();
  } else if (action === 'edit-mov') {
    const m = state.movements.find((x) => x.id === btn.dataset.id);
    if (m) {
      editingId = m.id;
      formTipo = m.tipo;
      formCategoria = m.categoria;
      render();
      document.querySelector('#mov-amount')?.focus();
    }
  } else if (action === 'del-mov') {
    state.movements = state.movements.filter((x) => x.id !== btn.dataset.id);
    saveState();
    showToast('Movimento eliminato.');
  } else if (action === 'prev-month') {
    reportMonth = shiftMonth(`${reportMonth}-01`, -1).slice(0, 7);
    render();
  } else if (action === 'next-month') {
    reportMonth = shiftMonth(`${reportMonth}-01`, 1).slice(0, 7);
    render();
  } else if (action === 'export-json') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `scadenzario-backup-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  } else if (action === 'reset-all') {
    if (window.confirm('Vuoi davvero cancellare tutti i movimenti salvati?')
      && window.confirm('Conferma definitiva: l’operazione non è reversibile.')) {
      state = emptyState();
      saveState();
      showToast('Tutti i dati sono stati cancellati.');
    }
  }
});

app.addEventListener('change', (e) => {
  if (e.target.id === 'filter-cat') {
    reportCategoryFilter = e.target.value;
    render();
  } else if (e.target.id === 'import-json') {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      state = migrate(JSON.parse(txt), todayIso());
      saveState();
      showToast('Backup importato con successo.');
    }).catch((err) => {
      showToast(`Backup non valido: ${err.message}`, true);
    });
  }
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'mov-form') {
    const data = new FormData(e.target);
    const importoCents = parseAmountCents(data.get('amount'));
    const customCat = String(data.get('customCat') ?? '').trim();
    const categoria = customCat || formCategoria;
    const movDate = String(data.get('date') ?? '');
    const nota = String(data.get('note') ?? '').trim();

    if (!importoCents || !validDate(movDate)) {
      showToast('Controlla importo e data.', true);
      return;
    }

    if (customCat && !state.categories[formTipo].includes(customCat)) {
      state.categories[formTipo].push(customCat);
    }

    const mov = validateMovement({
      id: editingId ?? `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tipo: formTipo,
      importoCents,
      categoria,
      data: movDate,
      nota,
    });

    if (editingId) {
      state.movements = state.movements.map((m) => (m.id === editingId ? mov : m));
      editingId = null;
    } else {
      state.movements.push(mov);
    }
    saveState();
    showToast('Movimento salvato.');
    document.querySelector('#mov-amount')?.focus();
  } else if (e.target.id === 'profile-form') {
    const data = new FormData(e.target);
    state.profileName = String(data.get('profileName') ?? '').trim().slice(0, 80);
    saveState();
    showToast('Nome profilo salvato.');
  }
});

window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) {
    state = loadState();
    render();
  }
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}

render();
