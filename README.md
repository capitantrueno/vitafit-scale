# vitafit-scale

Web app that reads weight and body composition from a **Vitafit VT7018 scale** ("Vitafit Body Fat") over Web Bluetooth, without the official app, and sends them to **Garmin Connect**, **Intervals.icu** and **Apple Health**.

Unofficial project, not affiliated with, endorsed by or sponsored by Vitafit, Garmin, Intervals.icu or Apple. Product names and trademarks belong to their respective owners. Use it at your own risk.

| Weighing | Sync | History | Dark mode |
|---|---|---|---|
| ![Profile form and the body composition of a weighing](docs/screenshots/weighing.png) | ![A weighing sent to Intervals.icu and Garmin Connect](docs/screenshots/sync.png) | ![Charts of weight, BMI, body fat and other metrics over time](docs/screenshots/history.png) | ![The weighing screen in dark mode](docs/screenshots/dark.png) |

## How it works

1. Enter your height, age, sex and athlete mode, the same values as in your Vitafit app profile.
2. Step on the scale barefoot, tap **Connect to scale** and pick "Vitafit Body Fat". On later weighings, if the browser remembers the scale, the app reconnects without the device list.
3. The app computes the body composition with regression formulas equivalent to those of the Vitafit app, validated against real measurements.
4. Review the values, choose where to send them and tap **Sync**. If one service fails, tapping **Sync** again sends only what is still pending.
5. **History** charts every metric over time. The weighings are stored only in this browser (`localStorage`), as measured: other devices do not see them and clearing the browser data deletes them.

The Vitafit app must not have Bluetooth access while you use this one: the scale accepts a single connection.

### Browsers

Web Bluetooth needs HTTPS (or `localhost`) and a compatible browser:

- **iPhone / iPad:** [Bluefy](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055). Safari and Chrome for iOS do not support Web Bluetooth.
- **Android, desktop:** Chrome or Edge.

### Metrics

| Metric | Garmin Connect | Intervals.icu | Apple Health |
|---|---|---|---|
| Weight (kg) | `weight` | `weight` | Weight |
| BMI | `bodyMassIndex` | `BMI` (custom) | Body Mass Index |
| Body fat (%) | `percentFat` | `bodyFat` | Body Fat Percentage |
| Lean body mass (kg) | — | — | Lean Body Mass |
| Skeletal muscle mass (kg) | `muscleMass` | `MuscleMass` (custom) | — |
| Body water (%) | `percentHydration` | `Water` (custom) | — |
| Bone mass (kg) | `boneMass` | `BoneMass` (custom) | — |
| Visceral fat | `visceralFatRating` | `VisceralFat` (custom) | — |
| Metabolic age | `metabolicAge` | — | — |
| Basal metabolic rate (kcal) | — | `BMR` (custom) | — |

The app also shows muscle (% and kg) and protein (%), which are not uploaded. Intervals.icu has a built-in `protein` field, but it is the protein eaten that day (nutrition, in grams), not body protein.

## Services

### Garmin Connect

