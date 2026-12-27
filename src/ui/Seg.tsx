import type { ReactNode } from 'react';

/**
 * Segmented button group. One visual system for every mode picker
 * (throw type, spin, plastic, camera modes...). Active state, hover and
 * press feedback live in the `.seg-btn` CSS class.
 */
export function SegGroup({ children }: { children: ReactNode }) {
  return (
    <div
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${count(children)}, minmax(0,1fr))` }}
    >
      {children}
    </div>
  );
}

function count(node: ReactNode): number {
  return Array.isArray(node) ? node.length : 1;
}

export function SegItem({
  active,
  disabled,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  title?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="seg-btn"
      aria-pressed={active}
      data-active={active ? 'true' : undefined}
      disabled={disabled}
      title={title}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
