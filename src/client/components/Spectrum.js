import { ROWS } from '../game/constants.js';

export default function Spectrum({ name, heights }) {
  return (
    <div className="spectrum" aria-label={`Spectrum of ${name}`}>
      {heights.map((height, col) => (
        <div key={col} className="spectrum-col">
          <div className="spectrum-fill" style={{ height: `${(height / ROWS) * 100}%` }} />
        </div>
      ))}
    </div>
  );
}