Garmin has no public API for body composition, so the app sends the values and your Garmin login to a proxy that you host: [YAGCC](https://github.com/capitantrueno/yet-another-garmin-connect-client). The app never saves the password. With "Remember me" it keeps the session tokens in the browser. Accounts with two-step verification are asked for the code.

**Create .fit file** builds the file without your login, to import it at [Garmin Connect](https://connect.garmin.com/modern/import-data).

### Intervals.icu

The app writes a wellness entry for the current day with your Intervals.icu API key (Settings → Developer Settings). `weight` and `bodyFat` are standard Intervals.icu fields. The other six values go to **custom wellness fields that you have to create once**. If a field does not exist, Intervals.icu ignores that value without any error.

#### Creating the custom wellness fields

| Name (free text) | Code (exact, case-sensitive) | Input type | Unit / meaning |
|---|---|---|---|
| BMI | `BMI` | Numeric | kg/m² |
| Muscle Mass | `MuscleMass` | Numeric | kg (skeletal muscle mass) |
| Water | `Water` | Numeric | % of body weight |
| Bone Mass | `BoneMass` | Numeric | kg |
| Visceral Fat | `VisceralFat` | Numeric | rating (1-60) |
| BMR | `BMR` | Numeric | kcal/day (basal metabolic rate) |

For each field:

1. In Intervals.icu, open the wellness dialog: on the calendar, click a day (or **+**) and choose **Wellness**.
2. In the wellness dialog, click **Fields**. This lists the standard wellness options and your custom fields.
3. Click the **+** (plus) icon to create a new field.
4. Fill in the form:
   - **Name:** anything you like (it is only a label).
   - **Code:** exactly as in the table above. The code is what the app sends through the API: a different spelling or case (`Bmi`, `muscleMass`, `Muscle_Mass`) is a different field and the value is lost. Codes must be CamelCase and cannot start with a digit; codes starting with a lowercase letter are reserved for built-in fields.
   - **Input type:** Numeric.
   - **Description** (optional): the unit, for example "kg, skeletal muscle".
   - Leave it private unless you want to share it with other users.
5. Save the field, make sure it is ticked in the **Fields** list and confirm the dialogs with **OK**. A ticked field appears in the wellness dialog.
6. Optional: to see the values on the calendar, use **Options → Wellness** on the calendar page and select the fields. Custom wellness fields can also be plotted on the Fitness and Compare pages.

If someone has already shared a field with the same code (the search button in **Fields** finds shared fields), you can add that one instead: two fields with the same code are the same field. Do not change a code once the field has data.

To check that everything works, submit a weighing from this app and open that day's wellness dialog in Intervals.icu: the six values should appear next to the weight and body fat.

> These steps follow the Intervals.icu forum announcement of custom wellness fields (November 2022). The interface may have changed since; the important part is the **code**.

If Intervals.icu also imports weight and body fat from Garmin Connect, both sources write the same fields for the same day.

### Apple Health

A web app cannot write to Apple Health, so the app hands the values to an iOS Shortcut named **Vitafit to Health**, which logs them. Apple Health has fields for weight, BMI, body fat percentage and lean body mass (weight × (1 − body fat %)); it has none for the other metrics.

When **Apple Health** is checked, the app first uploads to the other selected services and then opens:

```
shortcuts://run-shortcut?name=Vitafit%20to%20Health&input=text&text={"weight":68.95,"bmi":22.26,"bodyFat":12.54,"leanBodyMass":60.3}
```

(with the JSON URL-encoded). The JSON also carries the metrics that Apple Health does not have: see [Logging every metric to a spreadsheet](#logging-every-metric-to-a-spreadsheet).

Create the shortcut once on the iPhone:

1. Open **Shortcuts**, tap **+** and name the shortcut exactly `Vitafit to Health`.
2. Add **Get Dictionary from Input** and set its input to **Shortcut Input**.
3. Add **Get Dictionary Value**: Get *Value* for key `weight` in *Dictionary*.
4. Add **Log Health Sample**: type **Weight**, value *Dictionary Value*, unit **kg**.
5. Repeat steps 3 and 4 for:
   - key `bmi` → type **Body Mass Index**;
   - key `bodyFat` → type **Body Fat Percentage** (the value is a percentage, e.g. 12.54);
   - key `leanBodyMass` → type **Lean Body Mass**, unit **kg**.
   In each step pick the *Dictionary* returned by step 2 and the *Dictionary Value* of the step just above.
6. Run the sync once and allow the shortcut to write to Health when iOS asks.

If Garmin Connect is also connected to Apple Health, weight and body fat may be logged twice for the same weighing: uncheck one of the two.

#### Logging every metric to a spreadsheet

Optional. The same shortcut can also add each weighing as a row of a Numbers spreadsheet in iCloud Drive. These are all the keys it receives; a value that was not measured is left out.

| Key | Metric | Unit |
|---|---|---|
| `weight` | Weight | kg |
| `bmi` | BMI | |
| `bodyFat` | Body fat | % |
| `leanBodyMass` | Lean body mass | kg |
| `skeletalMuscle` | Skeletal muscle | kg |
| `water` | Body water | % |
| `bone` | Bone mass | kg |
| `visceralFat` | Visceral fat | |
| `metabolicAge` | Metabolic age | years |
| `bmr` | Basal metabolism | kcal |
| `musclePercentage` | Muscle | % |
| `muscle` | Muscle mass | kg |
| `protein` | Protein | % |

1. In **Numbers**, create a spreadsheet in iCloud Drive with a single table: a header row with **Date** in the first column and then one column per metric, in the order of the table above.
2. In **Shortcuts**, edit `Vitafit to Health` and add **Add Row to Top or Bottom of Table** (a Numbers action) after the last **Log Health Sample**. It goes last because it may open Numbers.
3. Choose the spreadsheet, the sheet and the table, and **Bottom**.
4. Add one value per column, in the same order as the columns:
   - first value: the **Current Date** variable (the JSON has no date);
   - each of the others: insert the *Dictionary* returned by **Get Dictionary from Input**, tap it and type the key in **Get Value for Key**, for example `skeletalMuscle`. Keys are case-sensitive.
5. Run the sync once with **Apple Health** checked, allow access to the spreadsheet if iOS asks, and check that every value is in its column.

If your iOS version does not offer **Get Value for Key**, add one **Get Dictionary Value** per key before the Numbers action, as in step 3 of the previous list, and use its *Dictionary Value*.

## Deployment

On Render, everything fits in one account:

1. **Garmin proxy:** new *Web Service* from the YAGCC repository, runtime *Docker*. Note its URL.
2. **Web app:** new *Static Site* from this repository, build command `npm ci && npm run build`, publish directory `dist`, environment variable `VITE_YAGCC_URL` with the URL from step 1 (without `/upload`).

`VITE_YAGCC_URL` is embedded at build time: rebuild after changing it. Any other static host works the same way.

## Development

```
npm ci
cp .env.example .env.local   # then edit the proxy URL
npm run dev
npm test
```

## Credits and license

Garmin uploads use [YAGCC](https://github.com/lswiderski/yet-another-garmin-connect-client) by Łukasz Świderski (MIT), whose WebBodyComposition led to this project.

[MIT](LICENSE) © 2026 Mario Rodrigo
