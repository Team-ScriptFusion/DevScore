import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_LABELS } from './SkillChips.jsx';

const svg = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true };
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

/*
 * How far a resume claim is backed by the student's public code. `unchecked`
 * covers every case with no verdict to show: GitHub not connected, scoring
 * still running or failed, or the engine never looked at that skill.
 */
const PROOF = {
  backed: { label: 'Backed by your code', short: 'Backed by code' },
  partly: { label: 'Partly backed by your code', short: 'Partly backed' },
  open: { label: 'Not found in your code yet', short: 'Not found yet' },
  unchecked: { label: 'Not checked yet', short: 'Not checked' },
};
const PROOF_ORDER = ['backed', 'partly', 'open', 'unchecked'];

const VERDICT_TO_PROOF = {
  verified: 'backed',
  weakly_verified: 'partly',
  unverified: 'open',
};

const skillKey = (skill) => String(skill).trim().toLowerCase();

/** Verdicts keyed by normalised skill name, so resume and engine spellings meet. */
export function indexVerdicts(verdicts) {
  return new Map((verdicts || []).map((v) => [skillKey(v.skill), v]));
}

function proofOf(skill, verdictsBySkill) {
  const verdict = verdictsBySkill?.get(skillKey(skill));
  return (verdict && VERDICT_TO_PROOF[verdict.status]) || 'unchecked';
}

function byProofThenName(verdictsBySkill) {
  const rank = (s) => PROOF_ORDER.indexOf(proofOf(s, verdictsBySkill));
  return (a, b) => rank(a) - rank(b) || a.localeCompare(b);
}

/**
 * Non-empty categories, largest first so the eye lands on the student's main
 * areas; ties fall back to the canonical CATEGORY_LABELS order.
 */
function sortedCategories(byCategory) {
  const order = Object.keys(CATEGORY_LABELS);
  const rank = (c) => (order.includes(c) ? order.indexOf(c) : order.length);
  return Object.entries(byCategory || {})
    .filter(([, skills]) => skills?.length > 0)
    .sort(([a, aSkills], [b, bSkills]) => bSkills.length - aSkills.length || rank(a) - rank(b));
}

/** `announce` adds the status as screen-reader text where nothing visible says it. */
function ProofMark({ proof, announce = false }) {
  return (
    <>
      <span className={`proof-mark proof-mark--${proof}`} aria-hidden="true" />
      {announce && proof !== 'unchecked' && <span className="sr-only">{PROOF[proof].label}: </span>}
    </>
  );
}

function readinessSentence(readinessStatus, backed, claimed) {
  if (readinessStatus === 'success') {
    if (backed === 0) return 'None of them show up in your public code yet.';
    return backed === claimed
      ? 'Your public code backs up every one of them.'
      : `Your public code backs up ${backed} of them.`;
  }
  if (readinessStatus === 'pending') return 'Checking them against your public repositories…';
  if (readinessStatus === 'failed') return "We couldn't reach your repositories this time.";
  return null;
}

/**
 * The resume-level headline: how many skills were claimed and how many the
 * student's code backs, as one sentence plus a strip with a cell per claim.
 * Counts only — the readiness score itself is never shown to students.
 */
