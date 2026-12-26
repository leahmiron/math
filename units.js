// units.js · כל היחידות באתר, בסדר שבו מומלץ ללמוד אותן.
// כדי להוסיף יחידה: קובץ עם מבנה היחידה ומחוללי התרגילים שלה, ושורה כאן.

import { UNIT as EQUATIONS } from './unit.js';
import { GEN as EQ_GEN, TEST_PLAN as EQ_PLAN, LEVELS as EQ_LEVELS, balanceSVG } from './exercises.js';
import { UNIT as NEGATIVES, GEN as NEG_GEN, TEST_PLAN as NEG_PLAN, numberLine } from './negatives.js';

export const UNITS = [
  {
    ...NEGATIVES, gen: NEG_GEN, plan: NEG_PLAN,
    art: () => numberLine({ min: -6, max: 4, arrows: [{ from: 0, to: -3, label: '\u22123' }, { from: -3, to: 2, label: '+5', level: 1, cls: 'alt' }], points: [{ v: 2 }], aria: 'ציר מספרים: מ־0 זזים 3 שמאלה, ואז 5 ימינה, ומגיעים ל־2' }),
    cap: '-3 + 5 = 2',
  },
  {
    ...EQUATIONS, gen: EQ_GEN, plan: EQ_PLAN, levels: EQ_LEVELS,
    art: () => balanceSVG(2, 3, 1, 7, 'x'),
    cap: '2x + 3 = x + 7',
  },
];

export const unitById = id => UNITS.find(u => u.id === id) || null;
