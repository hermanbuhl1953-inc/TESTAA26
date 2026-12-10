// Motore puro: modello minimo Movimento, migrazione v1/v2/v3 -> v4, reportistica mensile.
export const SCHEMA_VERSION = 4;

export const DEFAULT_CATEGORIES = {
  spesa: ['Casa', 'Spesa alimentare', 'Trasporti', 'Salute', 'Svago', 'Altro'],
  risparmio: ['Fondo', 'Investimenti', 'Altro'],
  entrata: ['Stipendio', 'Rimborso', 'Altro'],
};

function daysInMonth(y, m) {
  return [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  return y >= 1900 && y <= 9998 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}

export function shiftMonth(anchor, offset) {
  if (!validDate(anchor) || !Number.isInteger(offset)) throw new Error('Data o intervallo non valido.');
  const [y, m, d] = anchor.split('-').map(Number);
  const total = y * 12 + m - 1 + offset;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const result = `${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, daysInMonth(year, month))).padStart(2, '0')}`;
  if (!validDate(result)) throw new Error('Data oltre il limite 1900–9998.');
  return result;
}

function assert(ok, message) {
  if (!ok) throw new Error(message);
}

function money(n) {
  return Number.isSafeInteger(n) && n > 0 && n <= 1000000000000;
}

export function emptyState() {
  return {
    version: SCHEMA_VERSION,
    profileName: '',
    categories: {
      spesa: [...DEFAULT_CATEGORIES.spesa],
      risparmio: [...DEFAULT_CATEGORIES.risparmio],
      entrata: [...DEFAULT_CATEGORIES.entrata],
    },
    movements: [],
  };
}

export function validateMovement(m) {
  assert(m && typeof m === 'object' && !Array.isArray(m), 'Movimento non valido.');
  assert(typeof m.id === 'string' && m.id.trim().length > 0 && m.id.length <= 150, 'Identificativo movimento non valido.');
  assert(['spesa', 'risparmio', 'entrata'].includes(m.tipo), 'Tipo movimento non valido.');
  assert(money(m.importoCents), 'Importo non valido: deve essere positivo.');
  assert(typeof m.categoria === 'string' && m.categoria.trim().length > 0 && m.categoria.length <= 60, 'Categoria non valida.');
  assert(validDate(m.data), 'Data movimento non valida.');
  assert(m.nota === undefined || m.nota === null || (typeof m.nota === 'string' && m.nota.length <= 300), 'Nota troppo lunga.');
  return {
    id: m.id.trim(),
    tipo: m.tipo,
    importoCents: m.importoCents,
    categoria: m.categoria.trim(),
    data: m.data,
    nota: typeof m.nota === 'string' ? m.nota.trim() : '',
  };
}

function normalizeCategories(rawCats) {
  const base = emptyState().categories;
  if (!rawCats || typeof rawCats !== 'object') return base;
  for (const tipo of ['spesa', 'risparmio', 'entrata']) {
    if (Array.isArray(rawCats[tipo])) {
      const cleaned = rawCats[tipo]
        .filter((c) => typeof c === 'string' && c.trim().length > 0 && c.length <= 60)
        .map((c) => c.trim());
      if (cleaned.length > 0) base[tipo] = [...new Set(cleaned)];
    }
  }
  return base;
}

export function migrate(raw, today = '2026-01-01') {
  if (!raw || typeof raw !== 'object') return emptyState();

  // Formato v4 (nuovo modello minimo)
  if (raw.version === SCHEMA_VERSION && Array.isArray(raw.movements)) {
    const movements = raw.movements.map(validateMovement);
    const ids = new Set();
    for (const m of movements) {
      assert(!ids.has(m.id), 'Movimento duplicato nel backup.');
      ids.add(m.id);
    }
    return {
      version: SCHEMA_VERSION,
      profileName: typeof raw.profileName === 'string' ? raw.profileName.trim().slice(0, 80) : '',
      categories: normalizeCategories(raw.categories),
      movements,
    };
  }

  // Migrazione da v1 / v2 / v3 (scadenzario legacy)
  const next = emptyState();
  if (raw.profile && typeof raw.profile.name === 'string') {
    next.profileName = raw.profile.name.trim().slice(0, 80);
  }

  let seq = 1;
  const pushLegacy = (tipo, importoCents, categoria, data, nota) => {
    if (!money(importoCents) || !validDate(data)) return;
    next.movements.push(validateMovement({
      id: `mig-${seq++}`,
      tipo,
      importoCents,
      categoria: categoria || 'Altro',
      data,
      nota: nota || '',
    }));
  };

  if (Array.isArray(raw.deadlines)) {
    for (const d of raw.deadlines) {
      if (!d || typeof d !== 'object') continue;
      const title = typeof d.title === 'string' ? d.title.trim() : '';
      const cat = typeof d.category === 'string' && d.category.trim() ? d.category.trim() : 'Altro';
      if (d.overrides && typeof d.overrides === 'object') {
        for (const ov of Object.values(d.overrides)) {
          if (ov && ov.actual && money(ov.actual.amountCents) && validDate(ov.actual.date)) {
            pushLegacy('spesa', ov.actual.amountCents, cat, ov.actual.date, title);
          }
        }
      }
      if (money(d.amountCents) && validDate(d.dueDate)) {
        const hasActual = d.overrides && Object.values(d.overrides).some((ov) => ov?.actual);
        if (!hasActual) {
          pushLegacy('spesa', d.amountCents, cat, d.dueDate, title);
        }
      }
    }
  }

  if (raw.planner && Array.isArray(raw.planner.incomes)) {
    for (const inc of raw.planner.incomes) {
      if (!inc || typeof inc !== 'object') continue;
      const name = typeof inc.name === 'string' ? inc.name.trim() : 'Entrata';
      if (money(inc.amountCents) && validDate(inc.dueDate)) {
        pushLegacy('entrata', inc.amountCents, 'Stipendio', inc.dueDate, name);
      }
    }
  }

  // Fallback se il backup era v1 senza scadenze valide ma con data odierna
  if (next.movements.length === 0 && !Array.isArray(raw.deadlines) && !raw.planner && !raw.profile) {
    throw new Error('Formato backup non riconosciuto.');
  }

  return next;
}

export function monthlyReport(movements, monthPrefix) {
  const list = (movements ?? []).filter((m) => m.data.startsWith(monthPrefix));
  let entrateCents = 0;
  let speseCents = 0;
  let risparmiVersatiCents = 0;
  const catMap = new Map();

  for (const m of list) {
    if (m.tipo === 'entrata') entrateCents += m.importoCents;
    else if (m.tipo === 'risparmio') risparmiVersatiCents += m.importoCents;
    else if (m.tipo === 'spesa') {
      speseCents += m.importoCents;
      catMap.set(m.categoria, (catMap.get(m.categoria) ?? 0) + m.importoCents);
    }
  }

  const risparmioNettoCents = entrateCents - speseCents - risparmiVersatiCents;
  const savingsRatePercent = entrateCents > 0 ? Math.round(((entrateCents - speseCents) / entrateCents) * 100) : 0;

  const byCategory = [...catMap.entries()]
    .map(([categoria, totalCents]) => ({
      categoria,
      totalCents,
      percent: speseCents > 0 ? Math.round((totalCents / speseCents) * 100) : 0,
    }))
    .sort((a, b) => b.totalCents - a.totalCents || a.categoria.localeCompare(b.categoria, 'it'));

  return {
    month: monthPrefix,
    entrateCents,
    speseCents,
    risparmiVersatiCents,
    risparmioNettoCents,
    savingsRatePercent,
    byCategory,
    movements: [...list].sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id)),
  };
}

export function lastSixMonthsReport(movements, endMonthPrefix) {
  const anchor = `${endMonthPrefix}-01`;
  const result = [];
  for (let i = -5; i <= 0; i++) {
    const mPrefix = shiftMonth(anchor, i).slice(0, 7);
    const rep = monthlyReport(movements, mPrefix);
    result.push({
      month: mPrefix,
      entrateCents: rep.entrateCents,
      speseCents: rep.speseCents,
      risparmiCents: rep.risparmiVersatiCents + Math.max(0, rep.risparmioNettoCents),
    });
  }
  return result;
}
