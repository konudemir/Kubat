/**
 * User-facing release notes, keyed by BUILD_LABEL (src/lib/version.ts).
 * EVERY change that bumps the build label adds an entry at the TOP:
 * 3–6 short, plain-language bullets written for the user, not technical.
 * Shown once in the "What's new in Kubat" sheet after the update arrives
 * (all entries since the last version the user saw), and in Profile → About.
 */
export type ReleaseNote = { label: string; title: string; notes: string[] };

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    label: '2026-12-30.5',
    title: "Correct today's steps",
    notes: [
      'Health Connect only counts from the moment you connect it, so the first day can be too low',
      "Tap the steps button on the calorie card, type the number from your health app and tap Correct today's steps",
      'Steps you take after that are added on top, and the next day starts from zero again',
    ],
  },
  {
    label: '2026-12-30.4',
    title: 'Steps stuck at 0',
    notes: [
      'Kubat now also finds steps that Health Connect leaves out of its own total',
      'If no app has shared steps, the card uses your usual number instead of 0',
      'Tap the steps button on the calorie card to see what is missing and how to fix it',
    ],
  },
  {
    label: '2026-12-30.3',
    title: 'Your real steps',
    notes: [
      'The calorie card can use your real steps instead of a guess. Tap the steps button on the card, then Use my real steps',
      'Steps come from Health Connect. In Samsung Health or Google Fit, turn on sharing steps with Health Connect',
      'Today counts the steps you have taken so far, so your burn grows as you walk',
      'Past days use the steps of that day; days without step data keep your usual number',
      'Only the step count is read, and it stays on your phone',
    ],
  },
  {
    label: '2026-12-30.2',
    title: 'Lock your macros',
    notes: [
      'Goals: lock protein, carbs or fat. When you change your calories, Adjust macros only moves the unlocked ones',
      'New Split by percent: for example 140 g protein locked and the rest 60% carbs, 40% fat. Grams follow when you change your calories',
      'Your goals no longer change on their own: automatic adjustment is now off for everyone',
      'Want it back? Turn on Adjust calories automatically in Goals; it keeps your locked macros',
    ],
  },
  {
    label: '2026-12-30.1',
    title: 'Core workouts count as core',
    notes: [
      'A workout is now core when more than half of its sets train the core; cardio sets are left out',
      'Core exercises you imported or added yourself are recognized by name, like Decline Crunch or Knee Raise',
      'A workout named Core or Abs always counts as core',
      'Wrong guess? Open the workout and switch Core workout on or off (when you track core separately)',
    ],
  },
  {
    label: '2026-12-28.2',
    title: 'Import cleanup',
    notes: [
      'The wrong Strong import from this evening is removed, with its exercises and sets',
      'Workouts you logged in Kubat stay as they were',
      'You can import your Strong file again with the right unit',
    ],
  },
  {
    label: '2026-12-28.1',
    title: 'Your deficit for the day',
    notes: [
      'The big number on Diet and Today is now your calorie deficit for the whole day if you eat nothing else',
      'Right below it: what you burn in the whole day and what you have eaten',
      'If you eat more than you burn, it shows your surplus instead',
    ],
  },
  {
    label: '2026-12-27.2',
    title: 'Burned and eaten come first',
    notes: [
      'The Diet page now leads with the calories you have burned so far that day, then what you have eaten',
      'Below that, in small text: what you will have burned by the end of the day and your deficit or surplus',
      'Calories left moved to one small line; the button on top still brings the old card back',
      'Today and the day page in the calendar show the same card',
    ],
  },
  {
    label: '2026-12-27.1',
    title: 'Your burn for the day',
    notes: [
      'Today now shows about how many calories you will burn by the end of the day',
      'It counts your resting burn, your usual steps and the workouts you finished that day',
      'Right below it you see your calorie deficit or surplus against what you have eaten',
      'Tap the steps button above the card to set how much you usually walk',
      'Prefer the old card? The small button on the top right switches to calories left and back',
    ],
  },
  {
    label: '2026-12-25.2',
    title: 'Share a whole workout',
    notes: [
      'Open one of your workouts and tap the new share button at the top, next to edit',
      'Your friend sees every exercise with its sets, reps, rest and supersets, no account needed',
      'With a Kubat account they add it to their own workouts with one tap, your own exercises included',
      'Your weights and notes are never part of the link',
    ],
  },
  {
    label: '2026-12-25.1',
    title: 'Pounds and kilos, per exercise',
    notes: [
      'Each exercise now has its own weight unit: machines and cables start in pounds, dumbbells in kilos',
      'Switch it by tapping the kg or lb title above the weights in a workout, in the template editor or on the exercise page',
      'History, records, the plate calculator and warm-up sets follow the exercise\'s unit; totals stay in your app unit',
      'Importing from Strong reads its newer files too, skips rest timers and recognizes more exercises by name',
      'If you typed machine pounds into Strong as kilos, pick "Always pounds" while importing',
    ],
  },
  {
    label: '2026-12-24.2',
    title: 'Share an exercise',
    notes: [
      'Open any exercise and tap the share button at the top to send it to a friend, your own exercises included',
      'The link opens in any browser, no account needed to look at it',
      'With a Kubat account, a shared exercise can be added to your own list with one tap',
      'Only the exercise is shared, never your workouts, weights or name',
    ],
  },
  {
    label: '2026-12-24.1',
    title: 'A smoother, faster Kubat',
    notes: [
      'The exercise list, exercise pages and exercise pictures open faster and scroll smoothly',
      'Tapping twice while something loads no longer opens it twice, goes back twice or saves it twice',
      'Typing weights and ticking sets in a workout with many exercises is quicker',
      'Saving and syncing in the background no longer makes the app stutter',
      'The refresh spinner only shows when you pull down yourself',
    ],
  },
  {
    label: '2026-12-13.2',
    title: 'Drinks, alternatives, streaks, sharing and a widget',
    notes: [
      'Log coffee, tea, energy drinks and alcohol on Diet; the Drinks page shows today\'s caffeine and alcohol',
      'New blood alcohol page: see your estimated level from logged drinks and try adding or removing drinks without saving',
      'Give an exercise alternatives (in a template or on the exercise page) and swipe its card sideways in a workout to switch',
      'Streaks on Today: food logged, protein, water, workouts, creatine and alcohol-free days, with your best run',
      'Share a progress card: pick day, week, month or year and the stats you want on it',
      'Home-screen widget with today\'s calories, protein and water (needs the new app install)',
    ],
  },
  {
    label: '2026-12-13.1',
    title: 'Creatine in your meals',
    notes: [
      'Add creatine to any meal with the new "Add creatine" button when you log or edit it',
      'A meal or saved meal with creatine in it marks creatine as taken for that day, no extra tap needed',
      'Mention creatine to the AI chat and it adds it to the meal; it never asks about it otherwise',
      'The AI chat now shows each meal\'s protein, carbs and fat next to its calories before you save',
    ],
  },
  {
    label: '2026-12-06.2',
    title: 'Ask AI: choose exactly what to send',
    notes: [
      'Ask AI now has a tile for each kind of data: Gym, Food, Water, Weight, Measurements, Creatine, Fasting and About me',
      'Everything Kubat tracks can go along: creatine days and dose, fasts, and your maintenance calorie estimate',
      'Tap a tile to switch it on or off — send only water, or gym and weight, any mix you like',
      'Select all / Clear at the top switches everything at once',
    ],
  },
  {
    label: '2026-12-06.1',
    title: 'Ask AI about your progress',
    notes: [
      'New on Today, under Calories burned: "Ask AI about your progress"',
      'Pick a period (a day, a week, a month or any dates) and what to send: Gym, Diet, Both or All',
      'Kubat writes your workouts, food, water and weight into one text and opens ChatGPT, Claude or Gemini with it',
      'The AI reads it and asks what you want to know, so you can ask anything about your progress',
      'You can read the exact text before sending; Kubat itself sends nothing',
    ],
  },
  {
    label: '2026-12-05.3',
    title: 'Muscle map: see what you missed',
    notes: [
      'Turning the 3D body now follows your finger: drag right and it turns right',
      'Muscles with no sets are red and barely trained ones are amber, so gaps stand out next to the trained ones',
      'Key muscles (chest, back, legs, glutes, side shoulders) show their gaps strongest; small ones only faintly',
      'New Balance score and a list of missed muscles, most important first — tap one to see it on the body',
      'The Progress card names the main muscles you missed in that range',
    ],
  },
  {
    label: '2026-12-05.2',
    title: 'Core workouts on their own — if you want',
    notes: [
      'New switch in Goals → Workouts: "Track core workouts separately". It is off by default',
      'Off: the calendar ring shows any workout in its whole top third, and you have one weekly workout goal',
      'On: the top third splits into a normal workout piece and a core workout piece',
      'On: your weekly goal becomes two goals, gym workouts and core workouts, each with its own bar on the Workouts tab',
    ],
  },
  {
    label: '2026-12-05.1',
    title: '3D muscle map',
    notes: [
      'New 3D muscle map (Progress → Strength): drag to turn the body, tap a muscle to see how much you trained it',
      'Muscles light up by weekly sets: some work, maintaining, the 10–20 set growth zone, or very high',
      'Pick the last week, month, year or any number of days',
      'Every exercise now says how much one set works each muscle (e.g. bench press: chest a full set, triceps half), based on muscle studies',
      'Muscle lists of many exercises were corrected: squats no longer count for hamstrings, deadlifts and hip thrusts count properly for glutes',
    ],
  },
  {
    label: '2026-12-04.1',
    title: 'Smarter workout calories and core days',
    notes: [
      'Calories burned now counts your logged workouts set by set: which muscles each exercise uses, your reps or time, and the rest between sets',
      'Leg and back days count more than arm or ab days, and a busy 45 minutes counts more than a slow 90',
      'Treadmill, bike and rowing sets use your speed when you logged a distance',
      'On every calendar, the workout part of the day ring is now split: a normal workout lights the bigger left piece, a core workout the smaller right piece',
      'A workout counts as a core workout when more than 80 % of its sets train your abs',
    ],
  },
  {
    label: '2026-12-02.1',
    title: 'Your protein range',
    notes: [
      'Protein now has its own bar on Today and Diet, above carbs and fat',
      'A shaded band shows your personal range (1.6–2.2 g per kg of body weight, a bit higher while losing weight)',
      'A small mark shows your daily protein goal, which stays the same',
      'A line under the bar tells you how much is left to reach the range and how much more is still useful',
    ],
  },
  {
    label: '2026-12-01.1',
    title: 'Meals made of ingredients',
    notes: [
      'Every food in a meal is now an ingredient with an amount: tap + or − (or type a number) and the calories and macros follow',
      'Switch units on the spot: slices to grams, tablespoons to ml',
      'My ingredients: save brand products like your cheese slices, then add them to any meal in one tap',
      'Your saved ingredients go into the AI prompt, and the AI uses their exact values when you mention them',
      'Log a past meal again with changes: from Recent (pencil) or by long-pressing a logged meal',
      'The AI now splits meals into ingredients and can suggest which products to save',
    ],
  },
  {
    label: '2026-11-29.3',
    title: 'Pace and watch calories',
    notes: [
      'Calories burned: for walking, running and hiking you can type your pace (min:sec per km or mile) instead of the distance',
      'For cycling, type your average speed',
      'Got a number from your watch or the machine? Add it as active or total calories and Kubat uses it as is',
      'Kubat still shows its own guess next to your number so you can compare',
    ],
  },
  {
    label: '2026-11-29.2',
    title: 'Calories burned calculator',
    notes: [
      'New Calories burned page: open it from Today or the + button',
      'Type your steps and add activities from a catalog of almost 50, from running and tennis to gardening, or add anything else',
      'Workouts you logged that day show up on their own with an estimate',
      'Uses your age, sex, height and weight; change them just for this estimate without touching your profile',
      'Add a distance or your average heart rate for a sharper guess',
      'It is only a helper: nothing is saved and your goals stay the same',
    ],
  },
  {
    label: '2026-11-29.1',
    title: 'AI remembers your usual foods',
    notes: [
      'The AI meal prompt now asks the chat to look up foods you mention from before, like "my usual omelette"',
      'It reuses the brand, amount and values it finds instead of asking you again',
      'Works in English and Turkish',
    ],
  },
  {
    label: '2026-11-28.1',
    title: 'Change your password',
    notes: [
      'Profile → Account → Change password lets you set a new password while signed in',
      'The new password follows the same rules as sign-up, and you type it twice to be sure',
      'You stay signed in after changing it, on the phone and on the web',
    ],
  },
  {
    label: '2026-11-27.2',
    title: 'Fair rings on every calendar',
    notes: [
      'The day ring is now three equal parts: workout, calories and protein each get a third',
      'Every date picker in the app shows the rings, so you see how each day went while picking it',
      'The workout calendar uses the same rings instead of plain dots',
    ],
  },
  {
    label: '2026-11-27.1',
    title: 'Kubat in your browser',
    notes: [
      'Kubat now also runs as a web app: sign in with the same account and everything is there',
      'On a laptop or desktop, a sidebar replaces the bottom bar and pages sit in a centered column',
      'Reminders, the barcode camera and reading the clipboard stay in the phone app; on the web you type the barcode number and paste the AI answer',
      'Open web tabs tell you when a new version is ready: click to reload',
    ],
  },
  {
    label: '2026-11-26.1',
    title: 'A calendar you can read at a glance',
    notes: [
      'Every day since you joined now has a ring in the calendar',
      'Top half fills when you worked out, bottom left when calories stayed under your goal, bottom right when protein reached 80 % of your goal',
      'A solid, thick arc means the goal was hit; a thin, faded arc means you were close',
      'The month summary now shows days where you hit both calories and protein',
      'The date picker on Diet and Workout history uses the same rings',
    ],
  },
  {
    label: '2026-11-25.5',
    title: 'Shorter, calmer AI chats',
    notes: [
      'The AI prompt asks for very short replies: one line per meal with its calories, then one question',
      'No more "Your turn" at the end of every message',
      'Only the final answer ends with "Done": copy the code and paste it in Kubat',
      'The AI only asks a question when it really changes the numbers; otherwise it assumes a normal portion',
    ],
  },
  {
    label: '2026-11-25.4',
    title: 'Barcode scanner and a safer login (new APK)',
    notes: [
      'Scan a barcode: Diet → Log meal → Scan a barcode reads packaged food from Open Food Facts; pick the amount and add it to your meal',
      'Your login is now kept in the phone’s secure storage instead of normal app storage; you stay signed in',
      'Kubat’s data is no longer copied into Google’s phone backups',
      'Export my data → Share now sends a real .json file, whatever its size',
      'This update needs the new APK: install it once, then updates arrive as usual',
    ],
  },
  {
    label: '2026-11-25.3',
    title: 'Gym tools, fasting timer, recaps and import',
    notes: [
      'Workouts: a plate calculator in each exercise menu, a % of 1RM and rep-max table on the exercise page, and weekly sets per muscle on Progress → Strength',
      'Diet: an optional fasting timer (turn it on in Profile → Preferences), goals-hit dots in the weekly summary, and when you change a food’s amount (150 g → 200 g) its calories and macros follow',
      'Weight: a trend weight next to every weigh-in, and Progress → Body shows when you reach your goal weight at your current pace',
      'New month and year recap (Progress → Month & year recap)',
      'Import: restore a Kubat backup or bring your workouts from Strong or Hevy (Profile → Your data → Import data)',
    ],
  },
  {
    label: '2026-11-25.2',
    title: 'Easier to copy the AI answer',
    notes: [
      'The AI now puts its final answer in a code box, so you can tap its Copy button instead of selecting text',
      'Every AI message ends with a clear line telling you what to do next',
      'When the answer is ready, the AI says DONE: copy it and paste it in Kubat',
    ],
  },
  {
    label: '2026-11-25.1',
    title: 'Templates follow your workouts',
    notes: [
      'When you finish a workout that differs from its template, Kubat asks what to do: update only the weights and reps, replace the template with this workout, or keep it as it is',
      'Your Push template now matches the Push workout you just did (one-time update)',
      'Kubat only asks when something actually changed, and closing the question keeps the template as it is',
    ],
  },
  {
    label: '2026-11-24.6',
    title: '21 more gym exercises',
    notes: [
      'New machines: triceps extension, iso-lateral row, reverse fly, seated leg press, incline chest press, lateral raise, bicep curl, ab crunch, hip abduction and adduction, assisted pull-up',
      'Also new: decline bench, Smith machine bench and squat, dumbbell pullover, upright row, shrugs, EZ bar curl, concentration curl, calf press, cable glute kickback, trap bar deadlift',
      'Dumbbell Curl is now called Bicep Curl (Dumbbell)',
      'Your Push, Pull and Legs workouts now use these exact machines',
    ],
  },
  {
    label: '2026-11-24.5',
    title: 'Your own Push, Pull and Legs',
    notes: [
      'The Push, Pull and Legs workouts now hold your own machine routine, with your weights and reps filled in',
      'Push: chest press, pec deck, shoulder press, lateral raise, triceps pushdown',
      'Pull: lat pulldown, seated row, rear delt fly, dumbbell curl, hammer curl. Legs: leg extension, leg press',
      'Your existing Push, Pull and Legs workouts were updated once; their names stay the same',
    ],
  },
  {
    label: '2026-11-24.4',
    title: 'Scrolling and tapping work again',
    notes: [
      'Fixed: scrolling or touching a tab screen could close Kubat or stop responding',
      'Swiping left and right between tabs is turned off for now. Use the tab bar at the bottom',
      'Tabs fade in again instead of sliding',
    ],
  },
  {
    label: '2026-11-24.2',
    title: 'Meet Kubat the Bull, and swiping is fixed',
    notes: [
      'Fixed: swiping left or right to change tabs closed the app. It now moves between tabs as it should',
      'Swipes that start right at the screen edge are left to Android, so the back gesture keeps working',
      'Back now goes to Today from the other tabs; on Today, press back twice to leave Kubat',
      'New Crash log in Profile → App: if something goes wrong, the details are saved on your phone so you can copy them for a fix',
      'New logo: Kubat the Bull, on the app icon, the opening screen and the sign-in screen',
    ],
  },
  {
    label: '2026-11-24.1',
    title: 'Cleaner Today, swipe to delete, new opening screen',
    notes: [
      'The calories card on Today has a thin outline so it stands out from the background',
      'Swipe a meal to the left on Today to delete it, just like on Diet (with Undo)',
      'Swiping left or right moves between Today, Workouts, Diet and Progress more reliably, and scrolling up or down never changes the tab',
      'Vitamins and minerals were removed, and the AI prompt no longer asks for them',
      'Runs and GPS were removed: Kubat no longer asks for your location',
      'The opening screen now uses the light clay colors of the app',
    ],
  },
  {
    label: '2026-11-23.4',
    title: 'Setup stays finished',
    notes: [
      'Fixed: after finishing setup, Kubat could ask all the setup questions again (for example when you came back from the AI app). Your answers are now saved to your account right away',
      'Your name is suggested from the last part of your e-mail, so it is your name and not your surname',
      'If setup comes up one more time after this update, finish it once more and it will stay done',
    ],
  },
  {
    label: '2026-11-23.3',
    title: 'Simpler meal logging, livelier exercise pictures',
    notes: [
      'Diet is one list of meals now: no more breakfast, lunch, dinner and snacks. One big Log meal button',
      'Logging a meal starts with a clear choice: an AI chat, your foods, just calories, or entering it yourself',
      'The AI way has numbered steps: copy the prompt, paste it in the AI app and describe your meal, copy its answer, paste it here',
      'Exercise pictures are bigger, look like a real body and move smoothly through the whole rep',
      'A workout left open for more than 6 hours is cleaned up when you open Kubat: empty ones are removed, otherwise Kubat asks to save or discard it',
    ],
  },
  {
    label: '2026-11-23.2',
    title: 'Kubat in Turkish, and swipe between tabs',
    notes: [
      'The whole app now speaks Turkish or English: every screen, message, notification and the AI prompt',
      'Choose the language in Profile → Preferences → Language (Phone, English or Türkçe)',
      'All 92 exercises have Turkish names, steps, form cues and common mistakes',
      'Numbers and dates follow the language (82,5 kg and 23 Kasım in Turkish)',
      'Swipe left or right anywhere on Today, Workouts, Diet and Progress to move between them. On Diet, swipe the date to change the day',
    ],
  },
  {
    label: '2026-11-23.1',
    title: 'Cleaner English and Turkish texts',
    notes: [
      'Legal screens and documents are now fully in one language: no Turkish words in English and no English in Turkish',
      'On a Turkish phone, deleting your account asks you to type SİL instead of DELETE',
      'Deleting all your data now asks and confirms in your phone’s language',
      'Document versions read “draft” in English and “taslak” in Turkish',
      'The account deletion web page shows one language at a time, with a switch',
    ],
  },
  {
    label: '2026-11-22.6',
    title: 'Smarter workouts, vitamins, reminders and a weekly check-in',
    notes: [
      'Finished workouts can be edited: open one from History and tap Edit to change sets, exercises, date or duration',
      'Timed and cardio sets (plank, rowing, running…), warm-up, drop and failure sets, and supersets: link an exercise with the next from its menu',
      'The exercise library grew to 92 exercises, each with steps, form cues and common mistakes',
      'Log with AI now also estimates vitamins and minerals, shown in a new card on Diet',
      'Optional reminders: weigh-in (Kubat asks once), creatine and water in Preferences. Plus a Weekly check-in on Today',
      'If a save is rejected you now see a warning with Retry, and Kubat starts faster with a smaller offline cache',
    ],
  },
  {
    label: '2026-11-22.5',
    title: 'New colors: Desert Clay and Ember Night',
    notes: [
      'Light mode is now Desert Clay: warm clay tones with a terracotta accent',
      'Dark mode is now Ember Night: warm charcoal with a glowing amber accent',
      'Theme is now just Light or Dark (Light by default). If you used System, you are now on Light',
      'The palette preview is gone from Preferences',
    ],
  },
  {
    label: '2026-11-22.4',
    title: 'Your profile everywhere, honest streaks',
    notes: [
      'Your profile picture is now in the top right of Today, Workouts, Diet and Progress. Tap it to open your profile',
      'Streaks and logged days only count days where you logged food. Water, a weigh-in or a workout alone no longer count',
      'The dots in the week strip on Today follow the same rule',
      'Profile → Days logged and Day streak use it too',
    ],
  },
  {
    label: '2026-11-22.3',
    title: 'AI first, creatine in quick add, Kubat-style confirmations',
    notes: [
      'Logging a meal now opens on Describe with AI, also from the + button. Search food is one tap away',
      'Quick add (+) has a Creatine tile above water: tap when you take it, tap again to undo',
      'In Diet, the Creatine card now sits above water',
      'Questions like "Discard workout?" now appear as Kubat sheets instead of plain phone pop-ups',
    ],
  },
  {
    label: '2026-11-22.2',
    title: 'Tidier AI logging buttons',
    notes: [
      'Copy AI prompt now sits on top with Open in AI right below it, each across the full width',
      'Open in AI lists ChatGPT, Claude and Gemini by name and copies the prompt for you either way',
      'In the AI chat, describe your meal after the prompt; when it asks, say which meals to keep as regular meals',
    ],
  },
  {
    label: '2026-11-22.1',
    title: 'Smarter AI logging, your workouts, and a measured maintenance',
    notes: [
      'AI meal logging: copy the prompt or tap "Open in AI" for ChatGPT, Claude or Gemini, then describe your meal in the chat. The AI asks which meals to keep as regular meals and those are added to Saved meals',
      'Workouts: "Your Workouts" at the top with edit, archive and delete buttons. Tap one to see every exercise, set and weight, then Start Workout. History and a new workout calendar are top right',
      'Maintenance (TDEE) is now measured from what you eat and your weight trend once you have 14 full days, and your calorie goal follows it (Goals → Adjust calories automatically)',
      'Days with very little food logged get one quick question: was it a full day? Days you say no to are left out of your averages',
      'New Creatine card in Diet: tap when you take it. Its start shows on your weight chart',
      'Weigh-in tip and an optional daily weigh-in reminder (Diet → Weight or Profile → Preferences)',
    ],
  },
  {
    label: '2026-11-21.13',
    title: 'Privacy, consent and account deletion',
    notes: [
      'New Profile → Privacy: see what you agreed to and when, read every document in English or Turkish, and withdraw your health-data consent',
      'Delete account now removes your login and all your data for good (type DELETE to confirm, export first if you like). "Delete all data" keeps the account',
      'Kubat asks you once to accept the Terms and give consent for your health data. Sign-up asks for your year of birth (18+ only)',
      'Before your first Log with AI you see exactly what is sent: only the meal text',
      'Exercise pictures are now Kubat’s own drawings, with new step-by-step instructions',
      'Profile → About shows the health disclaimer and the open-source licences. A warning appears if you set calories below the safe minimum',
    ],
  },
  {
    label: '2026-11-21.12',
    title: 'Safer account and data',
    notes: [
      'New accounts confirm their email with a 6-digit code, and passwords now need at least 8 characters (with a strength hint)',
      'Signing out now clears everything Kubat stored on the phone, and another account signing in on the same phone never sees your data',
      'Log with AI sends only your meal text, checks the answer before using it, and has a daily limit',
      'Behind the scenes: stricter database rules so your data can only ever be read by you',
    ],
  },
  {
    label: '2026-11-21.11',
    title: 'Ink & Mint and Midnight Lime',
    notes: [
      'Your picks are now the Kubat colors: Ink & Mint in light mode and Midnight Lime in dark mode',
      'Light: clean near-white paper, black buttons and mint for your calories',
      'Dark: near-black with an electric lime that is easy to spot mid-workout',
      'Switch between light and dark in Profile → Preferences → Theme',
      'The palette preview is still in Preferences for now, if you want to compare again',
    ],
  },
  {
    label: '2026-11-21.10',
    title: 'Try 10 new color palettes',
    notes: [
      'Temporary: Profile → Preferences → Palettes (preview) has 10 new looks: 7 light and 3 dark',
      'Each palette is shown in its own colors. Tap one and the whole app switches instantly',
      'Light: Coral Reef, Nordic Frost, Matcha, Peach & Plum, Citrus Pop, Ink & Mint, Desert Clay',
      'Dark: Midnight Lime, Deep Ocean, Ember Night',
      'Pick your favorite light and dark and tell Claude. The rest will be removed',
    ],
  },
  {
    label: '2026-11-21.9',
    title: 'A fresh new look: Oat & Violet',
    notes: [
      'Kubat is now light by default, with warm oat backgrounds and a bold violet for the main buttons. Dark mode got the same treatment (switch in Profile → Preferences)',
      'Every category has its own color everywhere: calories violet, protein raspberry, carbs honey, fat teal, water blue, workouts orange',
      'Key cards are softly tinted: calories, water and your weekly workouts',
      'Bigger, bolder numbers that are easy to read at a glance',
      'Onboarding and the run screens match the new style',
    ],
  },
  {
    label: '2026-11-21.8',
    title: 'Your goals, your way',
    notes: [
      'New Goals screen (Profile → Goals): calories, protein, carbs, fat (with % of calories), water, goal weight and pace, and workouts per week',
      'Recommended values stay next to each goal, with Use and Reset to recommended',
      'Change your calories and Kubat offers to rescale your macros with the same split',
      'Set how close counts as on target and the sizes of your two water buttons',
      'Rings, bars, calendar dots and the Workouts tab all follow your goals',
    ],
  },
  {
    label: '2026-11-21.7',
    title: 'Log meals right from Today',
    notes: [
      'Today now has a Log meal card in place of the suggested workout',
      'It shows the meal for this time of day and what you have logged in it so far',
      'Search food, copy the AI prompt or (Premium) Log with AI in one tap',
      'Repeat your last meal with one tap, and tap a logged meal to edit it',
      'A workout in progress is still one tap away in the bar above the tabs',
    ],
  },
  {
    label: '2026-11-21.6',
    title: 'A calmer, faster Kubat',
    notes: [
      'New look: calmer colors, one accent color, clear big numbers with small units, and one icon set everywhere',
      'Workouts: each set shows what you lifted last time. Tick a set and the rest timer starts on its own, with −15 / +15 / Skip at the bottom',
      'The workout header always shows time, volume and sets. Tap the arrow to minimize it: it stays in a bar above the tabs while you use the app',
      'New workout summary with time, volume, sets and personal records',
      'Logging food starts with search: recent and frequent meals on top, Quick add for just calories and macros, and the AI options one tap away',
      'Numbers line up and no longer jump; big numbers stay readable with larger system text',
    ],
  },
  {
    label: '2026-11-21.5',
    title: 'Premium: Log with AI',
    notes: [
      'Premium members get a new Log with AI button: describe the meal and the macros come straight back',
      'You still check everything on the review screen before anything is saved',
      'Copy AI prompt stays free for everyone',
      'A small Premium badge shows on your profile when it’s active',
    ],
  },
  {
    label: '2026-11-21.4',
    title: 'Export your data',
    notes: [
      'New in Profile: Your data → Export my data',
      'Creates one file with everything you logged: workouts, sets, templates, meals, foods, water, weigh-ins and measurements',
      'Share it to Drive, e-mail or chat — or save the file straight into a folder on your phone',
      'Changes that haven’t synced yet are included too',
    ],
  },
  {
    label: '2026-11-21.3',
    title: 'Faster AI meal logging',
    notes: [
      'Copied the AI prompt? When you come back, Kubat can read the answer from your clipboard and open the review screen for you',
      'Kubat asks once before reading the clipboard — pick Allow, Not now or Never',
      'Only a valid meal answer is used; anything else on your clipboard is left alone',
      'Turn it on or off any time in Profile → Preferences',
    ],
  },
  {
    label: '2026-11-21.2',
    title: 'Easier water, your own targets, ready-made workouts',
    notes: [
      'Log water with Small glass and Large glass buttons — or tap Custom to type any amount',
      'Set your own calories, protein, carbs, fat and water — your recommended values stay shown next to them',
      'Changed your mind? Tap “Use” or “Reset all to recommended”',
      'New Push, Pull and Legs workout templates are waiting in Workouts',
    ],
  },
  {
    label: '2026-11-21.1',
    title: 'Smoother setup',
    notes: [
      'Picking your goal and activity now glides smoothly instead of bouncing',
      'Calmer rulers: a light tick every few steps instead of constant vibration',
      'Rulers come alive: the marks swell as they pass the center and the number lights up while you slide',
      'New live summary shows your age and BMI range as you set height and weight',
      'Smooth sliding switch for male / female',
    ],
  },
  {
    label: '2026-11-20.10',
    title: 'Polish & fixes',
    notes: [
      'The keyboard no longer covers text boxes in sheets, forms and sign-in',
      'Today and Diet move on to the new day after midnight on their own',
      'Editing a meal from the calendar works, and swiping to delete no longer changes the day',
      'Better fit on small screens: long names and stats no longer get cut off',
      '“What’s new” now shows everything you missed since your last update',
    ],
  },
  {
    label: '2026-11-20.9',
    title: 'Logging food feels great now',
    notes: [
      'Pasting an AI answer shows a quick “reading your meal…” moment, then your items pop in one by one',
      'Saving a meal: the card flies into its meal slot and the button turns into a checkmark',
      '“kcal left” rolls like an odometer, and the ring glows when you hit your target',
      'A water glass fills up with every +250 ml — and splashes when you reach your goal',
      'Swipe a meal left to delete it (with Undo), and re-logged meals float “+520 kcal” toward your ring',
    ],
  },
  {
    label: '2026-11-20.8',
    title: 'Calendar',
    notes: [
      'New calendar: see workouts, food and weigh-ins for every day at a glance',
      'Green dot = calories on target, amber = over or under, purple = weigh-in or measurements',
      'Tap any day to see everything you logged — and add meals, water, weight or a past workout to it',
      'Open it from the date on the Today screen, or long-press a day in the week strip',
      'Monthly summary: workouts, days on target and weight change',
    ],
  },
  {
    label: '2026-11-20.7',
    title: 'Your personal plan',
    notes: [
      'New quick setup: answer a few fun questions and Kubat builds your calorie, macro and water targets',
      'Scroll rulers for height and weight — no typing needed',
      'See when you’ll reach your goal weight as you pick your pace',
      'Want to change something later? Profile → Redo setup',
    ],
  },
  {
    label: '2026-11-20.6',
    title: 'A brand-new Profile',
    notes: [
      'Your Profile got a makeover: big avatar, your stats at a glance and a cleaner settings layout',
      'Tap your name to change it — it shows up in your Today greeting',
      'New: log body measurements (waist, chest, hips, arms, thighs, neck, body fat) and watch their trends',
      'Measurement charts also appear in Progress → Body',
      'Daily goals are now shown as mini rings — tap Edit to change them',
    ],
  },
  {
    label: '2026-11-20.5',
    title: 'A fresh new look',
    notes: [
      'New Today screen: your calories, workout, water, weight and streak at a glance',
      'New floating navbar with a + button for quick logging (workout, meal, weigh-in, water)',
      'New Progress tab with body, strength and nutrition charts — tap or drag a chart to see values',
      'Profile now opens from your avatar on the Today screen',
      'Smoother animations, new font and a cleaner card design everywhere',
    ],
  },
];
