import { useState } from 'react';
import { FIELDS } from './Sync.jsx';
import { chartPoints, nearest, HEIGHT, WIDTH } from './services/history.js';
import * as ui from './ui.js';

const METRICS = [
    ['weightKg', 'Weight', 'kg'],
    ...FIELDS,
    ['musclePercentage', 'Muscle', '%'],
    ['muscleKg', 'Muscle mass', 'kg'],
    ['proteinPercentage', 'Protein', '%'],
];

const day = (id) => new Date(id).toLocaleDateString();

function Chart({ label, unit, points }) {
    const [activeId, setActiveId] = useState(null); // weighing under the pointer
    const last = points.at(-1);
    const shown = points.find((p) => p.id === activeId) ?? last;
    const low = points.reduce((a, b) => (b.y > a.y ? b : a));
    const high = points.reduce((a, b) => (b.y < a.y ? b : a));

    function point(e) {
        const box = e.currentTarget.getBoundingClientRect();
        setActiveId(nearest(points, (e.clientX - box.left) / box.width * WIDTH).id);
    }

    return (
        <div className="border-t border-line py-3">
            <div className="flex items-baseline justify-between gap-2">
                <h3>{label}</h3>
                <p><span className="text-sm text-muted">{day(shown.id)}</span> <strong>{shown.text}</strong> <span className="text-sm text-muted">{unit}</span></p>
            </div>
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full touch-pan-y" role="img"
                aria-label={`${label}: ${points.length} weighings, latest ${last.text} ${unit}, lowest ${low.text}, highest ${high.text}`}
                onPointerDown={point} onPointerMove={point}
                onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActiveId(null); }}>
                <g className="fill-muted text-[11px]">
                    {(low.y === high.y ? [low] : [low, high]).map((p) => (
                        <g key={p.id}>
                            <line x1="46" x2="312" y1={p.y} y2={p.y} className="stroke-line" />
                            <text x="40" y={p.y + 4} textAnchor="end">{p.text}</text>
                        </g>
                    ))}
                    {points.length === 1
                        ? <text x={last.x} y="92" textAnchor="middle">{day(last.id)}</text>
                        : <>
                            <text x="46" y="92">{day(points[0].id)}</text>
                            <text x="312" y="92" textAnchor="end">{day(last.id)}</text>
                        </>}
                </g>
                {shown.id === activeId && <line x1={shown.x} x2={shown.x} y1="6" y2="76" className="stroke-muted" />}
                <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" strokeWidth="2"
                    strokeLinejoin="round" strokeLinecap="round" className="stroke-accent" />
                <circle cx={shown.x} cy={shown.y} r="5" strokeWidth="2" className="fill-accent stroke-card" />
            </svg>
        </div>
    );
}

export default function History({ history, onDelete }) {
    return (
        <section className={ui.card}>
            <h2 className={ui.title}>History</h2>
            {METRICS.map(([key, label, unit]) => {
                const points = chartPoints(history, key);
                return points.length > 0 && <Chart key={key} label={label} unit={unit} points={points} />;
            })}
            <details className="border-t border-line pt-3">
                <summary className="cursor-pointer">All weighings</summary>
                <div className="relative overflow-x-auto">
                    <table className="text-right text-sm whitespace-nowrap tabular-nums">
                        <thead>
                            <tr>
                                <th className="p-2 text-left">Date</th>
                                {METRICS.map(([key, label, unit]) => <th key={key} className="p-2">{label}{unit && ` (${unit})`}</th>)}
                                <th><span className="sr-only">Delete</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {history.toReversed().map(({ id, values }) => {
                                const when = new Date(id).toLocaleString();
                                return (
                                    <tr key={id} className="border-t border-line">
                                        <td className="p-2 text-left">{when}</td>
                                        {METRICS.map(([key]) => <td key={key} className="p-2">{values[key] ?? '–'}</td>)}
                                        <td><button type="button" className={ui.linkButton} aria-label={`Delete the weighing of ${when}`}
                                            onClick={() => { if (window.confirm(`Delete the weighing of ${when}?`)) onDelete(id); }}>Delete</button></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </details>
        </section>
    );
}
