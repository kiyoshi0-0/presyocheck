import { useState } from 'react';
import { getThemeChoice, saveThemeChoice, type ThemeChoice } from '../lib/theme';

const OPTIONS: { id: ThemeChoice; label: string }[] = [
  { id: 'system', label: '🖥️ Auto' },
  { id: 'light', label: '☀️ Light' },
  { id: 'dark', label: '🌙 Dark' },
];

export function ThemeToggle() {
  const [choice, setChoice] = useState<ThemeChoice>(getThemeChoice);

  return (
    <div className="theme-toggle" role="group" aria-label="Colour theme">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          className={choice === o.id ? 'theme-btn theme-btn-active' : 'theme-btn'}
          aria-pressed={choice === o.id}
          onClick={() => {
            setChoice(o.id);
            saveThemeChoice(o.id);
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}