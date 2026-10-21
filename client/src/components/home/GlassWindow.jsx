import './visuals.css';

/*
 * Frosted "app window" card used over the hero wave: traffic-light dots, a
 * title, then whatever preview content the caller passes in.
 */
export default function GlassWindow({ title, children, className = '' }) {
  return (
    <div className={`glass-window ${className}`}>
      <div className="glass-window__bar" aria-hidden="true">
        <i style={{ background: '#ff5f57' }} />
        <i style={{ background: '#febc2e' }} />
        <i style={{ background: '#28c840' }} />
      </div>
      <div className="glass-window__title">{title}</div>
      <div className="glass-window__body">{children}</div>
    </div>
  );
}
