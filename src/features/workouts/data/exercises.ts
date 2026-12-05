/**
 * Bundled exercises. Names and muscle/equipment facts follow common gym usage;
 * the instructions are written for Kubat and the pictures are drawn in code
 * (src/features/workouts/figures) — no third-party text or images.
 * Ids are kept stable: they are stored in workouts/templates (exercise_id).
 * To add one: append an entry here and its start/end poses in figures/poses.ts
 * (a test checks every exercise has a figure).
 */
import type { BuiltinExercise } from '../types';

export const BUILTIN_EXERCISES: BuiltinExercise[] = [
  {
    "id": "Barbell_Bench_Press_-_Medium_Grip",
    "name": "Bench Press (Barbell)",
    "equipment": "barbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "chest"
    ],
    "secondaryMuscles": [
      "shoulders",
      "triceps"
    ],
    "instructions": [
      "Lie on a flat bench with your eyes under the bar and feet flat on the floor.",
      "Grip the bar a little wider than your shoulders, unrack it and hold it over your shoulders with straight arms.",
      "Lower it with control to your mid-chest, elbows angled slightly in.",
      "Press it back up to straight arms and repeat. Use a spotter or safety arms for heavy sets."
    ]
  },
  {
    "id": "Incline_Dumbbell_Press",
    "name": "Incline Dumbbell Press",
    "equipment": "dumbbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "chest"
    ],
    "secondaryMuscles": [
      "shoulders",
      "triceps"
    ],
    "instructions": [
      "Set a bench to a 30–45° incline and sit back with a dumbbell in each hand.",
      "Start with the dumbbells at chest height, palms facing forward.",
      "Press them up until your arms are straight above your upper chest.",
      "Lower them slowly back to chest height and repeat."
    ]
  },
  {
    "id": "Dumbbell_Bench_Press",
    "name": "Dumbbell Bench Press",
    "equipment": "dumbbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "chest"
    ],
    "secondaryMuscles": [
      "shoulders",
      "triceps"
    ],
    "instructions": [
      "Lie on a flat bench with a dumbbell in each hand, feet flat on the floor.",
      "Hold the dumbbells above your chest with straight arms.",
      "Lower them slowly to the sides of your chest, elbows slightly tucked.",
      "Press back up to the start and repeat."
    ]
  },
  {
    "id": "Barbell_Squat",
    "name": "Squat (Barbell)",
    "equipment": "barbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "quadriceps",
      "glutes"
    ],
    "secondaryMuscles": [
      "adductors",
      "lower back"
    ],
    "instructions": [
      "Set the bar on your upper back, below the neck, and step back from the rack with feet about shoulder-width apart.",
      "Brace your core and keep your chest up.",
      "Sit down and back by bending hips and knees, knees tracking over your toes, as deep as you can with a neutral back.",
      "Drive through your whole foot to stand up and repeat."
    ]
  },
  {
    "id": "Barbell_Deadlift",
    "name": "Deadlift (Barbell)",
    "equipment": "barbell",
    "category": "strength",
    "level": "intermediate",
    "primaryMuscles": [
      "lower back",
      "glutes"
    ],
    "secondaryMuscles": [
      "hamstrings",
      "adductors",
      "forearms",
      "quadriceps",
      "traps",
      "lats",
      "middle back"
    ],
    "instructions": [
      "Stand with the bar over your mid-foot, feet about hip-width apart.",
      "Hinge down and grip the bar just outside your legs; flatten your back and brace.",
      "Push the floor away and stand up tall, keeping the bar close to your legs.",
      "Lower it the same way, hips back first, and repeat."
    ]
  },
  {
    "id": "Romanian_Deadlift",
    "name": "Romanian Deadlift",
    "equipment": "barbell",
    "category": "strength",
    "level": "intermediate",
    "primaryMuscles": [
      "hamstrings",
      "glutes"
    ],
    "secondaryMuscles": [
      "lower back",
      "adductors",
      "forearms"
    ],
    "instructions": [
      "Stand tall holding a barbell in front of your thighs, knees slightly bent.",
      "Push your hips back and let the bar slide down your thighs while your back stays flat.",
      "Stop when you feel a strong stretch in the hamstrings, usually around the knees or mid-shin.",
      "Squeeze your glutes to come back up and repeat."
    ]
  },
  {
    "id": "Standing_Military_Press",
    "name": "Overhead Press (Barbell)",
    "equipment": "barbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "shoulders"
    ],
    "secondaryMuscles": [
      "triceps",
      "chest",
      "traps"
    ],
    "instructions": [
      "Stand with the bar resting on the front of your shoulders, hands just outside shoulder width.",
      "Brace your core and squeeze your glutes.",
      "Press the bar straight up overhead, moving your head back slightly so the bar passes your face.",
      "Lower it with control to your shoulders and repeat."
    ]
  },
  {
    "id": "Dumbbell_Shoulder_Press",
    "name": "Dumbbell Shoulder Press",
    "equipment": "dumbbell",
    "category": "strength",
    "level": "intermediate",
    "primaryMuscles": [
      "shoulders"
    ],
    "secondaryMuscles": [
      "triceps"
    ],
    "instructions": [
      "Hold a dumbbell in each hand at shoulder height, palms facing forward (standing or seated).",
      "Brace your core.",
      "Press the dumbbells up until your arms are straight overhead.",
      "Lower them back to shoulder height and repeat."
    ]
  },
  {
    "id": "Bent_Over_Barbell_Row",
    "name": "Bent Over Row (Barbell)",
    "equipment": "barbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "middle back",
      "lats"
    ],
    "secondaryMuscles": [
      "shoulders",
      "biceps",
      "lower back",
      "forearms"
    ],
    "instructions": [
      "Hold a barbell with an overhand grip, knees slightly bent.",
      "Hinge forward until your torso is close to horizontal with a flat back; let the bar hang.",
      "Pull the bar to your lower ribs, driving the elbows back.",
      "Lower it with control and repeat."
    ]
  },
  {
    "id": "One-Arm_Dumbbell_Row",
    "name": "One-Arm Dumbbell Row",
    "equipment": "dumbbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "middle back",
      "lats"
    ],
    "secondaryMuscles": [
      "biceps",
      "shoulders"
    ],
    "instructions": [
      "Put one hand (and if you like the same knee) on a bench, back flat.",
      "Hold a dumbbell in the other hand with the arm hanging straight.",
      "Pull the dumbbell up towards your hip, keeping the elbow close to your body.",
      "Lower it slowly and repeat, then switch sides."
    ]
  },
  {
    "id": "Seated_Cable_Rows",
    "name": "Seated Cable Rows",
    "equipment": "cable",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "middle back",
      "lats"
    ],
    "secondaryMuscles": [
      "biceps",
      "shoulders"
    ],
    "instructions": [
      "Sit at the cable row with your feet on the platform and knees slightly bent.",
      "Hold the handle with straight arms and sit tall.",
      "Pull the handle to your stomach, squeezing your shoulder blades together.",
      "Let your arms extend again with control and repeat."
    ]
  },
  {
    "id": "Pullups",
    "name": "Pull-Up",
    "equipment": "body only",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "lats"
    ],
    "secondaryMuscles": [
      "biceps",
      "middle back",
      "forearms",
      "shoulders"
    ],
    "instructions": [
      "Hang from a bar with hands a little wider than your shoulders, palms facing away.",
      "Pull your shoulders down and back to start.",
      "Pull yourself up until your chin is over the bar.",
      "Lower yourself all the way with control and repeat."
    ]
  },
  {
    "id": "Chin-Up",
    "name": "Chin-Up",
    "equipment": "body only",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "lats",
      "biceps"
    ],
    "secondaryMuscles": [
      "middle back",
      "forearms"
    ],
    "instructions": [
      "Hang from a bar with hands about shoulder-width apart, palms facing you.",
      "Pull yourself up until your chin is over the bar, elbows close to your body.",
      "Lower yourself slowly to straight arms.",
      "Repeat."
    ]
  },
  {
    "id": "Wide-Grip_Lat_Pulldown",
    "name": "Lat Pulldown",
    "equipment": "cable",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "lats"
    ],
    "secondaryMuscles": [
      "biceps",
      "middle back",
      "shoulders"
    ],
    "instructions": [
      "Sit at the machine with your thighs under the pads.",
      "Grip the bar wide with palms facing away and lean back slightly.",
      "Pull the bar down to your upper chest, driving the elbows down.",
      "Let it rise slowly until your arms are straight and repeat."
    ]
  },
  {
    "id": "Barbell_Curl",
    "name": "Barbell Curl",
    "equipment": "barbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "biceps"
    ],
    "secondaryMuscles": [
      "forearms"
    ],
    "instructions": [
      "Stand holding a barbell with an underhand grip, arms straight.",
      "Keep your elbows close to your sides.",
      "Curl the bar up towards your shoulders without swinging your body.",
      "Lower it slowly and repeat."
    ]
  },
  {
    "id": "Hammer_Curls",
    "name": "Hammer Curls",
    "equipment": "dumbbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "biceps",
      "forearms"
    ],
    "secondaryMuscles": [],
    "instructions": [
      "Stand holding a dumbbell in each hand, palms facing each other.",
      "Keep your elbows close to your sides.",
      "Curl the dumbbells up while keeping the palms facing in.",
      "Lower them slowly and repeat."
    ]
  },
  {
    "id": "Triceps_Pushdown",
    "name": "Triceps Pushdown",
    "equipment": "cable",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "triceps"
    ],
    "secondaryMuscles": [],
    "instructions": [
      "Stand facing a high cable with a bar or rope attached.",
      "Hold it with elbows bent and tucked against your sides.",
      "Push down until your arms are straight, moving only at the elbows.",
      "Let it come back up with control and repeat."
    ]
  },
  {
    "id": "Dips_-_Triceps_Version",
    "name": "Dips",
    "equipment": "body only",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "triceps"
    ],
    "secondaryMuscles": [
      "chest",
      "shoulders"
    ],
    "instructions": [
      "Support yourself on parallel bars with straight arms, body upright.",
      "Lower yourself by bending the elbows until your upper arms are about parallel to the floor.",
      "Keep your torso upright to work the triceps.",
      "Push back up to straight arms and repeat."
    ]
  },
  {
    "id": "Leg_Press",
    "name": "Leg Press",
    "equipment": "machine",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "quadriceps"
    ],
    "secondaryMuscles": [
      "glutes",
      "adductors"
    ],
    "instructions": [
      "Sit in the machine with your back against the pad and feet hip-width on the platform.",
      "Release the safety handles.",
      "Lower the platform by bending your knees as far as is comfortable without your lower back lifting off the pad.",
      "Push it back up without locking your knees hard and repeat."
    ]
  },
  {
    "id": "Leg_Extensions",
    "name": "Leg Extensions",
    "equipment": "machine",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "quadriceps"
    ],
    "secondaryMuscles": [],
    "instructions": [
      "Sit in the machine with the pad on your lower shins and knees in line with the pivot.",
      "Hold the handles.",
      "Straighten your legs until they are almost fully extended.",
      "Lower slowly and repeat."
    ]
  },
  {
    "id": "Lying_Leg_Curls",
    "name": "Lying Leg Curls",
    "equipment": "machine",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "hamstrings"
    ],
    "secondaryMuscles": [],
    "instructions": [
      "Lie face down on the machine with the pad just above your heels.",
      "Hold the handles and keep your hips on the bench.",
      "Curl your heels towards your glutes.",
      "Lower slowly to almost straight and repeat."
    ]
  },
  {
    "id": "Dumbbell_Lunges",
    "name": "Dumbbell Lunges",
    "equipment": "dumbbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "quadriceps"
    ],
    "secondaryMuscles": [
      "glutes",
      "adductors"
    ],
    "instructions": [
      "Stand tall with a dumbbell in each hand.",
      "Take a long step forward and lower your back knee towards the floor.",
      "Keep your front knee over your foot and your torso upright.",
      "Push through the front foot to step back, then repeat on the other leg."
    ]
  },
  {
    "id": "Standing_Calf_Raises",
    "name": "Standing Calf Raises",
    "equipment": "machine",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "calves"
    ],
    "secondaryMuscles": [],
    "instructions": [
      "Stand with the balls of your feet on a step or the floor, holding weights if you like.",
      "Rise up onto your toes as high as you can.",
      "Pause at the top.",
      "Lower your heels slowly and repeat."
    ]
  },
  {
    "id": "Side_Lateral_Raise",
    "name": "Side Lateral Raise",
    "equipment": "dumbbell",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "shoulders"
    ],
    "secondaryMuscles": [
      "traps"
    ],
    "instructions": [
      "Stand with a dumbbell in each hand at your sides.",
      "With a slight bend in the elbows, raise your arms out to the sides.",
      "Stop at shoulder height.",
      "Lower slowly and repeat."
    ]
  },
  {
    "id": "Face_Pull",
    "name": "Face Pull",
    "equipment": "cable",
    "category": "strength",
    "level": "intermediate",
    "primaryMuscles": [
      "shoulders"
    ],
    "secondaryMuscles": [
      "middle back",
      "traps"
    ],
    "instructions": [
      "Set a rope on a cable at about face height and hold it with both hands.",
      "Step back until your arms are straight in front of you.",
      "Pull the rope towards your face, elbows high and out to the sides.",
      "Return slowly and repeat."
    ]
  },
  {
    "id": "Barbell_Hip_Thrust",
    "name": "Hip Thrust (Barbell)",
    "equipment": "barbell",
    "category": "powerlifting",
    "level": "intermediate",
    "primaryMuscles": [
      "glutes"
    ],
    "secondaryMuscles": [
      "hamstrings",
      "quadriceps",
      "adductors"
    ],
    "instructions": [
      "Sit on the floor with your upper back against a bench and a padded barbell over your hips.",
      "Plant your feet about hip-width apart, knees bent.",
      "Drive your hips up until your body is straight from shoulders to knees; squeeze your glutes.",
      "Lower your hips with control and repeat."
    ]
  },
  {
    "id": "Plank",
    "name": "Plank",
    "equipment": "body only",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "abdominals"
    ],
    "secondaryMuscles": [],
    "instructions": [
      "Rest on your forearms and toes, elbows under your shoulders.",
      "Keep your body in a straight line from head to heels.",
      "Brace your core and glutes; don't let your hips sag or rise.",
      "Hold for the planned time while breathing steadily."
    ]
  },
  {
    "id": "Hanging_Leg_Raise",
    "name": "Hanging Leg Raise",
    "equipment": "body only",
    "category": "strength",
    "level": "expert",
    "primaryMuscles": [
      "abdominals"
    ],
    "secondaryMuscles": [
      "forearms"
    ],
    "instructions": [
      "Hang from a bar with straight arms.",
      "Brace your core and stop any swinging.",
      "Raise your legs until they are about level with your hips (or higher).",
      "Lower them slowly and repeat."
    ]
  },
  {
    "id": "Cable_Crossover",
    "name": "Cable Crossover",
    "equipment": "cable",
    "category": "strength",
    "level": "beginner",
    "primaryMuscles": [
      "chest"
    ],
    "secondaryMuscles": [
      "shoulders"
    ],
    "instructions": [
      "Stand between two high cables holding one handle in each hand, one foot slightly forward.",
      "Lean forward a little with a slight bend in the elbows.",
      "Bring your hands together in front of your chest in a wide arc.",
      "Return slowly until you feel a stretch in the chest and repeat."
    ]
  }
];
