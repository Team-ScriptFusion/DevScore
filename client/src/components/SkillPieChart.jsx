import { useState } from 'react';
import { CATEGORY_LABELS } from './SkillChips.jsx';

/**
 * Share of the student's claimed skills per category, as a donut + legend.
 * This is what the student dashboard shows in place of a readiness score —
 * students never see their own score, but they can see what their profile is
 * made of.
 *
 * Colour follows the category, never its size: slices run in the fixed
 * CATEGORY_LABELS order and take series slots in that same order, so adjacent
 * slices are always adjacent palette slots (validated for CVD separation —
 * see --ds-series-* in tokens.css). Past MAX_SLICES the smallest categories
 * fold into a neutral "Other" slice, which always sits last.
 *
 * Three of the slot colours sit below 3:1 against the card, so the legend —
 * name, count and percentage in text ink — is the readable layer; the swatch
 * only carries identity.
 */

const MAX_SLICES = 6;
const SIZE = 168;
const OUTER = 80;
const INNER = 54;
const C = SIZE / 2;

/** Integer percentages that always sum to exactly 100 (largest remainder). */
function percentages(counts) {
  const total = counts.reduce((a, b) => a + b, 0);
  const raw = counts.map((n) => (n / total) * 100);
  const floored = raw.map(Math.floor);
  let left = 100 - floored.reduce((a, b) => a + b, 0);
  raw
    .map((r, i) => [r - floored[i], i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (left > 0) {
        floored[i] += 1;
        left -= 1;
      }
    });
  return floored;
}

function buildSlices(byCategory) {
  const order = Object.keys(CATEGORY_LABELS);
  const entries = Object.entries(byCategory || {})
    .filter(([, skills]) => skills?.length > 0)
    .map(([category, skills]) => ({ category, count: skills.length }));
  if (entries.length === 0) return [];

  // Keep the largest categories, then lay them out in the fixed order.
  const rank = (e) => (order.includes(e.category) ? order.indexOf(e.category) : order.length);
  const bySize = [...entries].sort((a, b) => b.count - a.count || rank(a) - rank(b));
  const needsOther = bySize.length > MAX_SLICES;
  const kept = (needsOther ? bySize.slice(0, MAX_SLICES - 1) : bySize).sort(
    (a, b) => rank(a) - rank(b),
  );

  const slices = kept.map((e, i) => ({
    key: e.category,
    label: CATEGORY_LABELS[e.category] || e.category,
    count: e.count,
    color: `var(--ds-series-${i + 1})`,
  }));
  if (needsOther) {
    slices.push({
      key: 'other',
      label: 'Other',
      count: bySize.slice(MAX_SLICES - 1).reduce((sum, e) => sum + e.count, 0),
      color: 'var(--ds-series-other)',
    });
  }

  const pcts = percentages(slices.map((s) => s.count));
  return slices.map((s, i) => ({ ...s, pct: pcts[i] }));
}

function point(r, angle) {
  return [C + r * Math.sin(angle), C - r * Math.cos(angle)];
}

/** Donut segment from a0 to a1 (radians, clockwise from 12 o'clock). */
function arcPath(a0, a1) {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = point(OUTER, a0);
  const [x1, y1] = point(OUTER, a1);
  const [x2, y2] = point(INNER, a1);
  const [x3, y3] = point(INNER, a0);
  return [
    `M${x0},${y0}`,
    `A${OUTER},${OUTER} 0 ${large} 1 ${x1},${y1}`,
    `L${x2},${y2}`,
    `A${INNER},${INNER} 0 ${large} 0 ${x3},${y3}`,
    'Z',
  ].join(' ');
}

export default function SkillPieChart({ byCategory }) {
  const [active, setActive] = useState(null);
  const slices = buildSlices(byCategory);
  const total = slices.reduce((sum, s) => sum + s.count, 0);

  if (total === 0) {
    return (
      <div className="skill-pie skill-pie--empty" role="img" aria-label="No skills yet">
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
          <circle
            className="skill-pie__empty-ring"
            cx={C}
            cy={C}
            r={(OUTER + INNER) / 2}
            strokeWidth={OUTER - INNER}
          />
        </svg>
      </div>
    );
  }

  let angle = 0;
  const arcs = slices.map((s) => {
    const sweep = (s.count / total) * Math.PI * 2;
    const a0 = angle;
    angle += sweep;
    return { ...s, a0, a1: angle };
  });

  const focus = arcs.find((s) => s.key === active);
  const summary = slices.map((s) => `${s.label} ${s.pct}%`).join(', ');

  return (
    <div className="skill-pie">
      <div className="skill-pie__chart">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Skills by category: ${summary}`}
        >
          {arcs.length === 1 ? (
            <circle
              cx={C}
              cy={C}
              r={(OUTER + INNER) / 2}
              fill="none"
              stroke={arcs[0].color}
              strokeWidth={OUTER - INNER}
            />
          ) : (
            arcs.map((s) => (
              <path
                key={s.key}
                d={arcPath(s.a0, s.a1)}
                fill={s.color}
                className={`skill-pie__slice ${active && active !== s.key ? 'is-dimmed' : ''}`}
                onMouseEnter={() => setActive(s.key)}
                onMouseLeave={() => setActive(null)}
              >
                <title>{`${s.label}: ${s.count} skill${s.count === 1 ? '' : 's'} (${s.pct}%)`}</title>
              </path>
            ))
          )}
        </svg>
        <div className="skill-pie__center" aria-hidden="true">
          {focus ? (
            <>
              <span className="skill-pie__value">{focus.pct}%</span>
              <span className="skill-pie__caption">{focus.label}</span>
            </>
          ) : (
            <>
              <span className="skill-pie__value">{total}</span>
              <span className="skill-pie__caption">skill{total === 1 ? '' : 's'}</span>
            </>
          )}
        </div>
      </div>

      <ul className="skill-pie__legend">
        {slices.map((s) => (
          <li
            key={s.key}
            className={`skill-pie__item ${active === s.key ? 'is-active' : ''}`}
            tabIndex={0}
            onMouseEnter={() => setActive(s.key)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(s.key)}
            onBlur={() => setActive(null)}
          >
            <span className="skill-pie__swatch" style={{ background: s.color }} aria-hidden="true" />
            <span className="skill-pie__label">{s.label}</span>
            <span className="skill-pie__count">
              {s.count} skill{s.count === 1 ? '' : 's'}
            </span>
            <span className="skill-pie__pct">{s.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
