import { useRef, useState } from 'react';
import { useStored } from './useStored.js';
import { yagccUploadUrl } from './services/yagcc.js';
import { uploadToIntervals, uploadToGarmin, createFitFile } from './services/sync.js';
import { appleHealthShortcutUrl } from './services/appleHealth.js';
import { intervalsSuccessMessage, intervalsErrorMessage, garminResponseMessage, garminErrorMessage } from './services/syncMessages.js';
import { downloadFile, prefersSharing, shareFile } from './fitFile.js';
import * as ui from './ui.js';

const FIELDS = [
    ['bmi', 'BMI', ''],
    ['fatPercentage', 'Body fat', '%'],
    ['skeletalMuscleKg', 'Skeletal muscle', 'kg'],
    ['waterPercentage', 'Body water', '%'],
    ['boneKg', 'Bone mass', 'kg'],
    ['visceralFat', 'Visceral fat', ''],
    ['bmr', 'Basal metabolism', 'kcal'],
    ['metabolicAge', 'Metabolic age', 'years'],
];

const NAMES = { intervals: 'Intervals.icu', garmin: 'Garmin Connect', appleHealth: 'Apple Health' };

function NumberInput({ value, onChange, ...props }) {
    return <input type="number" inputMode="decimal" step="any" min="0" value={value ?? ''}
        onChange={(e) => onChange(e.target.value)} {...props} />;
}

