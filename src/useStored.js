import { useState } from 'react';

// useState that survives reloads, in this browser only. Setting null removes the stored value.
export function useStored(key, initial) {
    const name = `vitafit-scale.${key}`;
    const [value, setValue] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem(name)) ?? initial;
        } catch {
            return initial;
        }
    });
    const store = (next) => {
        setValue(next ?? initial);
        if (next === null) localStorage.removeItem(name);
        else localStorage.setItem(name, JSON.stringify(next));
    };
    return [value, store];
}
