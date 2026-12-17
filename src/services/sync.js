// Requests to Intervals.icu and to the YAGCC proxy (Garmin Connect).
// Values come from the form as text; an empty one means "not measured" and is left out of the request.
const number = (text) => (text === '' || text == null ? undefined : Number(text));

const garminValues = (v) => ({
    timeStamp: -1, // YAGCC uses the current time
    weight: number(v.weightKg),
    percentFat: number(v.fatPercentage),
    percentHydration: number(v.waterPercentage),
    boneMass: number(v.boneKg),
    muscleMass: number(v.skeletalMuscleKg),
    visceralFatRating: number(v.visceralFat),
    metabolicAge: number(v.metabolicAge),
    bodyMassIndex: number(v.bmi),
});

const pad = (n) => String(n).padStart(2, '0');
// The user's calendar day: toISOString() would give yesterday's date shortly after midnight in Europe.
export const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parse = (text) => {
    try { return JSON.parse(text); } catch { return text; }
};

// HTTP errors carry {response: {status, data}}; without a response the server did not answer.
async function sendJson(url, method, body, headers = {}) {
    const response = await fetch(url, {
        method,
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
    });
    if (!response.ok) {
        throw Object.assign(new Error(`HTTP ${response.status}`),
            { response: { status: response.status, data: parse(await response.text()) } });
    }
    return response;
}

export async function uploadToIntervals(values, apiKey) {
    await sendJson('https://intervals.icu/api/v1/athlete/0/wellness', 'PUT', {
        id: localDay(),
        weight: number(values.weightKg),
        bodyFat: number(values.fatPercentage),
        BMI: number(values.bmi),
        BoneMass: number(values.boneKg),
        MuscleMass: number(values.skeletalMuscleKg),
        VisceralFat: number(values.visceralFat),
        Water: number(values.waterPercentage),
        BMR: number(values.bmr),
    }, { Authorization: `Basic ${btoa(`API_KEY:${apiKey}`)}` });
}

// login: {email, password, accessToken, tokenSecret, clientId, mfaCode}. Returns {status, data}.
export async function uploadToGarmin(url, values, login) {
    const response = await sendJson(url, 'POST', { ...garminValues(values), ...login });
    return { status: response.status, data: parse(await response.text()) };
}

export async function createFitFile(url, values) {
    const response = await sendJson(url, 'POST', { ...garminValues(values), createOnlyFile: true });
    return new File([await response.blob()], `garmin_weight_${localDay()}.fit`, { type: 'application/octet-stream' });
}