export default function Sync({ weighing }) {
    const [values, setValues] = useState(weighing.values);
    const [targets, setTargets] = useStored('targets', { intervals: false, garmin: false, appleHealth: false });
    // Saved only when the user ticks "Remember me" and the service has accepted them.
    const [garminSession, setGarminSession] = useStored('garminSession', null); // {email, accessToken, tokenSecret}
    const [savedApiKey, setSavedApiKey] = useStored('intervalsApiKey', null);

    const [email, setEmail] = useState(garminSession?.email ?? '');
    const [password, setPassword] = useState('');
    const [rememberGarmin, setRememberGarmin] = useState(garminSession !== null);
    const [mfa, setMfa] = useState(null); // {clientId, code} while Garmin waits for the verification code
    const [apiKey, setApiKey] = useState('');
    const [rememberApiKey, setRememberApiKey] = useState(savedApiKey !== null);

    const [results, setResults] = useState({}); // per service: {ok, message}
    const [busy, setBusy] = useState(null); // text of the step in progress
    const [fit, setFit] = useState({}); // {file} or {error}
    const running = useRef(false); // blocks a second tap before the disabled button is rendered

    const selected = Object.keys(NAMES).filter((t) => targets[t]);
    const pending = selected.filter((t) => !results[t]?.ok);
    const report = (target, ok, message) => setResults((r) => ({ ...r, [target]: { ok, message } }));

    function edit(change) {
        setValues({ ...values, ...change });
        setResults({});
        setFit({});
    }

    async function syncIntervals() {
        const key = savedApiKey ?? apiKey.trim();
        try {
            await uploadToIntervals(values, key);
            if (rememberApiKey) setSavedApiKey(key);
            report('intervals', true, intervalsSuccessMessage());
        } catch (e) {
            const { message, clearApiKey } = intervalsErrorMessage(e);
            if (clearApiKey) {
                setSavedApiKey(null);
                setApiKey('');
            }
            report('intervals', false, message);
        }
    }

    // Returns true when Garmin is waiting for the verification code.
    async function syncGarmin() {
        try {
            const answer = await uploadToGarmin(yagccUploadUrl(), values, {
                email,
                password,
                accessToken: garminSession?.accessToken,
                tokenSecret: garminSession?.tokenSecret,
                clientId: mfa?.clientId,
                mfaCode: mfa?.code.trim(),
            });
            const { message, mfaRequested } = garminResponseMessage(answer);
            const { accessToken, tokenSecret } = answer.data?.uploadResult ?? {};
            if (rememberGarmin && accessToken && tokenSecret) setGarminSession({ email, accessToken, tokenSecret });
            setMfa(mfaRequested ? { clientId: answer.data.clientId, code: '' } : null);
            report('garmin', answer.status === 201, message);
            return mfaRequested;
        } catch (e) {
            const { message, clearTokens } = garminErrorMessage(e);
            if (clearTokens) setGarminSession(null);
            if (e.response) setMfa(null);
            report('garmin', false, message);
            return false;
        }
    }

    async function exclusive(text, work) {
        if (running.current) return;
        running.current = true;
        setBusy(text);
        try {
            await work();
        } finally {
            running.current = false;
            setBusy(null);
        }
    }

    const sync = (event) => {
        event.preventDefault();
        return exclusive('Syncing…', async () => {
            // only what is still pending: a retry must not upload the same weighing twice
            if (pending.includes('intervals')) {
                setBusy('Sending to Intervals.icu…');
                await syncIntervals();
            }
            if (pending.includes('garmin')) {
                setBusy('Sending to Garmin…');
                if (await syncGarmin()) return;
            }
            // last, because the shortcut leaves the browser
            if (pending.includes('appleHealth')) {
                if (!values.bmi || !values.fatPercentage) {
                    report('appleHealth', false, 'Apple Health: the shortcut needs BMI and body fat. Fill them in or untick Apple Health.');
                    return;
                }
                report('appleHealth', true, 'Apple Health: the weighing was handed to the “Vitafit to Health” shortcut.');
                window.location.href = appleHealthShortcutUrl({
                    weightKg: Number(values.weightKg),
                    bmi: Number(values.bmi),
                    fatPercentage: Number(values.fatPercentage),
                });
            }
        });
    };

    async function deliver(file) {
        try {
            if (prefersSharing(file)) await shareFile(file);
            else downloadFile(file);
        } catch (e) {
            setFit({ file, error: `The .fit file could not be shared (${e.message}).` });
        }
    }

    const createFit = () => exclusive('Creating .fit file…', async () => {
        setFit({});
        let file;
        try {
            file = await createFitFile(yagccUploadUrl(), values);
        } catch (e) {
            setFit({ error: garminErrorMessage(e).message });
            return;
        }
        setFit({ file });
        await deliver(file);
    });

    return (
        <form onSubmit={sync}>
            <section className={ui.card}>
                <label className="flex items-baseline justify-center gap-1.5 text-2xl">
                    <span className="sr-only">Weight (kg)</span>
                    <NumberInput className={`${ui.bareField} w-[4.6ch] text-[4rem] leading-tight font-bold`} required value={values.weightKg} onChange={(weightKg) => edit({ weightKg })} />
                    <span aria-hidden="true">kg</span>
                </label>
                <div>
                    {FIELDS.map(([key, label, unit]) => (
                        <label key={key} className="grid grid-cols-[1fr_5.5rem_2.8rem] items-center gap-2 border-t border-line">
                            <span>{label}</span>
                            <NumberInput className={`${ui.bareField} min-h-11 px-3 font-semibold`} value={values[key]} onChange={(v) => edit({ [key]: v })} />
                            <span className="text-sm text-muted">{unit}</span>
                        </label>
                    ))}
                </div>
                {weighing.extra && <p className={ui.hint}>{weighing.extra}</p>}
            </section>

            <section className={ui.card}>
                <h2 className={ui.subtitle}>Send to</h2>
                <div>
                    {Object.entries(NAMES).map(([target, name]) => (
                        <label className={ui.check} key={target}>
                            <input className={ui.checkbox} type="checkbox" checked={targets[target]}
                                onChange={(e) => setTargets({ ...targets, [target]: e.target.checked })} />
                            {name}
                        </label>
                    ))}
                </div>

                {targets.intervals && (savedApiKey
                    ? <p className="mt-2 flex items-center justify-between border-t border-line">Intervals.icu: API key saved
                        <button type="button" className={ui.linkButton} onClick={() => setSavedApiKey(null)}>Forget</button></p>
                    : <div className="mt-2 grid gap-2.5 border-t border-line pt-3">
                        <label className={ui.label}>Intervals.icu API key
                            <input className={ui.field} type="password" autoComplete="off" required value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
                        </label>
                        <label className={ui.check}>
                            <input className={ui.checkbox} type="checkbox" checked={rememberApiKey} onChange={(e) => setRememberApiKey(e.target.checked)} />
                            Remember me in this browser
                        </label>
                    </div>)}

                {targets.garmin && (garminSession
                    ? <p className="mt-2 flex items-center justify-between border-t border-line">Garmin: {garminSession.email}
                        <button type="button" className={ui.linkButton} onClick={() => setGarminSession(null)}>Forget</button></p>
                    : <div className="mt-2 grid gap-2.5 border-t border-line pt-3">
                        <label className={ui.label}>Garmin email
                            <input className={ui.field} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
                        </label>
                        <label className={ui.label}>Garmin password
                            <input className={ui.field} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        </label>
                        <label className={ui.check}>
                            <input className={ui.checkbox} type="checkbox" checked={rememberGarmin} onChange={(e) => setRememberGarmin(e.target.checked)} />
                            Remember me in this browser (the password is never saved)
                        </label>
                    </div>)}
                {targets.garmin && mfa && (
                    <label className={`${ui.label} mt-3`}>Garmin verification code
                        <input className={ui.field} type="text" inputMode="numeric" autoComplete="one-time-code" required autoFocus
                            value={mfa.code} onChange={(e) => setMfa({ ...mfa, code: e.target.value })} />
                    </label>
                )}

                <button type="submit" className={ui.primary} disabled={busy !== null || pending.length === 0}>
                    {busy ?? (selected.length === 0 ? 'Choose where to send it' : pending.length === 0 ? 'Sent' : 'Sync')}
                </button>
                <div aria-live="polite">
                    {selected.filter((t) => results[t]).map((t) => (
                        <p key={t} className={results[t].ok ? ui.good : t === 'garmin' && mfa ? ui.info : ui.bad}>{results[t].message}</p>
                    ))}
                </div>
                {selected.length > 0 && pending.length === 0 && busy === null
                    && <button type="button" className={ui.linkButton} onClick={() => setResults({})}>Send again</button>}
            </section>

            <section className={ui.card}>
                <h2 className={ui.subtitle}>Garmin without a password</h2>
                <p className={ui.hint}>Create a .fit file and import it yourself in{' '}
                    <a className={ui.link} href="https://connect.garmin.com/modern/import-data" target="_blank" rel="noreferrer">Garmin Connect</a>.</p>
                <button type="button" className={ui.secondary} onClick={createFit} disabled={busy !== null}>Create .fit file</button>
                {fit.error && <p className={ui.bad} role="alert">{fit.error}</p>}
                {fit.file && <p className={ui.good}>{fit.file.name} is ready.{' '}
                    <button type="button" className={ui.linkButton} onClick={() => deliver(fit.file)}>
                        {prefersSharing(fit.file) ? 'Save or share it' : 'Download again'}
                    </button></p>}
            </section>
        </form>
    );
}
