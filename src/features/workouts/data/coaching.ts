/**
 * Form cues, common mistakes and tracking for the core exercises in
 * exercises.ts (kept separate so that file's text stays untouched). Own words.
 */
import type { BuiltinExercise } from '../types';

type Coaching = Pick<BuiltinExercise, 'tips' | 'mistakes' | 'tracking'>;

export const CORE_COACHING: Record<string, Coaching> = {
  'Barbell_Bench_Press_-_Medium_Grip': {
    tips: ['Squeeze your shoulder blades together and down before you unrack', 'Keep your feet planted and drive through the floor', 'Touch the same spot on your chest every rep'],
    mistakes: ['Bouncing the bar off your chest', 'Flaring your elbows straight out to the sides', 'Lifting your hips off the bench'],
  },
  Incline_Dumbbell_Press: {
    tips: ['Keep the bench at 30–45°; steeper turns it into a shoulder press', 'Lower the dumbbells to the sides of your upper chest', 'Press up and slightly in without clanking them together'],
    mistakes: ['Letting the dumbbells drift toward your face', 'Arching so much that your hips leave the bench'],
  },
  Dumbbell_Bench_Press: {
    tips: ['Kick the dumbbells up off your knees as you lie back', 'Keep your wrists stacked over your elbows', 'Use a full range: stretch at the bottom, lock out at the top'],
    mistakes: ['Dropping the dumbbells to the floor from lockout', 'Uneven pressing where one side lags behind'],
  },
  Barbell_Squat: {
    tips: ['Brace your core with a big breath before each rep', 'Push your knees out in line with your toes', 'Keep the bar over your mid-foot the whole way'],
    mistakes: ['Knees caving inward on the way up', 'Heels lifting off the floor', 'Cutting depth short as the weight gets heavier'],
  },
  Barbell_Deadlift: {
    tips: ['Start with the bar over your mid-foot, close to your shins', 'Pull the slack out of the bar before it leaves the floor', 'Stand up by pushing the floor away, then squeeze your glutes'],
    mistakes: ['Rounding your lower back', 'Letting the bar drift away from your legs', 'Leaning back hard at lockout'],
  },
  Romanian_Deadlift: {
    tips: ['Push your hips back as if closing a car door with them', 'Keep a soft bend in the knees that does not change', 'Stop when your hamstrings are tight, not when the bar hits the floor'],
    mistakes: ['Turning it into a squat by bending the knees more', 'Rounding your back to reach lower'],
  },
  Standing_Military_Press: {
    tips: ['Squeeze your glutes and abs so your lower back stays neutral', 'Move your head back slightly to clear the bar, then push it through', 'Finish with the bar over your mid-foot and your arms locked'],
    mistakes: ['Leaning far back and turning it into an incline press', 'Pressing the bar forward instead of straight up'],
  },
  Dumbbell_Shoulder_Press: {
    tips: ['Start with the dumbbells at ear height, palms forward', 'Keep your ribs down and your core tight', 'Press until your arms are straight without shrugging'],
    mistakes: ['Arching your lower back to move more weight', 'Cutting the range short at the bottom'],
  },
  Bent_Over_Barbell_Row: {
    tips: ['Hinge until your torso is roughly 45° or lower and hold that angle', 'Pull the bar toward your lower ribs', 'Lead with your elbows and squeeze your shoulder blades'],
    mistakes: ['Standing up as you pull so the torso angle changes', 'Jerking the weight with your lower back'],
  },
  'One-Arm_Dumbbell_Row': {
    tips: ['Keep your back flat and parallel to the bench', 'Pull the dumbbell toward your hip, not your shoulder', 'Let your shoulder blade stretch forward at the bottom'],
    mistakes: ['Twisting your torso to lift the weight', 'Shrugging the dumbbell up with your trap'],
  },
  Seated_Cable_Rows: {
    tips: ['Sit tall with a slight bend in the knees', 'Pull the handle to your stomach and squeeze your shoulder blades', 'Let your arms straighten fully before the next rep'],
    mistakes: ['Rocking far back and forth to swing the weight', 'Rounding your back at the stretch'],
  },
  Pullups: {
    tracking: 'bodyweight',
    tips: ['Start each rep from a full hang', 'Drive your elbows down toward your back pockets', 'Bring your chin over the bar without craning your neck'],
    mistakes: ['Kipping or swinging to get the rep', 'Half reps that stop short of a straight arm'],
  },
  'Chin-Up': {
    tracking: 'bodyweight',
    tips: ['Use a shoulder-width, palms-facing-you grip', 'Pull your chest toward the bar', 'Lower slowly to a full hang'],
    mistakes: ['Kicking your legs to get over the bar', 'Dropping fast from the top'],
  },
  'Wide-Grip_Lat_Pulldown': {
    tips: ['Lock your thighs under the pad', 'Pull the bar to your upper chest with a slight lean back', 'Control the bar all the way back up'],
    mistakes: ['Pulling the bar behind your neck', 'Leaning way back and turning it into a row'],
  },
  Barbell_Curl: {
    tips: ['Pin your elbows to your sides', 'Squeeze at the top, then lower in about two seconds', 'Keep your wrists straight'],
    mistakes: ['Swinging the bar up with your hips', 'Letting your elbows drift forward at the top'],
  },
  Hammer_Curls: {
    tips: ['Palms face each other the whole time', 'Curl without moving your upper arm', 'Alternate arms or curl both, but keep it strict'],
    mistakes: ['Rotating the dumbbells as you lift', 'Using momentum from your shoulders'],
  },
  Triceps_Pushdown: {
    tips: ['Keep your elbows tucked against your sides', 'Push until your arms are fully straight and squeeze', 'Let the handle rise only to about chest height'],
    mistakes: ['Leaning over the bar and pushing with your body weight', 'Elbows flaring out or drifting forward'],
  },
  'Dips_-_Triceps_Version': {
    tracking: 'bodyweight',
    tips: ['Keep your torso fairly upright to load the triceps', 'Lower until your upper arms are about parallel to the floor', 'Lock out fully at the top'],
    mistakes: ['Dropping too deep and straining the shoulders', 'Shrugging your shoulders up to your ears'],
  },
  Leg_Press: {
    tips: ['Place your feet shoulder-width in the middle of the platform', 'Lower until your knees reach about 90°', 'Keep your lower back pressed into the seat'],
    mistakes: ['Locking your knees hard at the top', 'Lowering so deep that your hips roll off the seat'],
  },
  Leg_Extensions: {
    tips: ['Line your knees up with the machine pivot', 'Squeeze your quads at the top for a moment', 'Lower under control'],
    mistakes: ['Kicking the weight up with momentum', 'Lifting your hips off the seat'],
  },
  Lying_Leg_Curls: {
    tips: ['Keep your hips pressed into the pad', 'Curl your heels toward your glutes', 'Lower slowly to almost straight legs'],
    mistakes: ['Lifting your hips to cheat the weight up', 'Cutting the range short at the bottom'],
  },
  Dumbbell_Lunges: {
    tips: ['Take a long enough step that both knees bend to about 90°', 'Keep your torso tall', 'Push back up through your front heel'],
    mistakes: ['Letting the front knee cave inward', 'Banging the back knee into the floor'],
  },
  Standing_Calf_Raises: {
    tips: ['Pause for a second at the top', 'Lower until you feel a stretch in your calves', 'Keep your knees straight but not locked'],
    mistakes: ['Bouncing through short reps', 'Rolling onto the outside of your feet'],
  },
  Side_Lateral_Raise: {
    tips: ['Lead with your elbows, not your hands', 'Raise to about shoulder height', 'Use a light weight and control the way down'],
    mistakes: ['Shrugging the weight up with your traps', 'Swinging your body to start the rep'],
  },
  Face_Pull: {
    tips: ['Set the pulley around face height and use a rope', 'Pull toward your forehead with elbows high', 'Finish with your hands beside your ears'],
    mistakes: ['Pulling to your chest with elbows low', 'Leaning back to move more weight'],
  },
  Barbell_Hip_Thrust: {
    tips: ['Rest your upper back on the bench just below your shoulder blades', 'Tuck your chin and keep your ribs down', 'Squeeze your glutes hard at the top for a second'],
    mistakes: ['Arching your lower back instead of extending your hips', 'Feet too far away so the hamstrings take over'],
  },
  Plank: {
    tracking: 'duration',
    tips: ['Elbows under your shoulders, body in one straight line', 'Squeeze your glutes and brace your abs', 'Breathe steadily the whole time'],
    mistakes: ['Hips sagging toward the floor', 'Piking your hips up high'],
  },
  Hanging_Leg_Raise: {
    tracking: 'bodyweight',
    tips: ['Start from a still hang', 'Curl your pelvis up at the top, not just your legs', 'Lower slowly without swinging'],
    mistakes: ['Swinging back and forth for momentum', 'Only lifting the knees halfway'],
  },
  Cable_Crossover: {
    tips: ['Step forward with a slight lean and soft elbows', 'Bring your hands together in front of your lower chest', 'Feel the stretch across your chest on the way back'],
    mistakes: ['Bending the elbows more as you go (turns it into a press)', 'Letting the cables pull your arms too far back'],
  },
};
