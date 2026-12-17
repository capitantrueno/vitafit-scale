// iOS browsers (Bluefy included) ignore download links but can share files. Desktop browsers may be able
// to share too, where a download is still the better choice.
export function prefersSharing(file) {
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS reports itself as a Mac
    return iOS && navigator.canShare?.({ files: [file] }) === true;
}

export async function shareFile(file) {
    try {
        await navigator.share({ files: [file], title: file.name });
    } catch (e) {
        // AbortError: the user closed the sheet. NotAllowedError: too long since the tap; the page offers a button.
        if (e?.name !== 'AbortError' && e?.name !== 'NotAllowedError') throw e;
    }
}

export function downloadFile(file) {
    const url = URL.createObjectURL(file);
    Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000); // revoking at once can cancel the download
}
