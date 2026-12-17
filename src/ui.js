// Tailwind classes shared by several components.
const focus = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent';
const noSpinner = '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';
const bigButton = `mt-4 min-h-12 w-full cursor-pointer rounded-lg border border-accent font-semibold disabled:cursor-default disabled:opacity-60 ${focus}`;

export const card = 'my-3 rounded-2xl bg-card p-4';
export const title = 'mb-3 text-xl font-bold';
export const subtitle = 'mb-2 font-bold';
export const label = 'block text-sm';
// text-base (16px): iOS zooms the page when a smaller field gets the focus
export const field = `mt-1 block min-h-11 w-full rounded-lg border border-line bg-page px-3 py-1.5 text-base ${noSpinner} ${focus}`;
export const bareField = `min-w-0 rounded-lg text-right tabular-nums ${noSpinner} ${focus}`;
export const check = 'flex min-h-11 items-center gap-2.5 text-sm';
export const checkbox = `size-5 shrink-0 accent-accent ${focus}`;
export const primary = `${bigButton} bg-accent text-on-accent`;
export const secondary = `${bigButton} text-accent`;
export const link = `cursor-pointer text-accent underline ${focus}`;
export const linkButton = `${link} p-2`;
export const hint = 'my-2 text-sm text-muted';

const message = 'my-2 border-l-4 py-1 pl-3 whitespace-pre-line wrap-anywhere';
export const info = `${message} border-line`;
export const good = `${message} border-good text-good`;
export const bad = `${message} border-bad text-bad`;
