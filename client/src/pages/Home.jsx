import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAuth, ROLE_HOME } from '../context/AuthContext.jsx';
import {
  ResumeIcon,
  GithubMiningIcon,
  ScoreIcon,
  EvidenceGapIcon,
} from '../components/FeatureIcons.jsx';
import GlassWindow from '../components/home/GlassWindow.jsx';
import useLenis from '../hooks/useLenis.js';
import './Home.css';

gsap.registerPlugin(ScrollTrigger);

// three.js only loads on the landing page, and after first paint.
const HeroWave = lazy(() => import('../components/home/HeroWave.jsx'));

const SKILL_STATUS = {
  verified: { label: 'Verified', fg: '#4ade80', bg: 'rgba(74, 222, 128, 0.12)' },
  partial: { label: 'Partial', fg: '#fbbf24', bg: 'rgba(251, 191, 36, 0.12)' },
  unverified: { label: 'Unverified', fg: '#f87171', bg: 'rgba(248, 113, 113, 0.12)' },
};

const HERO_SKILLS = [
  { name: 'React', status: 'verified' },
  { name: 'Node.js', status: 'verified' },
  { name: 'PostgreSQL', status: 'verified' },
  { name: 'Docker', status: 'partial' },
  { name: 'GraphQL', status: 'unverified' },
];

const HEADLINE = ['Turn', 'your', 'GitHub', 'into', 'proof', 'recruiters', 'trust.'];

