import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHEMA_VERSION,
  DEFAULT_CATEGORIES,
  validDate,
  shiftMonth,
  emptyState,
  validateMovement,
  migrate,
  monthlyReport,
  lastSixMonthsReport,
} from '../../planning.js';

test('date civili: validazione rigorosa e anni bisestili', () => {
  assert.equal(validDate('2026-12-10'), true);
  assert.equal(validDate('2024-02-29'), true);
  assert.equal(validDate('2026-02-29'), false);
  assert.equal(validDate('2026-13-01'), false);
  assert.equal(validDate('invalid'), false);
  assert.equal(shiftMonth('2026-01-31', 1), '2026-02-28');
  assert.equal(shiftMonth('2026-12-01', -5), '2026-07-01');
});

test('validateMovement: accetta movimento valido e rifiuta campi errati', () => {
  const m = validateMovement({
    id: 'm1',
    tipo: 'spesa',
    importoCents: 1250,
    categoria: 'Spesa alimentare',
    data: '2026-12-10',
    nota: 'Supermercato',
  });
  assert.equal(m.importoCents, 1250);
  assert.equal(m.nota, 'Supermercato');

  assert.throws(() => validateMovement({ id: '', tipo: 'spesa', importoCents: 100, categoria: 'Casa', data: '2026-12-10' }));
  assert.throws(() => validateMovement({ id: 'm2', tipo: 'altro', importoCents: 100, categoria: 'Casa', data: '2026-12-10' }));
  assert.throws(() => validateMovement({ id: 'm3', tipo: 'spesa', importoCents: 0, categoria: 'Casa', data: '2026-12-10' }));
  assert.throws(() => validateMovement({ id: 'm4', tipo: 'spesa', importoCents: -50, categoria: 'Casa', data: '2026-12-10' }));
  assert.throws(() => validateMovement({ id: 'm5', tipo: 'spesa', importoCents: 100, categoria: 'Casa', data: '2026-02-30' }));
});

test('migrate: migra backup v3 legacy senza perdita di dati', () => {
  const legacyV3 = {
    version: 3,
    profile: { name: 'Mario' },
    deadlines: [
      {
        id: 'd1',
        title: 'Bollo auto',
        category: 'auto',
        dueDate: '2026-05-10',
        amountCents: 18500,
        overrides: {
          '2026-05-10': { actual: { date: '2026-05-08', amountCents: 18500 } },
        },
      },
      {
        id: 'd2',
        title: 'Affitto',
        category: 'casa',
        dueDate: '2026-06-01',
        amountCents: 75000,
        overrides: {},
      },
    ],
    planner: {
      incomes: [
        { id: 'i1', name: 'Stipendio', dueDate: '2026-05-27', amountCents: 210000 },
      ],
    },
  };

  const migrated = migrate(legacyV3);
  assert.equal(migrated.version, SCHEMA_VERSION);
  assert.equal(migrated.profileName, 'Mario');
  assert.equal(migrated.movements.length, 3);
  assert.deepEqual(
    migrated.movements.map((m) => [m.tipo, m.importoCents, m.data, m.nota]),
    [
      ['spesa', 18500, '2026-05-08', 'Bollo auto'],
      ['spesa', 75000, '2026-06-01', 'Affitto'],
      ['entrata', 210000, '2026-05-27', 'Stipendio'],
    ],
  );
});

test('migrate: roundtrip v4 e rifiuto backup corrotti o duplicati', () => {
  const s = emptyState();
  s.profileName = 'Elena';
  s.movements.push({
    id: 'x1',
    tipo: 'risparmio',
    importoCents: 30000,
    categoria: 'Fondo',
    data: '2026-12-01',
    nota: 'PAC',
  });
  const roundtrip = migrate(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(roundtrip, s);

  assert.throws(() => migrate({ version: SCHEMA_VERSION, movements: [s.movements[0], s.movements[0]] }));
  assert.throws(() => migrate({ foo: 'bar' }));
});

test('monthlyReport e lastSixMonthsReport: calcoli esatti di entrate, spese, risparmio e percentuale', () => {
  const movements = [
    { id: '1', tipo: 'entrata', importoCents: 200000, categoria: 'Stipendio', data: '2026-12-05', nota: '' },
    { id: '2', tipo: 'spesa', importoCents: 50000, categoria: 'Casa', data: '2026-12-06', nota: '' },
    { id: '3', tipo: 'spesa', importoCents: 10000, categoria: 'Svago', data: '2026-12-07', nota: '' },
    { id: '4', tipo: 'risparmio', importoCents: 30000, categoria: 'Fondo', data: '2026-12-08', nota: '' },
    { id: '5', tipo: 'spesa', importoCents: 20000, categoria: 'Casa', data: '2026-11-15', nota: '' },
  ];

  const rep = monthlyReport(movements, '2026-12');
  assert.equal(rep.entrateCents, 200000);
  assert.equal(rep.speseCents, 60000);
  assert.equal(rep.risparmiVersatiCents, 30000);
  assert.equal(rep.risparmioNettoCents, 110000); // 200000 - 60000 - 30000
  assert.equal(rep.savingsRatePercent, 70); // (200000 - 60000) / 200000 = 70%
  assert.equal(rep.byCategory.length, 2);
  assert.equal(rep.byCategory[0].categoria, 'Casa');
  assert.equal(rep.byCategory[0].totalCents, 50000);

  const six = lastSixMonthsReport(movements, '2026-12');
  assert.equal(six.length, 6);
  assert.equal(six[4].month, '2026-11');
  assert.equal(six[4].speseCents, 20000);
  assert.equal(six[5].month, '2026-12');
  assert.equal(six[5].speseCents, 60000);
  assert.equal(six[5].risparmiCents, 140000); // 30000 versati + 110000 netto
  assert.ok(DEFAULT_CATEGORIES.spesa.includes('Casa'));
});
