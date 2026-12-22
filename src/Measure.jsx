import { useRef, useState } from 'react';
import { useStored } from './useStored.js';
import { readVitafit } from './services/vitafit.js';
import { computeBodyComposition, checkInput } from './services/bodyComposition.js';
import * as ui from './ui.js';

// Bluefy rejects with plain objects instead of Errors (2 = its device list was closed without picking anything).
function describeError(e) {
    if (e instanceof Error) return `${e.name}: ${e.message}`;
    return `Bluetooth error ${JSON.stringify(e) ?? String(e)}. No device was picked: step on the scale first so it wakes up, `
        + 'then pick "Vitafit Body Fat" in the list. If no list appears, check that the browser is allowed to use '
        + 'Bluetooth (iOS: Settings > Privacy & Security > Bluetooth).';
}

function toWeighing(r) {
    return {
        values: {
            weightKg: String(r.weightKg),
            bmi: r.bmi.toFixed(1),
            fatPercentage: r.fatPercentage.toFixed(1),
            skeletalMuscleKg: r.skeletalMuscleKg.toFixed(1),
            waterPercentage: r.waterPercentage.toFixed(1),
            boneKg: r.boneKg.toFixed(2),
            visceralFat: String(r.visceralFat),
            metabolicAge: String(r.metabolicAge),
            bmr: String(r.bmr),
            musclePercentage: r.musclePercentage.toFixed(1),
            muscleKg: r.muscleKg.toFixed(1),
            proteinPercentage: r.proteinPercentage.toFixed(1),
        },
        extra: `Muscle ${r.musclePercentage.toFixed(1)} % (${r.muscleKg.toFixed(1)} kg) · `
            + `Protein ${r.proteinPercentage.toFixed(1)} % · Impedance ${r.impedance}`,
    };
}

export default function Measure({ onStart, onWeighing }) {
    const [profile, setProfile] = useStored('profile', { height: '', age: '', sex: 'male', athlete: false });
    const [scanning, setScanning] = useState(false);
    const [error, setError] = useState('');
    const [log, setLog] = useState([]);
    const form = useRef(null);
    const set = (change) => setProfile({ ...profile, ...change });

    async function scan() {
        if (!form.current.reportValidity()) return;
        setError('');
        setLog([]);
        onStart();
        if (!navigator.bluetooth) {
            setError('This browser has no Web Bluetooth. On iPhone and iPad use Bluefy; elsewhere, Chrome or Edge.');
            return;
        }
        setScanning(true);
        try {
            const { weight, impedance } = await readVitafit({ onStatus: (text) => setLog((l) => [...l.slice(-30), text]) });
            const input = { ...profile, height: Number(profile.height), age: Number(profile.age), weight, impedance };
            const problem = impedance === null ? 'no impedance measured (step on barefoot)' : checkInput(input);
            if (problem) setError(`Only the weight is available: ${problem}.`);
            onWeighing({
                id: Date.now(),
                ...(problem ? { values: { weightKg: String(weight) } } : toWeighing(computeBodyComposition(input))),
            });
        } catch (e) {
            setError(describeError(e));
        } finally {
            setScanning(false);
        }
    }

    return (
        <section className={ui.card}>
            <h1 className={ui.title}>Weigh in</h1>
            <form ref={form} onSubmit={(e) => { e.preventDefault(); scan(); }}>
                <fieldset className="grid grid-cols-2 items-end gap-3" disabled={scanning}>
                    <label className={ui.label}>Height (cm)
                        <input className={ui.field} type="number" inputMode="numeric" min="50" max="220" required value={profile.height}
                            onChange={(e) => set({ height: e.target.value })} />
                    </label>
                    <label className={ui.label}>Age
                        <input className={ui.field} type="number" inputMode="numeric" min="1" max="99" required value={profile.age}
                            onChange={(e) => set({ age: e.target.value })} />
                    </label>
                    <label className={ui.label}>Sex
                        <select className={ui.field} value={profile.sex} onChange={(e) => set({ sex: e.target.value })}>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </select>
                    </label>
                    <label className={ui.check}>
                        <input className={ui.checkbox} type="checkbox" checked={profile.athlete} onChange={(e) => set({ athlete: e.target.checked })} />
                        Athlete
                    </label>
                </fieldset>
                {/* a click handler, not a submit: the Bluetooth list needs the user's tap */}
                <button type="button" className={ui.primary} onClick={scan} disabled={scanning}>
                    {scanning ? 'Waiting for the scale…' : 'Connect to scale'}
                </button>
            </form>
            <p className={ui.hint}>Step on barefoot, tap the button and pick “Vitafit Body Fat”.</p>
            {error && <p className={ui.bad} role="alert">{error}</p>}
            {log.length > 0 && (
                <details>
                    <summary className="cursor-pointer text-sm text-muted">Bluetooth log</summary>
                    <pre className="text-xs whitespace-pre-wrap wrap-anywhere">{log.join('\n')}</pre>
                </details>
            )}
        </section>
    );
}
