import { useState } from 'react';
import Measure from './Measure.jsx';
import Sync from './Sync.jsx';
import Help from './Help.jsx';
import * as ui from './ui.js';

export default function App() {
    const [help, setHelp] = useState(false);
    const [weighing, setWeighing] = useState(null); // {id, values, extra}

    return (
        <div className="mx-auto max-w-120 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <header className="flex min-h-11 items-center justify-between rounded-2xl bg-linear-100 from-brand-from via-brand-via via-55% to-brand-to px-4 text-white">
                <strong>vitafit-scale</strong>
                <button type="button" className="cursor-pointer p-2 underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white" onClick={() => setHelp(!help)}>{help ? 'Close help' : 'Help'}</button>
            </header>
            <main>
                {help && <Help />}
                {/* hidden, not removed: opening the help must not lose a weighing */}
                <div hidden={help}>
                    <Measure onStart={() => setWeighing(null)} onWeighing={setWeighing} />
                    {weighing && <Sync key={weighing.id} weighing={weighing} />}
                </div>
            </main>
            <footer className="text-center text-sm text-muted">
                Unofficial project, not affiliated with Vitafit, Garmin, Intervals.icu or Apple.
            </footer>
        </div>
    );
}
