// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appleHealthShortcutUrl } from './appleHealth.js';

test('shortcut URL carries weight, BMI, body fat and lean body mass', () => {
    const url = new URL(appleHealthShortcutUrl({ weightKg: 68.95, bmi: 22.2591, fatPercentage: 12.5432 }));
    assert.equal(url.protocol, 'shortcuts:');
    assert.equal(url.searchParams.get('name'), 'Vitafit to Health');
    assert.equal(url.searchParams.get('input'), 'text');
    assert.deepEqual(JSON.parse(url.searchParams.get('text')),
        { weight: 68.95, bmi: 22.26, bodyFat: 12.54, leanBodyMass: 60.3 });
});

test('shortcut URL carries the other metrics, without the ones left empty', () => {
    const url = new URL(appleHealthShortcutUrl({
        weightKg: '68.95', bmi: '22.3', fatPercentage: '12.5', skeletalMuscleKg: '34.0', waterPercentage: '54.6', boneKg: '',
        visceralFat: '7', metabolicAge: '37', bmr: '1724', musclePercentage: '82.9', muscleKg: '57.2', proteinPercentage: '28.3',
    }));
    assert.deepEqual(JSON.parse(url.searchParams.get('text')), {
        weight: 68.95, bmi: 22.3, bodyFat: 12.5, leanBodyMass: 60.33, skeletalMuscle: 34, water: 54.6,
        visceralFat: 7, metabolicAge: 37, bmr: 1724, musclePercentage: 82.9, muscle: 57.2, protein: 28.3,
    });
});
