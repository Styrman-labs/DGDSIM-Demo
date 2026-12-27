import { useEffect, useMemo, useRef } from 'react';
import { SIM_DT_S } from '@/physics/constants';
import { useAppStore } from '@/store/app-store';

export function FlightChart() {
  const result = useAppStore((s) => s.trajectories[0])!;
  const active = useAppStore((s) => s.isAnimating);
  const stop = useAppStore((s) => s.stopAnimation);
  const plan = useRef<SVGCircleElement>(null);
  const side = useRef<SVGCircleElement>(null);
  const { points } = result;
  const plot = useMemo(() => {
    const xMax = 25 * Math.ceil(points.reduce((max, p) => Math.max(max, p.x), 50) / 25);
    const lateral = 5 * Math.ceil(points.reduce((max, p) => Math.max(max, Math.abs(p.y)), 10) / 5);
    const height = 5 * Math.ceil(Math.max(5, result.maxHeightM) / 5);
    const xy = points.map((p) => ({
      x: 58 + (600 * p.x) / xMax,
      top: 123 + (72 * p.y) / lateral,
      y: 447 - (144 * p.z) / height,
    }));
    const line = (axis: 'top' | 'y') =>
      xy
        .filter((_, i) => !(i % 4) || i === points.length - 1)
        .map((p) => p.x.toFixed(2) + ',' + p[axis].toFixed(2))
        .join(' ');
    return { xy, lateral, height, xMax, top: line('top'), side: line('y') };
  }, [points, result.maxHeightM]);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const start = performance.now();
    function draw(now: number) {
      const idx = Math.max(0, Math.floor((now - start) / (SIM_DT_S * 1000)));
      if (idx >= plot.xy.length) {
        stop();
        return;
      }
      const p = plot.xy[idx]!;
      plan.current?.setAttribute('cx', String(p.x));
      plan.current?.setAttribute('cy', String(p.top));
      side.current?.setAttribute('cx', String(p.x));
      side.current?.setAttribute('cy', String(p.y));
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [plot, active, stop]);
  const last = plot.xy[plot.xy.length - 1]!;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#102322] px-4 min-[900px]:pl-[278px] min-[900px]:pr-[318px]">
      <div className="w-full max-w-[970px]">
        <div className="mb-4 text-xs text-emerald-200">Flight analysis · 2D</div>
        <svg
          viewBox="0 0 680 500"
          className="w-full max-h-[70dvh]"
          role="img"
          aria-label="Overhead flight and height plotted against distance from the tee in metres"
        >
          <g fill="#eafff7" fontSize="18" fontWeight="600">
            <text x="58" y="24">
              Overhead
            </text>
            <text x="58" y="276">
              Height
            </text>
          </g>
          {[51, 303].map((y) => (
            <g key={y} stroke="#345351">
              <rect x="58" y={y} width="600" height="144" rx="3" fill="#0b1c1c" />
              {[0, 1, 2, 3, 4].map((t) => (
                <g key={t}>
                  <line x1={58 + t * 150} y1={y} x2={58 + t * 150} y2={y + 144} />
                  <text
                    x={58 + t * 150}
                    y={y + 169}
                    fill="#b3cbc7"
                    stroke="none"
                    textAnchor="middle"
                    fontSize="16"
                  >
                    {(plot.xMax * t) / 4} m
                  </text>
                </g>
              ))}
            </g>
          ))}
          <g textAnchor="end" fill="#b3cbc7" fontSize="16">
            <text x="48" y="58">
              {plot.lateral} L
            </text>
            <text x="48" y="130">
              0
            </text>
            <text x="48" y="195">
              {plot.lateral} R
            </text>
            <text x="48" y="307">
              {plot.height} m
            </text>
            <text x="48" y="447">
              0
            </text>
          </g>
          <path d="M58 123H658" stroke="#79918e" strokeDasharray="5 6" />
          <g fill="none" stroke="#4fe0b0" strokeWidth="4" strokeLinejoin="round">
            <polyline points={plot.top} />
            <polyline points={plot.side} />
          </g>
          <g fill="#ffb344" stroke="#102322" strokeWidth="2">
            <circle ref={plan} r="8" cx={active ? 58 : last.x} cy={active ? 123 : last.top} />
            <circle ref={side} r="8" cx={active ? 58 : last.x} cy={active ? plot.xy[0]!.y : last.y} />
          </g>
        </svg>
        <p className="text-xs text-zinc-300">
          WebGL 2 is unavailable. You can still change your throw and play the flight here.
        </p>
      </div>
    </div>
  );
}
