import { useState } from 'react';
import Measure from './Measure.jsx';
import Sync from './Sync.jsx';
import History from './History.jsx';
import Help from './Help.jsx';
import { useStored } from './useStored.js';
import * as ui from './ui.js';

export default function App() {
    const [help, setHelp] = useState(false);
    const [weighing, setWeighing] = useState(null); // {id, values, extra}
    const [history, setHistory] = useStored('history', []); // [{id, values}], oldest first

    function addWeighing(next) {
        setWeighing(next);
        navigator.storage?.persist?.(); // asks the browser not to evict the history
        setHistory((stored) => [...stored, { id: next.id, values: next.values }]);
    }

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
                    <Measure onStart={() => setWeighing(null)} onWeighing={addWeighing} />
                    {weighing && <Sync key={weighing.id} weighing={weighing} />}
                    {history.length > 0 && <History history={history} onDelete={(id) => setHistory((stored) => stored.filter((w) => w.id !== id))} />}
                </div>
            </main>
            <footer className="text-center text-sm text-muted">
                Unofficial project, not affiliated with Vitafit, Garmin, Intervals.icu or Apple.
            </footer>
        </div>
    );
}
