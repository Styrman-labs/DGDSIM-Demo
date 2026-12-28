import { useEffect, useMemo, useRef } from 'react';
import { SIM_DT_S } from '@/physics/constants';
import { showResult, useAppStore } from '@/store/app-store';
import { aimAt, HOLE_M, surfaceHeightM } from './course';

export function FlightChart() {
  const result = useAppStore((s) => s.trajectories[0])!;
  const reference = useAppStore((s) => s.reference);
  const active = useAppStore((s) => s.isAnimating);
  const landed = useAppStore(showResult);
  const aim = useAppStore((s) => s.aimDeg);
  const setThrow = useAppStore((s) => s.setThrow);
  const stop = useAppStore((s) => s.stopAnimation);
  const plan = useRef<SVGCircleElement>(null);
  const side = useRef<SVGCircleElement>(null);
  const topPath = useRef<SVGPolylineElement>(null);
  const sidePath = useRef<SVGPolylineElement>(null);
  const { points, hangTimeS } = result;

  const plot = useMemo(() => {
    const bounds = reference ? points.concat(reference.flight.points) : points;
    const xMax = 25 * Math.ceil(bounds.reduce((max, p) => Math.max(max, p.x), HOLE_M + 10) / 25);
    const xMin = 25 * Math.floor(bounds.reduce((min, p) => Math.min(min, p.x), 0) / 25);
    const lateral = 5 * Math.ceil(bounds.reduce((max, p) => Math.max(max, Math.abs(p.y)), 25) / 5);
    const height =
      5 * Math.ceil(Math.max(10, result.maxHeightM, reference?.flight.maxHeightM ?? 0) / 5);
    const x = (meters: number) => 58 + (600 * (meters - xMin)) / (xMax - xMin);
    const top = (meters: number) => 123 + (72 * meters) / lateral;
    const minHeight = -1;
    const elevation = (m: number) => 447 - (144 * (m - minHeight)) / (height - minHeight);
    const xy = points.map((p) => ({
      x: x(p.x),
      top: top(p.y),
      y: elevation(p.z),
    }));
    const line = (axis: 'top' | 'y') => xy.map((p) => p.x.toFixed(2) + ',' + p[axis].toFixed(2));
    const ground = points
      .filter((_, i) => i % 10 === 0 || i === points.length - 1)
      .map((p) => [x(p.x), elevation(surfaceHeightM(p.x, p.y))].join(','))
      .join(' ');
    return {
      xy,
      basePlan: reference?.flight.points.map((p) => [x(p.x), top(p.y)].join(',')).join(' '),
      baseSide: reference?.flight.points.map((p) => [x(p.x), elevation(p.z)].join(',')).join(' '),
      ground,
      elevation,
      lateral,
      height,
      xMax,
      xMin,
      x,
      top,
      plan: line('top'),
      side: line('y'),
    };
  }, [points, result.maxHeightM, reference]);

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const start = performance.now();
    function draw(now: number) {
      const elapsed = Math.max(0, (now - start) / 1000);
      if (elapsed >= hangTimeS) {
        stop();
        return;
      }
      const idx = Math.floor(elapsed / SIM_DT_S);
      const p = plot.xy[idx]!;
      topPath.current?.setAttribute('points', plot.plan.slice(0, idx + 1).join(' '));
      sidePath.current?.setAttribute('points', plot.side.slice(0, idx + 1).join(' '));
      plan.current?.setAttribute('cx', String(p.x));
      plan.current?.setAttribute('cy', String(p.top));
      side.current?.setAttribute('cx', String(p.x));
      side.current?.setAttribute('cy', String(p.y));
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [plot, active, stop, hangTimeS]);

  const last = plot.xy[plot.xy.length - 1]!;
  const slope = Math.tan((aim * Math.PI) / 180);
  const end = Math.min(HOLE_M, plot.lateral / Math.abs(slope));
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#102322] px-4 pt-36 pb-20 min-[900px]:pl-[278px] min-[900px]:pr-[318px] min-[900px]:pb-4">
      <div className="w-full max-w-[970px]">
        <svg
          viewBox="0 0 680 500"
          className="w-full max-h-[calc(100dvh-15rem)]"
          role="img"
          aria-label="Overhead flight and height plotted against downrange distance in metres"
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
                    {plot.xMin + ((plot.xMax - plot.xMin) * t) / 4} m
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
            <text x="48" y={plot.elevation(0)}>
              0
            </text>
          </g>
          <path d={`M58 ${plot.elevation(0)}H658`} stroke="#79918e" strokeDasharray="5 6" />
          {landed && <polyline points={plot.ground} fill="none" stroke="#90a65a" strokeWidth="2" />}
          <path d="M58 123H658" stroke="#79918e" strokeDasharray="5 6" />
          <line
            x1={plot.x(0)}
            y1="123"
            x2={plot.x(end)}
            y2={plot.top(slope * end)}
            stroke="#ffd076"
            strokeWidth="2"
            strokeDasharray="8 6"
          />
          <circle cx={plot.x(HOLE_M)} cy="123" r="8" fill="none" stroke="#ffd076" strokeWidth="3" />
          <text x={plot.x(HOLE_M)} y="101" textAnchor="middle" fill="#ffd076" fontSize="15">
            Basket
          </text>
          {reference && (
            <g fill="none" stroke="#7dd3fc" strokeWidth="3" strokeDasharray="6 4">
              <polyline points={plot.basePlan} />
              <polyline points={plot.baseSide} />
            </g>
          )}
          {(active || landed) && (
            <g fill="none" stroke="#4fe0b0" strokeWidth="4" strokeLinejoin="round">
              <polyline ref={topPath} points={landed ? plot.plan.join(' ') : ''} />
              <polyline ref={sidePath} points={landed ? plot.side.join(' ') : ''} />
            </g>
          )}
          <g key={active ? 'moving' : 'resting'} fill="#ffb344" stroke="#102322" strokeWidth="2">
            <circle
              ref={plan}
              r="8"
              cx={landed ? last.x : plot.x(0)}
              cy={landed ? last.top : 123}
            />
            <circle
              ref={side}
              r="8"
              cx={landed ? last.x : plot.x(0)}
              cy={landed ? last.y : plot.xy[0]!.y}
            />
          </g>
          {landed && result.contact && (
            <g stroke="#ffd076" fill="none" strokeWidth="3">
              <circle
                r="11"
                cx={plot.x(result.contact.firstPoint.x)}
                cy={plot.top(result.contact.firstPoint.y)}
              />
              <circle
                r="11"
                cx={plot.x(result.contact.firstPoint.x)}
                cy={plot.elevation(result.contact.firstPoint.z)}
              />
            </g>
          )}
          {!active && (
            <rect
              x="58"
              y="51"
              width="600"
              height="144"
              fill="transparent"
              cursor="crosshair"
              onClick={(event) => {
                const b = event.currentTarget.getBoundingClientRect();
                const x =
                  plot.xMin + ((event.clientX - b.left) / b.width) * (plot.xMax - plot.xMin);
                const y = ((event.clientY - b.top) / b.height - 0.5) * 2 * plot.lateral;
                const aimDeg = aimAt(x, y);
                if (aimDeg !== null) setThrow({ aimDeg });
              }}
            />
          )}
        </svg>
        <p className="text-xs text-zinc-300">2D view · WebGL 2 unavailable</p>
      </div>
    </div>
  );
}
