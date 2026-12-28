export function Slider({
  label,
  min,
  max,
  step,
  value,
  display,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  onChange: (v: number) => void;
}) {
  const pct = (100 * (value - min)) / (max - min);
  const origin = min < 0 ? 50 : 0;
  return (
    <label className="adjustment">
      <span className="readout">
        <span>{label}</span>
        <strong>{display}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={display}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        style={{
          backgroundImage:
            'linear-gradient(90deg, #ffffff35 ' +
            Math.min(origin, pct) +
            '%, #ffbf5b 0 ' +
            Math.max(origin, pct) +
            '%, #ffffff35 0)',
        }}
      />
    </label>
  );
}
