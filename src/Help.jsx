import * as ui from './ui.js';

const TOPICS = [
    ['Which browser do I need?', <>One with Web Bluetooth. On iPhone and iPad:{' '}
        <a className={ui.link} href="https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055" target="_blank" rel="noreferrer">Bluefy</a>{' '}
        (Safari and Chrome for iOS cannot do it). On Android and computers: Chrome or Edge.</>],
    ['The scale does not connect', <>Step on it first so it wakes up. The Vitafit app must not have Bluetooth access: the scale
        accepts a single connection and that app would take it first.</>],
    ['The results differ from the Vitafit app', <>Use the same height, age, sex and athlete mode in both. The formulas here are
        equivalent to those of the Vitafit app and were checked against real weighings.</>],
    ['Where does my data go?', <>Everything is computed in your browser. For Garmin, the values and your login go through the YAGCC
        server configured for this site, which logs your email address. Intervals.icu is called directly. Apple Health is written
        by a shortcut on your iPhone. Only what you choose to remember, your profile, the selected services and the
        history of weighings stay in this browser.</>],
    ['Where is the history kept?', <>Only in this browser: other devices do not see it, and clearing the browser data deletes it.
        It keeps the values as measured, not the changes made before syncing.</>],
    ['Garmin says “too many requests”', <>Garmin is limiting logins. Wait a few hours and try once. With “Remember me” the app does not log in every
        time. Meanwhile, you can create the .fit file and import it yourself.</>],
    ['How do I set up Intervals.icu and Apple Health?', <>Both need a one-time setup, explained in the project README.</>],
    ['Credits', <>Garmin uploads use <a className={ui.link} href="https://github.com/lswiderski/yet-another-garmin-connect-client" target="_blank" rel="noreferrer">YAGCC</a> by
        Łukasz Świderski, whose WebBodyComposition led to this project.</>],
];

export default function Help() {
    return (
        <section className={ui.card}>
            <h1 className={ui.title}>Help</h1>
            {TOPICS.map(([question, answer]) => (
                <div key={question}>
                    <h2 className="mt-4 font-bold">{question}</h2>
                    <p>{answer}</p>
                </div>
            ))}
        </section>
    );
}
