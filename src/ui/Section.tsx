import { useState, type ReactNode } from 'react';

export function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-white/[0.06] last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-4 py-2.5 text-left group"
      >
        <span className="text-[10px] font-bold text-zinc-300 group-hover:text-zinc-300 uppercase tracking-[0.14em] transition-colors">
          {title}
        </span>
        <svg
          className={`w-3 h-3 text-zinc-600 group-hover:text-zinc-400 transition-transform duration-200 ${open ? '' : '-rotate-90'}`}
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 4l4 4 4-4" />
        </svg>
      </button>
      {open && <div className="px-4 pb-5 space-y-3">{children}</div>}
    </div>
  );
}