const SIGNALS = [
  { label: 'Public repositories', d: 'M4 5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2V5Zm0 15a2 2 0 0 0 2 2h12v-4' },
  { label: 'Languages', d: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16' },
  { label: 'Commit history', d: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0-6v6m0 8v6' },
  { label: 'Contributions', d: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM4 16h4v4H4z' },
  { label: 'Resume claims', d: 'M7 3h7l4 4v14H6V3h1Zm2 9h6m-6 4h6' },
];

const STEPS = [
  { step: '01', title: 'Sign in with Google', body: 'No passwords. Create your account in a single click.' },
  { step: '02', title: 'Connect & upload', body: 'Link a public GitHub account and upload your resume.' },
  { step: '03', title: 'We verify', body: 'Your claimed skills are matched against real repository evidence.' },
  { step: '04', title: 'Share your score', body: 'Send recruiters an evidence-backed readiness score and breakdown.' },
];

const POINTS = [
  'Only your public repositories are analysed — nothing private is touched.',
  'Every score is explainable, down to the commits behind each skill.',
  'Your score stays private until you choose to share it.',
];

const BREAKDOWN = [
  { name: 'JavaScript / React', status: 'verified', label: 'Verified', pct: 94 },
  { name: 'Node.js / Express', status: 'verified', label: 'Verified', pct: 88 },
  { name: 'PostgreSQL', status: 'verified', label: 'Verified', pct: 76 },
  { name: 'Docker', status: 'partial', label: 'Partial evidence', pct: 42 },
  { name: 'GraphQL', status: 'unverified', label: 'Unverified', pct: 12 },
];

const EXTRACTED = ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'GraphQL', 'Python', 'AWS'];

// Deterministic "contribution graph" so it never reshuffles between renders.
const HEATMAP = Array.from({ length: 7 * 22 }, (_, i) => {
  const n = Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
  const ramp = (i % 22) / 22; // busier toward the present
  return Math.min(4, Math.floor((n * 0.75 + ramp * 0.45) * 5));
});

function BrandMark({ size = 26 }) {
  return (
    <img
      src="/brand/devscore-mark.png"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className="home-brand__mark"
    />
  );
}

function ArrowRightIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12l5 5 9-10" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StatusPill({ status, label }) {
  const st = SKILL_STATUS[status];
  return (
    <span className="skill-pill" style={{ background: st.bg, color: st.fg }}>
      <span className="skill-pill__dot" style={{ background: st.fg }} />
      {label || st.label}
    </span>
  );
}

// Cursor-follow highlight for the bento cards.
function trackPointer(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
}

export default function Home() {
  const { user, status } = useAuth();
  const isAuthed = status === 'authed' && user;
  const dashboardHref = isAuthed ? ROLE_HOME[user.role] || '/student' : null;
  const primaryHref = isAuthed ? dashboardHref : '/signup';
  const primaryLabel = isAuthed ? 'Go to Dashboard' : 'Get your score — free';

  useLenis();

  const rootRef = useRef(null);
  const scoreValueRef = useRef(null);
  const scoreRingRef = useRef(null);
  const stepCounterRef = useRef(null);

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mm = gsap.matchMedia(rootRef);

    const ctx = gsap.context(() => {
      // Compact floating nav once the framed hero has scrolled away. This is
      // navigation, not decoration, so it runs regardless of motion settings.
      ScrollTrigger.create({
        trigger: '.home-hero',
        start: 'bottom 12%',
        end: 'max',
        toggleClass: { targets: '.home-float-nav', className: 'is-visible' },
      });

      if (reduced) return;

      // ---- Hero intro ----
      gsap
        .timeline({ defaults: { ease: 'power3.out', duration: 0.8 } })
        .from('.home-frame', { opacity: 0, scale: 0.985, duration: 1.1 })
        .from('.home-topnav', { opacity: 0, y: -18 }, 0.2)
        .from('.home-hero__badge', { opacity: 0, y: 16 }, 0.35)
        .from('.hw__inner', { yPercent: 115, duration: 1, stagger: 0.055, ease: 'power4.out' }, 0.4)
        .from('.home-hero__lead', { opacity: 0, y: 18 }, 0.8)
        .from('.home-hero__actions > *', { opacity: 0, y: 14, stagger: 0.08 }, 0.9)
        .from(
          '.hero-card__float',
          { opacity: 0, y: 170, rotationX: 38, transformPerspective: 900, stagger: 0.12, duration: 1.3 },
          0.75,
        )
        .from('.home-marquee', { opacity: 0, duration: 1.2 }, 1.2);

      // Idle drift once the cards have landed.
      gsap.utils.toArray('.hero-card__float').forEach((el, i) => {
        gsap.to(el, {
          y: -10,
          duration: 3 + i * 0.6,
          delay: 2.3 + i * 0.15,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        });
      });

      // Score count-up inside the middle card.
      if (scoreValueRef.current && scoreRingRef.current) {
        const counter = { value: 0 };
        const paint = () => {
          const pct = Math.round(counter.value);
          scoreValueRef.current.textContent = pct;
          scoreRingRef.current.style.setProperty('--pct', `${pct}%`);
        };
        paint();
        gsap.to(counter, { value: 82, duration: 1.6, delay: 1.5, ease: 'power2.out', onUpdate: paint });
      }

      // ---- Hero scroll-out parallax ----
      const heroScrub = { trigger: '.home-hero', start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.home-hero__copy', { yPercent: -22, opacity: 0, ease: 'none', scrollTrigger: heroScrub });
      gsap.utils.toArray('.hero-card').forEach((card) => {
        gsap.to(card, {
          y: Number(card.dataset.speed) || -80,
          ease: 'none',
          scrollTrigger: { ...heroScrub },
        });
      });

      // ---- Generic section reveals ----
      gsap.set('[data-reveal]', { opacity: 0, y: 34, filter: 'blur(6px)' });
      ScrollTrigger.batch('[data-reveal]', {
        start: 'top 88%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.1,
            clearProps: 'filter',
          }),
      });

      // Evidence bars fill from 0 to the width React already set inline.
      gsap.utils.toArray('.evidence-bar__fill').forEach((bar) => {
        gsap.fromTo(
          bar,
          { width: '0%' },
          {
            width: bar.style.width,
            duration: 1.1,
            ease: 'power3.out',
            scrollTrigger: { trigger: bar, start: 'top 92%' },
          },
        );
      });

      // Report card drifts behind the evidence card.
      gsap.to('.home-report__back', {
        y: -60,
        rotation: -6,
        ease: 'none',
        scrollTrigger: { trigger: '.home-report', start: 'top bottom', end: 'bottom top', scrub: true },
      });

      gsap.from('.home-cta__ribs', {
        scaleY: 0.2,
        opacity: 0,
        transformOrigin: '50% 100%',
        duration: 1.4,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.home-cta__box', start: 'top 80%' },
      });
    }, rootRef);

    // ---- Pinned "how it works" on wide screens ----
    mm.add('(min-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
      const section = rootRef.current.querySelector('.home-how');
      const steps = gsap.utils.toArray('.home-step', section);
      const fill = section.querySelector('.home-how__rail-fill');
      section.classList.add('is-pinned');

      const setActive = (idx) => {
        steps.forEach((s, i) => s.classList.toggle('is-active', i <= idx));
        if (stepCounterRef.current) stepCounterRef.current.textContent = STEPS[idx].step;
      };
      setActive(0);

      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: '+=170%',
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          gsap.set(fill, { scaleY: self.progress });
          setActive(Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length)));
        },
      });

      return () => {
        section.classList.remove('is-pinned');
        steps.forEach((s) => s.classList.remove('is-active'));
      };
    });

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  const navLinks = (
    <>
      <a href="#features">Features</a>
      <a href="#how">How it works</a>
      <a href="#report">Your report</a>
    </>
  );

  const navActions = isAuthed ? (
    <Link to={dashboardHref} className="home-btn home-btn--glow home-btn--sm">Go to Dashboard</Link>
  ) : (
    <>
      <Link to="/login" className="home-link">Log in</Link>
      <Link to="/signup" className="home-btn home-btn--pill home-btn--sm">Get your score</Link>
    </>
  );

  return (
    <div className="home" ref={rootRef}>
      {/* Compact nav that appears after the hero */}
      <header className="home-float-nav">
        <Link to="/" className="home-brand"><BrandMark size={22} /><span>DevScore</span></Link>
        <nav className="home-float-nav__links" aria-label="Sections">{navLinks}</nav>
        <div className="home-float-nav__actions">{navActions}</div>
      </header>

      <main>
        {/* ================= HERO ================= */}
        <section className="home-hero">
          <div className="home-frame">
            <div className="home-frame__glow" aria-hidden="true" />
            <Suspense fallback={<div className="home-wave" aria-hidden="true" />}>
              <HeroWave />
            </Suspense>

            <header className="home-topnav">
              <Link to="/" className="home-brand"><BrandMark /><span>DevScore</span></Link>
              <nav className="home-topnav__links" aria-label="Primary">{navLinks}</nav>
              <div className="home-topnav__actions">{navActions}</div>
            </header>

            <div className="home-hero__copy">
              <span className="home-hero__badge">
                <span className="home-hero__dot" />For job-seeking developers
              </span>
              <h1 aria-label={HEADLINE.join(' ')}>
                {HEADLINE.map((w, i) => (
                  <span className="hw" key={w + i} aria-hidden="true">
                    <span className={`hw__inner ${w === 'proof' ? 'hw__inner--accent' : ''}`}>{w}</span>
                  </span>
                ))}
              </h1>
              <p className="home-hero__lead">
                DevScore reads your resume, mines your public repositories, and turns your real,
                shipped work into a transparent 0&ndash;100 readiness score.
              </p>
              <div className="home-hero__actions">
                <Link to={primaryHref} className="home-btn home-btn--glow">
                  {primaryLabel}
                  <ArrowRightIcon />
                </Link>
                <a href="#how" className="home-btn home-btn--ghost">See how it works</a>
              </div>
            </div>

            <div className="home-hero__cards">
              <div className="hero-card hero-card--left" data-speed="-60">
                <div className="hero-card__float">
                  <GlassWindow title="Resume skills parsed">
                    <div className="gw-lines">
                      <span style={{ width: '82%' }} />
                      <span style={{ width: '64%' }} />
                    </div>
                    <div className="gw-chips">
                      {EXTRACTED.slice(0, 5).map((c) => <span key={c}>{c}</span>)}
                    </div>
                  </GlassWindow>
                </div>
              </div>

              <div className="hero-card hero-card--center" data-speed="-140">
                <div className="hero-card__float">
                  <GlassWindow title="Readiness score">
                    <div className="gw-score">
                      <div className="gw-ring" ref={scoreRingRef} style={{ '--pct': '82%' }}>
                        <span ref={scoreValueRef}>82</span>
                      </div>
                      <div>
                        <div className="gw-score__verdict">Strong candidate</div>
                        <div className="gw-score__desc">9 of 11 skills verified</div>
                      </div>
                    </div>
                    <div className="gw-lines">
                      <span style={{ width: '90%' }} />
                    </div>
                  </GlassWindow>
                </div>
              </div>

              <div className="hero-card hero-card--right" data-speed="-40">
                <div className="hero-card__float">
                  <GlassWindow title="GitHub evidence">
                    <div className="gw-list">
                      {HERO_SKILLS.slice(2).map((s) => (
                        <div key={s.name}>
                          <span>{s.name}</span>
                          <i style={{ background: SKILL_STATUS[s.status].fg }} />
                        </div>
                      ))}
                    </div>
                  </GlassWindow>
                </div>
              </div>
            </div>

            <div className="home-marquee" aria-label="Signals we read">
              <div className="home-marquee__track">
                {[0, 1].map((dup) => (
                  <div className="home-marquee__group" key={dup} aria-hidden={dup === 1}>
                    {SIGNALS.map((s) => (
                      <span className="home-marquee__item" key={s.label}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d={s.d} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {s.label}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================= FEATURES ================= */}
        <section id="features" className="home-section">
          <div className="home-section__intro" data-reveal>
            <span className="home-eyebrow">What DevScore does</span>
            <h2>Everything you need to make your resume undeniable.</h2>
            <p>Built to close the gap between what you say you can do and what you&rsquo;ve actually shipped.</p>
          </div>

          <div className="home-bento">
            <article className="bento-card bento-card--wide" onPointerMove={trackPointer} data-reveal>
              <div className="bento-card__head">
                <span className="bento-card__icon"><ResumeIcon /></span>
                <h3>Resume skill extraction</h3>
                <p>An NLP module reads your resume and pulls out a structured set of the languages, frameworks and tools you claim.</p>
              </div>
              <div className="bento-visual bento-visual--resume" aria-hidden="true">
                <div className="mini-doc">
                  <span className="mini-doc__h" />
                  {[92, 78, 85, 60, 88, 70].map((w, i) => <span key={i} style={{ width: `${w}%` }} />)}
                </div>
                <div className="mini-chips">
                  {EXTRACTED.map((c) => <span key={c}>{c}</span>)}
                </div>
              </div>
            </article>

            <article className="bento-card" onPointerMove={trackPointer} data-reveal>
              <div className="bento-card__head">
                <span className="bento-card__icon"><GithubMiningIcon /></span>
                <h3>GitHub evidence mining</h3>
                <p>Repositories, languages, commits and contribution history: what you&rsquo;ve actually shipped.</p>
              </div>
              <div className="bento-visual heatmap" aria-hidden="true">
                {HEATMAP.map((lvl, i) => <i key={i} data-l={lvl} />)}
              </div>
            </article>

            <article className="bento-card" onPointerMove={trackPointer} data-reveal>
              <div className="bento-card__head">
                <span className="bento-card__icon"><ScoreIcon /></span>
                <h3>Weighted readiness score</h3>
                <p>Claims cross-referenced against evidence into one explainable 0&ndash;100 score.</p>
              </div>
              <div className="bento-visual gauge" aria-hidden="true">
                <svg viewBox="0 0 200 110">
                  <defs>
                    <linearGradient id="gaugeGrad" x1="0" x2="1">
                      <stop offset="0" stopColor="#0d9488" />
                      <stop offset="1" stopColor="#4ade80" />
                    </linearGradient>
                  </defs>
                  <path d="M20 100a80 80 0 0 1 160 0" stroke="rgba(255,255,255,0.08)" strokeWidth="14" fill="none" strokeLinecap="round" />
                  <path d="M20 100a80 80 0 0 1 160 0" stroke="url(#gaugeGrad)" strokeWidth="14" fill="none" strokeLinecap="round" pathLength="100" strokeDasharray="82 100" />
                </svg>
                <span className="gauge__value">82<small>/100</small></span>
              </div>
            </article>

            <article className="bento-card bento-card--wide" onPointerMove={trackPointer} data-reveal>
              <div className="bento-card__head">
                <span className="bento-card__icon"><EvidenceGapIcon /></span>
                <h3>Evidence gap dashboard</h3>
                <p>A clear breakdown of verified vs. unverified skills, so recruiters see substance and not a resume taken on faith.</p>
              </div>
              <div className="bento-visual gap-list" aria-hidden="true">
                {HERO_SKILLS.map((s) => (
                  <div className="gap-list__row" key={s.name}>
                    <span>{s.name}</span>
                    <StatusPill status={s.status} />
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>

        {/* ================= HOW IT WORKS ================= */}
        <section id="how" className="home-how">
          <div className="home-how__inner">
            <div className="home-how__intro" data-reveal>
              <span className="home-eyebrow">Four steps</span>
              <h2>From sign-up to shareable score in minutes.</h2>
              <p>No forms to fill in by hand. Connect, upload, and let your commits make the case.</p>
              <div className="home-how__counter" aria-hidden="true">
                <span ref={stepCounterRef}>01</span>
                <small>/ 04</small>
              </div>
            </div>

            <div className="home-how__steps">
              <div className="home-how__rail" aria-hidden="true">
                <div className="home-how__rail-fill" />
              </div>
              <ol className="home-steps">
                {STEPS.map((s) => (
                  <li className="home-step" key={s.step} data-reveal>
                    <span className="home-step__num">{s.step}</span>
                    <div>
                      <h3>{s.title}</h3>
                      <p>{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ================= REPORT ================= */}
        <section id="report" className="home-report">
          <div className="home-report__copy" data-reveal>
            <span className="home-eyebrow">Evidence, not assertions</span>
            <h2>See exactly which skills are backed by code.</h2>
            <p>
              Every claimed skill is matched against languages, commits and repositories in your
              GitHub history. You get a transparent breakdown: verified, needs more evidence, or
              unverified. So does every recruiter you share it with.
            </p>
            <ul className="home-report__points">
              {POINTS.map((p) => (
                <li key={p}>
                  <span className="home-report__check"><CheckIcon /></span>
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div className="home-report__stack">
            <div className="home-report__back" aria-hidden="true">
              <div className="report-card">
                <div className="report-card__person">
                  <span className="report-card__avatar">AR</span>
                  <div>
                    <div className="report-card__name">Amara Rao</div>
                    <div className="report-card__role">Full-stack · @amara-dev</div>
                  </div>
                </div>
                <div className="report-card__score">
                  <div className="gw-ring gw-ring--lg" style={{ '--pct': '82%' }}><span>82</span></div>
                  <div>
                    <div className="gw-score__verdict">Strong candidate</div>
                    <div className="gw-score__desc">9 of 11 claimed skills verified</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="evidence-card" data-reveal>
              <div className="evidence-card__header">
                <span className="evidence-card__title">Skill evidence breakdown</span>
                <span className="evidence-card__count">11 claimed skills</span>
              </div>
              <div className="evidence-card__list">
                {BREAKDOWN.map((b) => (
                  <div key={b.name}>
                    <div className="evidence-row__top">
                      <span>{b.name}</span>
                      <span style={{ color: SKILL_STATUS[b.status].fg }}>{b.label}</span>
                    </div>
                    <div className="evidence-bar">
                      <div className={`evidence-bar__fill evidence-bar__fill--${b.status}`} style={{ width: `${b.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="evidence-card__legend">
                {Object.entries(SKILL_STATUS).map(([k, st]) => (
                  <span key={k}><i style={{ background: st.fg }} />{st.label}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================= CTA ================= */}
        <section className="home-cta">
          <div className="home-cta__box" data-reveal>
            <div className="home-cta__ribs" aria-hidden="true" />
            <div className="home-cta__content">
              <h2>Let your code do the talking.</h2>
              <p>Connect GitHub, upload your resume, and get an evidence-backed readiness score you can put in front of any recruiter.</p>
              <Link to={primaryHref} className="home-btn home-btn--glow home-btn--lg">
                {primaryLabel}
                <ArrowRightIcon size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer__inner">
          <span className="home-brand"><BrandMark size={22} /><span>DevScore</span></span>
          <nav className="home-footer__nav" aria-label="Footer">
            {navLinks}
            <Link to="/login">Log in</Link>
          </nav>
          <span className="home-footer__copy">© {new Date().getFullYear()} DevScore · Team ScriptFusion</span>
        </div>
      </footer>
    </div>
  );
}
