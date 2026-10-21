import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import GlassWindow from './home/GlassWindow.jsx';

// three.js stays out of the main bundle; the frame reads fine before it lands.
const HeroWave = lazy(() => import('./home/HeroWave.jsx'));

const COPY = {
  login: {
    eyebrow: 'Evidence, not assertions',
    title: 'Turn your GitHub into proof recruiters trust.',
    lead: 'DevScore reads your resume, mines your public repositories, and turns real, shipped work into a transparent 0–100 readiness score.',
    points: [
      'Only your public repositories are analysed.',
      'Every score is explainable, down to the commits.',
      'Your score stays private until you share it.',
    ],
  },
  signup: {
    eyebrow: 'Four steps, a few minutes',
    title: 'Make your resume undeniable.',
    lead: 'Upload a resume, connect a public GitHub account, and get an evidence-backed readiness score you can put in front of any recruiter.',
    points: [
      'Free to create — no card, no trial.',
      'Skills matched against real repository evidence.',
      'A shareable breakdown recruiters actually trust.',
    ],
  },
};

const PREVIEW_SKILLS = [
  { name: 'React', color: '#4ade80' },
  { name: 'Docker', color: '#fbbf24' },
  { name: 'GraphQL', color: '#f87171' },
];

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12l5 5 9-10" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Brand panel beside the login / signup forms: the landing page's framed
 * "screen" with the glowing wave along the bottom and a floating glass card.
 */
export default function AuthAside({ variant = 'login' }) {
  const copy = COPY[variant] || COPY.login;
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from('.auth-aside__inner > *', { opacity: 0, y: 22, stagger: 0.08, duration: 0.8 }, 0.15)
        .from(
          '.auth-aside__card',
          { opacity: 0, y: 120, rotationX: 35, transformPerspective: 900, duration: 1.3 },
          0.4,
        );
      gsap.to('.auth-aside__card-float', {
        y: -10,
        duration: 3.2,
        delay: 1.8,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <aside className="auth-aside" ref={rootRef}>
      <div className="auth-aside__frame">
        <div className="auth-aside__glow" aria-hidden="true" />
        <Suspense fallback={<div className="home-wave" aria-hidden="true" />}>
          <HeroWave className="auth-aside__wave" />
        </Suspense>

        <div className="auth-aside__inner">
          <span className="auth-aside__eyebrow">{copy.eyebrow}</span>
          <h2 className="auth-aside__title">{copy.title}</h2>
          <p className="auth-aside__lead">{copy.lead}</p>
          <ul className="auth-aside__points">
            {copy.points.map((point) => (
              <li key={point}>
                <span className="auth-aside__check"><CheckIcon /></span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="auth-aside__card" aria-hidden="true">
          <div className="auth-aside__card-float">
            {variant === 'signup' ? (
              <GlassWindow title="GitHub evidence">
                <div className="gw-list">
                  {PREVIEW_SKILLS.map((s) => (
                    <div key={s.name}>
                      <span>{s.name}</span>
                      <i style={{ background: s.color }} />
                    </div>
                  ))}
                </div>
              </GlassWindow>
            ) : (
              <GlassWindow title="Readiness score">
                <div className="gw-score">
                  <div className="gw-ring" style={{ '--pct': '82%' }}><span>82</span></div>
                  <div>
                    <div className="gw-score__verdict">Strong candidate</div>
                    <div className="gw-score__desc">9 of 11 skills verified</div>
                  </div>
                </div>
              </GlassWindow>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
