import { useEffect, useState } from 'react';
import { Droplets } from 'lucide-react';

export default function SplashIntro({ onDone }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const holdMs = reduced ? 650 : 2250;
    const exitMs = 450;

    const fadeTimer = setTimeout(() => setExiting(true), holdMs);
    const doneTimer = setTimeout(() => onDone?.(), holdMs + exitMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  function handleSkip() {
    setExiting(true);
    setTimeout(() => onDone?.(), 220);
  }

  return (
    <div className={`splash-overlay ${exiting ? 'exiting' : ''}`} role="status" aria-label="Loading LifeLine Hub">
      <div className="splash-grid" aria-hidden="true" />
      <div className="splash-glow" aria-hidden="true" />

      <div className="splash-stage">
        <div className="splash-emblem" aria-hidden="true">
          <span className="splash-ring splash-ring-1" />
          <span className="splash-ring splash-ring-2" />
          <span className="splash-pulse-wave" />
          <div className="splash-logo-core">
            <Droplets size={44} strokeWidth={2.1} />
          </div>
        </div>

        <div className="splash-brand">
          <h1 className="splash-title">LifeLine Hub</h1>
          <p className="splash-subtitle">BLOOD BANK TELEMETRY OS</p>
        </div>

        <div className="splash-ecg" aria-hidden="true">
          <svg viewBox="0 0 360 44" className="splash-ecg-svg">
            <path
              className="splash-ecg-path"
              d="M0,24 L76,24 L92,24 L103,14 L114,34 L126,6 L138,38 L150,24 L210,24 L222,16 L232,24 L274,24 L284,12 L294,35 L306,8 L317,37 L328,24 L360,24"
            />
          </svg>
        </div>

        <div className="splash-loader" aria-hidden="true">
          <div className="splash-loader-track">
            <div className="splash-loader-fill" />
          </div>
          <span className="splash-status">INITIALIZING 12 MYSQL TABLES &amp; LIVE TELEMETRY...</span>
        </div>
      </div>

      <button type="button" className="splash-skip" onClick={handleSkip}>
        Skip Intro
      </button>
    </div>
  );
}
