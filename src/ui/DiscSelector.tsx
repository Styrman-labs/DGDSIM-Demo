import { discs } from '@/lib/preferences';
import { useAppStore } from '@/store/app-store';

const colors = ['#73d3ba', '#8bc2ff', '#ffbf52', '#ff8469'];
const fields = ['speed', 'glide', 'turn', 'fade'] as const;

export function DiscSelector() {
  const speed = useAppStore((s) => s.speed);
  const set = useAppStore((s) => s.setThrow);
  const chosen = discs.find((d) => d.speed === speed)!;
  return (
    <section aria-label="Disc profiles">
      <div className="profile-grid">
        {discs.map(({ name, speed, glide, turn, fade }, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={chosen.name === name}
            onClick={() => set({ speed, glide, turn, fade })}
          >
            <svg
              width="29"
              height="22"
              viewBox="0 0 36 25"
              aria-hidden="true"
              style={{ color: colors[i] }}
              transform="rotate(-16)"
            >
              <ellipse
                cx="18"
                cy="14"
                rx="16"
                ry={6.8 - i * 0.66}
                fill="currentColor"
                opacity=".6"
              />
              <ellipse cx="18" cy="11.5" rx="16" ry={6.8 - i * 0.66} fill="currentColor" />
              <ellipse
                cx="18"
                cy="11.5"
                rx={13 - i}
                ry={4.9 - i * 0.65}
                fill="none"
                stroke="#181911"
                opacity=".3"
              />
              <path
                d="M7 11Q12 7 21 8"
                stroke="white"
                opacity=".6"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            {name}
          </button>
        ))}
      </div>
      <dl className="numbers">
        {fields.map((k) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{chosen[k]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
