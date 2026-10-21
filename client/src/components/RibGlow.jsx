/*
 * The landing page's ribbed green glow, in pure CSS — a lightweight echo of the
 * three.js hero wave for panels where a WebGL canvas would be overkill. Purely
 * decorative; the parent needs `position: relative` and `overflow: hidden`.
 */
export default function RibGlow({ className = '' }) {
  return <div className={`rib-glow ${className}`} aria-hidden="true" />;
}
