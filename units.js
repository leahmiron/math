// units.js · כל היחידות באתר, בסדר שבו מומלץ ללמוד אותן.
// כדי להוסיף יחידה: קובץ עם מבנה היחידה ומחוללי התרגילים שלה, ושורה כאן.

import { UNIT as ORDER, GEN as OR_GEN, TEST_PLAN as OR_PLAN, artO } from './order.js';
import { UNIT as EQUATIONS } from './unit.js';
import { GEN as EQ_GEN, TEST_PLAN as EQ_PLAN, LEVELS as EQ_LEVELS, balanceSVG } from './exercises.js';
import { UNIT as NEGATIVES, GEN as NEG_GEN, TEST_PLAN as NEG_PLAN, numberLine } from './negatives.js';
import { UNIT as POWERS, GEN as PW_GEN, TEST_PLAN as PW_PLAN, artW } from './powers.js';
import { UNIT as EXPRESSIONS, GEN as EX_GEN, TEST_PLAN as EX_PLAN, artE } from './expressions.js';
import { UNIT as EQUATIONS2, GEN as EQ2_GEN, TEST_PLAN as EQ2_PLAN } from './equations2.js';
import { UNIT as INEQUALITIES, GEN as IN_GEN, TEST_PLAN as IN_PLAN, artI } from './inequalities.js';
import { UNIT as GRAPHS, GEN as GR_GEN, TEST_PLAN as GR_PLAN, artG } from './graphs.js';
import { UNIT as LINEAR, GEN as LI_GEN, TEST_PLAN as LI_PLAN, artL } from './linear.js';
import { UNIT as SYSTEMS, GEN as SY_GEN, TEST_PLAN as SY_PLAN, artS } from './systems.js';
import { UNIT as ANGLES, GEN as AN_GEN, TEST_PLAN as AN_PLAN, artAn } from './angles.js';
import { UNIT as AREA, GEN as AR_GEN, TEST_PLAN as AR_PLAN, artAr } from './area.js';
import { UNIT as CIRCLE, GEN as CI_GEN, TEST_PLAN as CI_PLAN, artCi } from './circle.js';
import { UNIT as PYTHAGORAS, GEN as PY_GEN, TEST_PLAN as PY_PLAN, artY } from './pythagoras.js';
import { UNIT as DATA, GEN as DA_GEN, TEST_PLAN as DA_PLAN, artN } from './data.js';
import { UNIT as PROB, GEN as PB_GEN, TEST_PLAN as PB_PLAN, artQ } from './probability.js';
import { UNIT_A as FRACTIONS1, GEN_A as FR1_GEN, TEST_PLAN_A as FR1_PLAN, UNIT_B as FRACTIONS2, GEN_B as FR2_GEN, TEST_PLAN_B as FR2_PLAN, artA, artB } from './fractions.js';
import { UNIT as DECIMALS, GEN as DEC_GEN, TEST_PLAN as DEC_PLAN, artD } from './decimals.js';
import { UNIT_A as PERCENT1, GEN_A as PC1_GEN, TEST_PLAN_A as PC1_PLAN, UNIT_B as PERCENT2, GEN_B as PC2_GEN, TEST_PLAN_B as PC2_PLAN, artP1, artP2 } from './percent.js';
import { UNIT as RATIO, GEN as RA_GEN, TEST_PLAN as RA_PLAN, artR } from './ratio.js';

// פס שמחולק לשלושה חלקים שווים, כל חלק x/3, ועוד שתי קוביות: x/3 + 2 = 5
function fractionArt() {
  const parts = [0, 1, 2].map(k => `<rect class="fa-part${k === 2 ? ' on' : ''}" x="${30 + k * 110}" y="40" width="104" height="54" rx="8"/><text class="fa-t${k === 2 ? ' on' : ''}" x="${82 + k * 110}" y="74" text-anchor="middle">x/3</text>`).join('');
  return `<svg class="fa" viewBox="0 0 420 150" role="img" aria-label="פס שמחולק לשלושה חלקים שווים">${parts}
    <rect class="bl-cube" x="364" y="56" width="22" height="22" rx="3"/><rect class="bl-cube" x="364" y="82" width="22" height="22" rx="3"/>
    <path class="fa-brace" d="M250,102 Q250,114 262,114 L290,114 Q302,114 302,126 Q302,114 314,114 L342,114 Q354,114 354,102"/><text class="fa-cap" x="302" y="146" text-anchor="middle">חלק אחד</text></svg>`;
}

