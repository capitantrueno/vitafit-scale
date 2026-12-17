import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uploadToIntervals, uploadToGarmin, createFitFile, localDay } from './sync.js';

const VALUES = {
    weightKg: '68.7', bmi: '22.2', fatPercentage: '12.5', skeletalMuscleKg: '33.9', waterPercentage: '54.6',
    boneKg: '3.17', visceralFat: '7', metabolicAge: '37', bmr: '1724',
};

function fakeFetch(status, body) {
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url, ...options, body: JSON.parse(options.body) });
        return new Response(body, { status });
    };
    return calls;
}

test('Intervals receives the values with the codes of the custom fields', async () => {
    const calls = fakeFetch(200, '{}');
    await uploadToIntervals(VALUES, 'secret');
    assert.equal(calls[0].method, 'PUT');
    assert.equal(calls[0].headers.Authorization, `Basic ${btoa('API_KEY:secret')}`);
    assert.deepEqual(calls[0].body, {
        id: localDay(), weight: 68.7, bodyFat: 12.5, BMI: 22.2, BoneMass: 3.17, MuscleMass: 33.9, VisceralFat: 7, Water: 54.6, BMR: 1724,
    });
});

test('values that were not measured are left out instead of sent as 0', async () => {
    const calls = fakeFetch(200, '{}');
    await uploadToIntervals({ weightKg: '68.7', bmi: '' }, 'secret');
    assert.deepEqual(calls[0].body, { id: localDay(), weight: 68.7 });
});

test('Garmin receives the values and the login, and the tokens come back', async () => {
    const calls = fakeFetch(201, '{"uploadResult":{"accessToken":"a","tokenSecret":"b"}}');
    const answer = await uploadToGarmin('https://proxy.test/upload', VALUES, { email: 'me@example.com', password: 'p' });
    assert.deepEqual(answer, { status: 201, data: { uploadResult: { accessToken: 'a', tokenSecret: 'b' } } });
    assert.deepEqual(calls[0].body, {
        timeStamp: -1, weight: 68.7, percentFat: 12.5, percentHydration: 54.6, boneMass: 3.17, muscleMass: 33.9,
        visceralFatRating: 7, metabolicAge: 37, bodyMassIndex: 22.2, email: 'me@example.com', password: 'p',
    });
});

test('HTTP errors keep the status and the answer', async () => {
    fakeFetch(400, 'AuthStatus: InvalidMFACode');
    await assert.rejects(uploadToGarmin('https://proxy.test/upload', VALUES, {}),
        (e) => e.response.status === 400 && e.response.data === 'AuthStatus: InvalidMFACode');
});

test('the .fit file is requested without credentials', async () => {
    const calls = fakeFetch(200, 'FIT');
    const file = await createFitFile('https://proxy.test/upload', VALUES);
    assert.equal(file.name, `garmin_weight_${localDay()}.fit`);
    assert.equal(await file.text(), 'FIT');
    assert.equal(calls[0].body.createOnlyFile, true);
    assert.ok(!('email' in calls[0].body));
});

test('localDay uses the local calendar, not UTC', () => {
    assert.equal(localDay(new Date(2026, 0, 5, 0, 30)), '2026-01-05');
});
