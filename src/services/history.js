// Chart geometry for one metric of the stored weighings [{id, values}], where id is the time in ms.
export const WIDTH = 320;
export const HEIGHT = 96;
const LEFT = 46, RIGHT = 312, TOP = 10, BOTTOM = 72;

// Weighings without the metric (no impedance measured) are skipped. An axis with no span is centred.
export function chartPoints(history, key) {
    const measured = history.filter(({ values }) => values[key]);
    const numbers = measured.map(({ values }) => Number(values[key]));
    const times = measured.map(({ id }) => id);
    const scale = (all, from, to) => {
        const min = Math.min(...all), max = Math.max(...all);
        return (n) => (min === max ? (from + to) / 2 : from + (n - min) / (max - min) * (to - from));
    };
    const x = scale(times, LEFT, RIGHT), y = scale(numbers, BOTTOM, TOP);
    return measured.map(({ id, values }, i) => ({ id, text: values[key], x: x(id), y: y(numbers[i]) }));
}

export const nearest = (points, x) => points.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