export const UNITS = [
  { ...ORDER, gen: OR_GEN, plan: OR_PLAN, art: artO, cap: '7 + 3 * 5 = 22' },
  { ...FRACTIONS1, gen: FR1_GEN, plan: FR1_PLAN, art: artA, cap: '{3/4} = {6/8}' },
  { ...FRACTIONS2, gen: FR2_GEN, plan: FR2_PLAN, art: artB, cap: '{1/2} + {1/3} = {5/6}' },
  { ...DECIMALS, gen: DEC_GEN, plan: DEC_PLAN, art: artD, cap: '{35/100} = 0.35' },
  { ...PERCENT1, gen: PC1_GEN, plan: PC1_PLAN, art: artP1, cap: '25% = {1/4}' },
  { ...PERCENT2, gen: PC2_GEN, plan: PC2_PLAN, art: artP2, cap: '80 * 0.75 = 60' },
  { ...RATIO, gen: RA_GEN, plan: RA_PLAN, art: artR, cap: '4 : 6 = 2 : 3' },
  {
    ...NEGATIVES, gen: NEG_GEN, plan: NEG_PLAN,
    art: () => numberLine({ min: -6, max: 4, arrows: [{ from: 0, to: -3, label: '\u22123' }, { from: -3, to: 2, label: '+5', level: 1, cls: 'alt' }], points: [{ v: 2 }], aria: 'ציר מספרים: מ־0 זזים 3 שמאלה, ואז 5 ימינה, ומגיעים ל־2' }),
    cap: '-3 + 5 = 2',
  },
  { ...POWERS, gen: PW_GEN, plan: PW_PLAN, art: artW, cap: '5^2 = 25' },
  { ...EXPRESSIONS, gen: EX_GEN, plan: EX_PLAN, art: artE, cap: '3(x + 2) = 3x + 6' },
  {
    ...EQUATIONS, gen: EQ_GEN, plan: EQ_PLAN, levels: EQ_LEVELS,
    art: () => balanceSVG(2, 3, 1, 7, 'x'),
    cap: '2x + 3 = x + 7',
  },
  {
    ...EQUATIONS2, gen: EQ2_GEN, plan: EQ2_PLAN,
    art: fractionArt,
    cap: '{x/3} + 2 = 5',
  },
  { ...INEQUALITIES, gen: IN_GEN, plan: IN_PLAN, art: artI, cap: 'x > 3' },
  { ...GRAPHS, gen: GR_GEN, plan: GR_PLAN, art: artG, cap: 'y = x - 1' },
  { ...LINEAR, gen: LI_GEN, plan: LI_PLAN, art: artL, cap: 'y = 2x - 1' },
  { ...SYSTEMS, gen: SY_GEN, plan: SY_PLAN, art: artS, cap: 'x + y = 5' },
  { ...ANGLES, gen: AN_GEN, plan: AN_PLAN, art: artAn, cap: '50° + 60° + 70° = 180°' },
  { ...AREA, gen: AR_GEN, plan: AR_PLAN, art: artAr, cap: '6 * 4 = 24' },
  { ...CIRCLE, gen: CI_GEN, plan: CI_PLAN, art: artCi, cap: '2 * 5 * π = 10π' },
  { ...PYTHAGORAS, gen: PY_GEN, plan: PY_PLAN, art: artY, cap: '3^2 + 4^2 = 5^2' },
  { ...DATA, gen: DA_GEN, plan: DA_PLAN, art: artN, cap: '{7 + 9 + 8/3} = 8' },
  { ...PROB, gen: PB_GEN, plan: PB_PLAN, art: artQ, cap: '{3/6} = {1/2}' },
];

export const unitById = id => UNITS.find(u => u.id === id) || null;
