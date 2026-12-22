// A web page cannot write to Apple Health, so the values are handed to an iOS Shortcut that logs
// them with "Log Health Sample" (see README). The shortcut receives this JSON as text input. Apple Health has
// no type for the values after leanBodyMass: they are there for shortcuts that also log them elsewhere.
export const APPLE_HEALTH_SHORTCUT = 'Vitafit to Health';

// Form values are text; an empty one means "not measured" and is left out of the JSON.
const round2 = (x) => (x === '' || x == null ? undefined : Math.round(x * 100) / 100);

export function appleHealthShortcutUrl(v) {
    const data = {
        weight: round2(v.weightKg),
        bmi: round2(v.bmi),
        bodyFat: round2(v.fatPercentage),
        leanBodyMass: round2(v.weightKg * (1 - v.fatPercentage / 100)),
        skeletalMuscle: round2(v.skeletalMuscleKg),
        water: round2(v.waterPercentage),
        bone: round2(v.boneKg),
        visceralFat: round2(v.visceralFat),
        metabolicAge: round2(v.metabolicAge),
        bmr: round2(v.bmr),
        musclePercentage: round2(v.musclePercentage),
        muscle: round2(v.muscleKg),
        protein: round2(v.proteinPercentage),
    };
    return `shortcuts://run-shortcut?name=${encodeURIComponent(APPLE_HEALTH_SHORTCUT)}`
        + `&input=text&text=${encodeURIComponent(JSON.stringify(data))}`;
}