export function ProofSummary({ skills, verdictsBySkill, readiness }) {
  const readinessStatus = readiness?.status;
  const checked = readinessStatus === 'success';
  const proofs = skills
    .map((s) => (checked ? proofOf(s, verdictsBySkill) : 'unchecked'))
    .sort((a, b) => PROOF_ORDER.indexOf(a) - PROOF_ORDER.indexOf(b));
  const counts = proofs.reduce((acc, p) => ({ ...acc, [p]: (acc[p] || 0) + 1 }), {});
  const sentence = readinessSentence(readinessStatus, counts.backed || 0, skills.length);
  const authorship = readiness?.authorship;
  const showStrip = checked || readinessStatus === 'pending';

  return (
    <div className="proof">
      <p className="proof__headline">
        <span className="proof__count">{skills.length}</span>
        <span className="proof__sentence">
          {skills.length === 1 ? 'skill' : 'skills'} on your resume.
          {sentence && <> {sentence}</>}
        </span>
      </p>

      {showStrip && (
        <div className={`proof-strip ${checked ? '' : 'proof-strip--pending'}`} aria-hidden="true">
          {proofs.map((proof, i) => (
            <span
              className={`proof-strip__cell proof-strip__cell--${proof}`}
              style={{ '--i': i }}
              key={i}
            />
          ))}
        </div>
      )}

      {checked && (
        <div className="proof__foot">
          <ul className="proof-legend">
            {PROOF_ORDER.filter((p) => counts[p]).map((p) => (
              <li key={p}>
                <ProofMark proof={p} />
                {PROOF[p].short}
                <strong>{counts[p]}</strong>
              </li>
            ))}
          </ul>
          {authorship?.total > 0 && (
            <p className="proof__authorship">
              You authored <strong>{authorship.mine}</strong> of {authorship.total} commits in the
              repositories we checked.
            </p>
          )}
        </div>
      )}

      {!readinessStatus && (
        <p className="proof__hint">
          <Link to="/student/github">Connect GitHub</Link> to see which of these your code backs
          up.
        </p>
      )}
    </div>
  );
}

function SkillDetail({ id, skill, verdict, onClose }) {
  const proof = VERDICT_TO_PROOF[verdict.status] || 'unchecked';
  return (
    <div className="ledger-detail" id={id}>
      <div className="ledger-detail__head">
        <ProofMark proof={proof} />
        <strong>{skill}</strong>
        <span className="ledger-detail__status">{PROOF[proof].label}</span>
        <button type="button" className="ledger-detail__close" onClick={onClose}>
          Close
        </button>
      </div>
      {verdict.repos?.length > 0 && (
        <p className="ledger-detail__repos">
          Seen in
          {verdict.repos.map((repo) => (
            <code key={repo}>{repo}</code>
          ))}
        </p>
      )}
      {verdict.explanation ? (
        <p className="ledger-detail__why">{verdict.explanation}</p>
      ) : (
        proof === 'open' && (
          <p className="ledger-detail__why">
            Push a public project that uses {skill} and it will be picked up on your next check.
          </p>
        )
      )}
    </div>
  );
}

