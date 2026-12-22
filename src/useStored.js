import { useState } from 'react';

// useState that survives reloads, in this browser only. Setting null removes the stored value.
// The setter also takes a function, which gets what is stored now: another tab may have changed it.
export function useStored(key, initial) {
    const name = `vitafit-scale.${key}`;
    const read = () => {
        try {
            return JSON.parse(localStorage.getItem(name)) ?? initial;
        } catch {
            return initial;
        }
    };
    const [value, setValue] = useState(read);
    const store = (change) => {
        const next = typeof change === 'function' ? change(read()) : change;
        setValue(next ?? initial);
        if (next === null) localStorage.removeItem(name);
        else localStorage.setItem(name, JSON.stringify(next));
    };
    return [value, store];
}
