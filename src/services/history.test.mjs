// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartPoints, nearest } from './history.js';

const history = [
    { id: 1000, values: { weightKg: '70', bmi: '22.0' } },
    { id: 2000, values: { weightKg: '69' } }, // no impedance: only the weight
    { id: 5000, values: { weightKg: '71', bmi: '22.0' } },
];

test('points follow the time and the value, higher values further up', () => {
    const [a, b, c] = chartPoints(history, 'weightKg');
    assert.deepEqual([a.x, b.x, c.x], [46, 112.5, 312]);
    assert.deepEqual([a.y, b.y, c.y], [41, 72, 10]);
});

test('weighings without the metric are skipped and equal values are centred', () => {
    const points = chartPoints(history, 'bmi');
    assert.deepEqual(points.map((p) => [p.id, p.text, p.y]), [[1000, '22.0', 41], [5000, '22.0', 41]]);
    assert.deepEqual(chartPoints(history, 'bmr'), []);
});

test('a single weighing is centred', () => {
    const [p] = chartPoints(history.slice(0, 1), 'weightKg');
    assert.deepEqual([p.x, p.y], [179, 41]);
});

test('nearest picks the closest point', () => {
    const points = chartPoints(history, 'weightKg');
    assert.equal(nearest(points, 0).id, 1000);
    assert.equal(nearest(points, 120).id, 2000);
    assert.equal(nearest(points, 999).id, 5000);
});
