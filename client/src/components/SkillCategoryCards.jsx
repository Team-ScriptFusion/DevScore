import { CATEGORY_LABELS } from './SkillChips.jsx';

const svg = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true };
const line = {
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

/* One glyph per category — the icon carries identity, the label carries meaning. */
const CATEGORY_ICONS = {
  language: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" {...line} />,
  framework: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" {...line} />
      <path d="m3 13 9 5 9-5" {...line} />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" {...line} />
      <path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5" {...line} />
    </>
  ),
  cloud_devops: <path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.48 1.46A3.75 3.75 0 0 1 17.25 18.5H7Z" {...line} />,
  mobile: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" {...line} />
      <path d="M10.5 18.5h3" {...line} />
    </>
  ),
  testing: (
    <>
      <path d="M9 3h6M10 3v6.5L4.8 18.2A1.8 1.8 0 0 0 6.35 21h11.3a1.8 1.8 0 0 0 1.55-2.8L14 9.5V3" {...line} />
      <path d="M7.5 15h9" {...line} />
    </>
  ),
  design: (
    <>
      <path d="m12 19 7-7 3 3-7 7-3-3Z" {...line} />
      <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5ZM2 2l7.59 7.59" {...line} />
      <circle cx="11" cy="11" r="2" {...line} />
    </>
  ),
  data_ml: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...line} />,
  web: (
    <>
      <circle cx="12" cy="12" r="9" {...line} />
      <path d="M3 12h18M12 3c2.5 2.6 3.75 5.6 3.75 9S14.5 18.4 12 21c-2.5-2.6-3.75-5.6-3.75-9S9.5 5.6 12 3Z" {...line} />
    </>
  ),
  methodology: (
    <>
      <path d="M20 11a8 8 0 0 0-14.9-3.9M4 4v4h4" {...line} />
      <path d="M4 13a8 8 0 0 0 14.9 3.9M20 20v-4h-4" {...line} />
    </>
  ),
  vcs: (
    <>
      <circle cx="6" cy="5" r="2.2" {...line} />
      <circle cx="6" cy="19" r="2.2" {...line} />
      <circle cx="18" cy="8" r="2.2" {...line} />
      <path d="M6 7.2v9.6M18 10.2c0 4-5 3.5-10.6 7" {...line} />
    </>
  ),
  uncategorized: (
    <>
      <path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7Z" {...line} />
      <circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" />
    </>
  ),
};

function CategoryIcon({ category }) {
  return <svg {...svg}>{CATEGORY_ICONS[category] || CATEGORY_ICONS.uncategorized}</svg>;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Non-empty categories, largest first so cards of similar height share a
 * grid row; ties fall back to the canonical CATEGORY_LABELS order.
 */
function sortedCategories(byCategory) {
  const order = Object.keys(CATEGORY_LABELS);
  const rank = (c) => (order.includes(c) ? order.indexOf(c) : order.length);
  return Object.entries(byCategory || {})
    .filter(([, skills]) => skills?.length > 0)
    .sort(([a, aSkills], [b, bSkills]) => bSkills.length - aSkills.length || rank(a) - rank(b));
}

/** Headline numbers for the resume card: total, category count, top area. */
export function SkillSummary({ byCategory }) {
  const categories = sortedCategories(byCategory);
  const total = categories.reduce((sum, [, skills]) => sum + skills.length, 0);
  if (total === 0) return null;

  const [topCategory, topSkills] = categories[0];

  return (
    <dl className="skill-summary">
      <div className="skill-summary__stat">
        <dt>Skills found</dt>
        <dd>{total}</dd>
      </div>
      <div className="skill-summary__stat">
        <dt>Categories</dt>
        <dd>{categories.length}</dd>
      </div>
      <div className="skill-summary__stat">
        <dt>Largest category</dt>
        <dd className="skill-summary__text">
          {CATEGORY_LABELS[topCategory] || topCategory}
          <span>{plural(topSkills.length, 'skill')}</span>
        </dd>
      </div>
    </dl>
  );
}

function SkillCard({ icon, title, hint, items, unit, muted = false }) {
  return (
    <section className={`skill-card ${muted ? 'skill-card--muted' : ''}`}>
      <header className="skill-card__head">
        <span className="skill-card__icon">
          <CategoryIcon category={icon} />
        </span>
        <div className="skill-card__heading">
          <h4 className="skill-card__title">{title}</h4>
          {hint && <p className="skill-card__hint">{hint}</p>}
        </div>
        <span className="skill-card__count" aria-label={plural(items.length, unit)}>
          {items.length}
        </span>
      </header>
      <ul className="skill-card__list">
        {items.map((item) => (
          <li className="skill-tag" key={item}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Extracted resume skills (FR 28-32) as one card per category, for the
 * student's Skills Status page. Recruiter views and the dashboard keep the
 * denser SkillChips; this is the roomier, browsable version of the same shape.
 */
export default function SkillCategoryCards({ byCategory, uncategorized }) {
  const categories = sortedCategories(byCategory);
  const extras = Array.isArray(uncategorized) ? uncategorized : [];

  if (categories.length === 0 && extras.length === 0) {
    return <p className="muted">No skills extracted yet.</p>;
  }

  return (
    <div className="skill-cards">
      {categories.map(([category, skills]) => (
        <SkillCard
          key={category}
          icon={category}
          title={CATEGORY_LABELS[category] || category}
          items={skills}
          unit="skill"
        />
      ))}
      {extras.length > 0 && (
        <SkillCard
          icon="uncategorized"
          title="Also mentioned"
          hint="Terms we couldn't place in a category"
          items={extras}
          unit="term"
          muted
        />
      )}
    </div>
  );
}