function LedgerRow({ id, icon, title, skills, verdictsBySkill, openSkill, onToggle, muted }) {
  const sorted = [...skills].sort(byProofThenName(verdictsBySkill));
  const open = sorted.find((s) => openSkill === `${id}:${s}`);
  const detailId = `ledger-detail-${id}`;

  return (
    <li className={`ledger__row ${muted ? 'ledger__row--muted' : ''}`}>
      <div className="ledger__label">
        <span className="ledger__icon">
          <CategoryIcon category={icon} />
        </span>
        <h4>{title}</h4>
        <span className="ledger__count" aria-label={plural(skills.length, 'skill')}>
          {skills.length}
        </span>
      </div>
      <div className="ledger__body">
        <ul className="ledger__tokens">
          {sorted.map((skill) => {
            const proof = proofOf(skill, verdictsBySkill);
            const hasVerdict = verdictsBySkill?.has(skillKey(skill));
            const key = `${id}:${skill}`;
            return (
              <li key={skill}>
                {hasVerdict ? (
                  <button
                    type="button"
                    className={`claim-token claim-token--${proof}`}
                    aria-expanded={openSkill === key}
                    aria-controls={detailId}
                    title={PROOF[proof].label}
                    onClick={() => onToggle(key)}
                  >
                    <ProofMark proof={proof} announce />
                    {skill}
                  </button>
                ) : (
                  <span className={`claim-token claim-token--${proof}`}>
                    <ProofMark proof={proof} announce />
                    {skill}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {open && (
          <SkillDetail
            id={detailId}
            skill={open}
            verdict={verdictsBySkill.get(skillKey(open))}
            onClose={() => onToggle(`${id}:${open}`)}
          />
        )}
      </div>
    </li>
  );
}

/**
 * Extracted resume skills (FR 28-32) as a ledger: one row per category, each
 * claim marked with how far the student's GitHub backs it. Clicking a checked
 * claim opens its evidence (repos + engine explanation) inline.
 */
export default function SkillLedger({ byCategory, uncategorized, verdictsBySkill }) {
  const [openSkill, setOpenSkill] = useState(null);
  const toggle = (key) => setOpenSkill((current) => (current === key ? null : key));
  const extras = Array.isArray(uncategorized) ? uncategorized : [];
  const rowProps = { verdictsBySkill, openSkill, onToggle: toggle };

  return (
    <ul className={`ledger ${verdictsBySkill ? '' : 'ledger--unchecked'}`}>
      {sortedCategories(byCategory).map(([category, skills]) => (
        <LedgerRow
          key={category}
          id={category}
          icon={category}
          title={CATEGORY_LABELS[category] || category}
          skills={skills}
          {...rowProps}
        />
      ))}
      {extras.length > 0 && (
        <LedgerRow
          id="uncategorized"
          icon="uncategorized"
          title="Also mentioned"
          skills={extras}
          muted
          {...rowProps}
        />
      )}
    </ul>
  );
}

/**
 * Dashboard-sized view of the same claims: categories flow into columns, each
 * with a thin proof bar and its skills as marked plain text. Read-only — the
 * evidence itself lives on the Skills Status page.
 */
export function SkillProofBoard({ byCategory, uncategorized, verdictsBySkill }) {
  const extras = Array.isArray(uncategorized) ? uncategorized : [];
  const groups = [
    ...sortedCategories(byCategory).map(([category, skills]) => ({
      id: category,
      title: CATEGORY_LABELS[category] || category,
      skills,
    })),
    ...(extras.length > 0 ? [{ id: 'uncategorized', title: 'Also mentioned', skills: extras }] : []),
  ];

  return (
    <div className={`proof-board ${verdictsBySkill ? '' : 'proof-board--unchecked'}`}>
      {verdictsBySkill && (
        <ul className="proof-legend proof-board__legend">
          {['backed', 'partly', 'open'].map((p) => (
            <li key={p}>
              <ProofMark proof={p} />
              {PROOF[p].short}
            </li>
          ))}
        </ul>
      )}
      <div className="proof-board__groups">
        {groups.map(({ id, title, skills }) => {
          const sorted = [...skills].sort(byProofThenName(verdictsBySkill));
          const proofs = sorted.map((s) => proofOf(s, verdictsBySkill));
          const backed = proofs.filter((p) => p === 'backed').length;
          return (
            <section className="proof-board__group" key={id}>
              <header className="proof-board__head">
                <span className="ledger__icon">
                  <CategoryIcon category={id} />
                </span>
                <h4>{title}</h4>
                <span className="proof-board__count">
                  {verdictsBySkill ? `${backed} of ${skills.length} backed` : skills.length}
                </span>
              </header>
              {verdictsBySkill && (
                <div className="proof-board__bar" aria-hidden="true">
                  {proofs.map((p, i) => (
                    <span className={`proof-strip__cell--${p}`} key={i} />
                  ))}
                </div>
              )}
              <ul className="proof-board__skills">
                {sorted.map((skill, i) => (
                  <li key={skill} title={verdictsBySkill ? PROOF[proofs[i]].label : undefined}>
                    <ProofMark proof={proofs[i]} announce />
                    {skill}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** Skills the engine found in the student's code that the resume never claims. */
export function UnclaimedSkills({ verdicts }) {
  const unclaimed = (verdicts || []).filter((v) => v.status === 'unclaimed_strength');
  if (unclaimed.length === 0) return null;

  return (
    <section className="unclaimed">
      <div className="unclaimed__intro">
        <h3>In your code, missing from your resume</h3>
        <p className="muted">
          We found real work with these in your repositories. Add them to your resume if you'd
          stand behind them in an interview.
        </p>
      </div>
      <ul className="unclaimed__list">
        {unclaimed.map((v) => (
          <li key={v.skill}>
            <strong>{v.skill}</strong>
            {v.repos?.length > 0 && <span>{v.repos.join(', ')}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
