import type { Equipment, Exercise, Muscle, TrackingType } from '../types';

type Row = [id: string, name: string, primary: Muscle[], secondary: Muscle[], eq: Equipment, tracking?: TrackingType, gym?: string];

const rows: Row[] = [
  // Program lifts
  ['bench-press', 'Bench Press (Barbell)', ['Chest'], ['Front Delts', 'Triceps'], 'Barbell'],
  ['pull-up', 'Pull-up', ['Lats'], ['Biceps', 'Back'], 'Bodyweight', 'bodyweight'],
  ['dip', 'Dip', ['Chest', 'Triceps'], ['Front Delts'], 'Bodyweight', 'bodyweight'],
  ['shoulder-press', 'Shoulder Press (Machine)', ['Front Delts'], ['Side Delts', 'Triceps'], 'Machine'],
  ['cable-cuff-lateral-raise', 'Cable Cuff Lateral Raise', ['Side Delts'], [], 'Cable'],
  ['incline-db-curl', 'Incline Bicep Curl (Dumbbell)', ['Biceps'], ['Forearms'], 'Dumbbell'],
  ['tricep-pushdown', 'Tricep Pushdown (Cable)', ['Triceps'], [], 'Cable'],
  ['single-leg-press', 'Single-Leg Leg Press', ['Quads'], ['Glutes'], 'Machine'],
  ['leg-extension', 'Leg Extension (Machine)', ['Quads'], [], 'Machine'],
  ['calf-press-leg-press', 'Calf Press on Leg Press', ['Calves'], [], 'Machine'],
  ['incline-smith-press', 'Incline Press (Smith/Machine)', ['Upper Chest'], ['Chest', 'Front Delts', 'Triceps'], 'Smith Machine'],
  ['lat-pulldown', 'Lat Pulldown (Cable)', ['Lats'], ['Biceps', 'Back'], 'Cable'],
  ['face-pull', 'Face Pull (Cable)', ['Rear Delts'], ['Traps', 'Back'], 'Cable'],
  ['squat', 'Squat (Barbell)', ['Quads', 'Glutes'], ['Adductors', 'Lower Back'], 'Barbell'],
  ['deadlift', 'Deadlift (Barbell)', ['Hamstrings', 'Glutes', 'Lower Back'], ['Back', 'Traps', 'Forearms'], 'Barbell'],
  ['leg-curl', 'Leg Curl (Machine)', ['Hamstrings'], [], 'Machine'],
  ['hanging-leg-raise', 'Hanging Leg Raise', ['Abs'], ['Obliques'], 'Bodyweight', 'bodyweight'],
  ['cable-rear-delt-fly', 'Single-Arm Cable Rear Delt Fly', ['Rear Delts'], [], 'Cable'],
  ['preacher-curl', 'Preacher Curl', ['Biceps'], [], 'EZ Bar'],
  ['overhead-cable-tricep', 'Single-Arm Overhead Cable Triceps Extension', ['Triceps'], [], 'Cable'],
  ['cable-crunch', 'Cable Ab Crunch', ['Abs'], [], 'Cable'],

  // Common library
  ['incline-bench-press', 'Incline Bench Press (Barbell)', ['Upper Chest'], ['Chest', 'Front Delts', 'Triceps'], 'Barbell'],
  ['db-bench-press', 'Bench Press (Dumbbell)', ['Chest'], ['Front Delts', 'Triceps'], 'Dumbbell'],
  ['incline-db-press', 'Incline Press (Dumbbell)', ['Upper Chest'], ['Chest', 'Front Delts', 'Triceps'], 'Dumbbell'],
  ['chest-press-machine', 'Chest Press (Machine)', ['Chest'], ['Front Delts', 'Triceps'], 'Machine'],
  ['pec-deck', 'Pec Deck (Machine)', ['Chest'], [], 'Machine'],
  ['cable-fly', 'Cable Fly', ['Chest'], [], 'Cable'],
  ['push-up', 'Push-up', ['Chest'], ['Triceps', 'Front Delts'], 'Bodyweight', 'bodyweight'],
  ['chin-up', 'Chin-up', ['Lats', 'Biceps'], ['Back'], 'Bodyweight', 'bodyweight'],
  ['barbell-row', 'Bent Over Row (Barbell)', ['Back', 'Lats'], ['Biceps', 'Rear Delts'], 'Barbell'],
  ['db-row', 'One-Arm Row (Dumbbell)', ['Lats', 'Back'], ['Biceps'], 'Dumbbell'],
  ['seated-cable-row', 'Seated Row (Cable)', ['Back', 'Lats'], ['Biceps', 'Rear Delts'], 'Cable'],
  ['seated-row-machine', 'Seated Row (Machine)', ['Back', 'Lats'], ['Biceps'], 'Machine'],
  ['chest-supported-row', 'Chest-Supported Row (Dumbbell)', ['Back'], ['Lats', 'Rear Delts'], 'Dumbbell'],
  ['t-bar-row', 'T-Bar Row', ['Back'], ['Lats', 'Biceps'], 'Machine'],
  ['straight-arm-pulldown', 'Straight-Arm Pulldown (Cable)', ['Lats'], [], 'Cable'],
  ['ohp', 'Overhead Press (Barbell)', ['Front Delts'], ['Side Delts', 'Triceps'], 'Barbell'],
  ['db-shoulder-press', 'Shoulder Press (Dumbbell)', ['Front Delts'], ['Side Delts', 'Triceps'], 'Dumbbell'],
  ['db-lateral-raise', 'Lateral Raise (Dumbbell)', ['Side Delts'], [], 'Dumbbell'],
  ['reverse-fly-machine', 'Reverse Fly (Machine)', ['Rear Delts'], ['Traps'], 'Machine'],
  ['shrug', 'Shrug (Dumbbell)', ['Traps'], [], 'Dumbbell'],
  ['barbell-curl', 'Bicep Curl (Barbell)', ['Biceps'], ['Forearms'], 'Barbell'],
  ['db-curl', 'Bicep Curl (Dumbbell)', ['Biceps'], ['Forearms'], 'Dumbbell'],
  ['hammer-curl', 'Hammer Curl (Dumbbell)', ['Biceps', 'Forearms'], [], 'Dumbbell'],
  ['cable-curl', 'Bicep Curl (Cable)', ['Biceps'], [], 'Cable'],
  ['skull-crusher', 'Skull Crusher (EZ Bar)', ['Triceps'], [], 'EZ Bar'],
  ['close-grip-bench', 'Close-Grip Bench Press', ['Triceps', 'Chest'], ['Front Delts'], 'Barbell'],
  ['leg-press', 'Leg Press', ['Quads', 'Glutes'], ['Adductors'], 'Machine'],
  ['hack-squat', 'Hack Squat (Machine)', ['Quads'], ['Glutes'], 'Machine'],
  ['front-squat', 'Front Squat (Barbell)', ['Quads'], ['Glutes', 'Abs'], 'Barbell'],
  ['bulgarian-split-squat', 'Bulgarian Split Squat (Dumbbell)', ['Quads', 'Glutes'], ['Adductors'], 'Dumbbell'],
  ['walking-lunge', 'Walking Lunge (Dumbbell)', ['Quads', 'Glutes'], [], 'Dumbbell'],
  ['rdl', 'Romanian Deadlift (Barbell)', ['Hamstrings', 'Glutes'], ['Lower Back'], 'Barbell'],
  ['seated-leg-curl', 'Seated Leg Curl (Machine)', ['Hamstrings'], [], 'Machine'],
  ['hip-thrust', 'Hip Thrust (Barbell)', ['Glutes'], ['Hamstrings'], 'Barbell'],
  ['adductor-machine', 'Hip Adduction (Machine)', ['Adductors'], [], 'Machine'],
  ['standing-calf-raise', 'Standing Calf Raise (Machine)', ['Calves'], [], 'Machine'],
  ['back-extension', 'Back Extension', ['Lower Back', 'Glutes'], ['Hamstrings'], 'Bodyweight', 'bodyweight'],
  ['plank', 'Plank', ['Abs'], ['Obliques'], 'Bodyweight', 'duration'],
  ['ab-wheel', 'Ab Wheel Rollout', ['Abs'], [], 'Other', 'bodyweight'],
  ['russian-twist', 'Russian Twist', ['Obliques'], ['Abs'], 'Bodyweight', 'bodyweight'],
  ['treadmill', 'Treadmill', ['Cardio'], [], 'Machine', 'duration'],

  // Added for WNBF 2027 programme
  ['single-arm-lat-pulldown', 'Single-Arm Lat Pulldown (Cable)', ['Lats'], ['Biceps'], 'Cable'],
  ['overhead-cable-tricep-rope', 'Overhead Cable Triceps Extension (Rope)', ['Triceps'], [], 'Cable'],
  ['machine-lateral-raise', 'Lateral Raise (Machine)', ['Side Delts'], [], 'Machine'],
  ['seated-calf-raise', 'Seated Calf Raise (Machine)', ['Calves'], [], 'Machine'],

  // 1664 Gym machines — kept separate because their loads don't match other gyms' machines
  ['1664-converging-incline-press', 'Converging Incline Chest Press · 1664', ['Upper Chest'], ['Chest', 'Front Delts', 'Triceps'], 'Machine', 'weight', '1664 Gym'],
  ['1664-chest-supported-row', 'Chest-Supported Row (Machine) · 1664', ['Back', 'Lats'], ['Rear Delts', 'Biceps'], 'Machine', 'weight', '1664 Gym'],
  ['1664-lat-pulldown', 'Lat Pulldown (Machine) · 1664', ['Lats'], ['Biceps', 'Back'], 'Machine', 'weight', '1664 Gym'],
  ['1664-chest-press', 'Horizontal Chest Press · 1664', ['Chest'], ['Front Delts', 'Triceps'], 'Machine', 'weight', '1664 Gym'],
  ['1664-shoulder-press', 'Shoulder Press (Machine) · 1664', ['Front Delts'], ['Side Delts', 'Triceps'], 'Machine', 'weight', '1664 Gym'],
  ['1664-lateral-raise', 'Lateral Raise (Machine) · 1664', ['Side Delts'], [], 'Machine', 'weight', '1664 Gym'],
  ['1664-reverse-pec-deck', 'Reverse Pec Deck · 1664', ['Rear Delts'], ['Traps'], 'Machine', 'weight', '1664 Gym'],
  ['1664-standing-calf-raise', 'Standing Calf Raise (Machine) · 1664', ['Calves'], [], 'Machine', 'weight', '1664 Gym'],
  ['1664-seated-calf-raise', 'Seated Calf Raise (Machine) · 1664', ['Calves'], [], 'Machine', 'weight', '1664 Gym'],
  ['1664-ab-crunch', 'Abdominal Crunch (Machine) · 1664', ['Abs'], [], 'Machine', 'weight', '1664 Gym'],
];

/** Seed exercises whose muscles changed in a later version (applied only if the user never edited them). */
export const MUSCLE_UPDATES = ['incline-smith-press', 'incline-bench-press', 'incline-db-press'];

export const SEED_EXERCISES: Exercise[] = rows.map(([id, name, primary, secondary, equipment, tracking, gym]) => ({
  id, name, primary, secondary, equipment, tracking: tracking ?? 'weight', ...(gym ? { gym } : {}), updatedAt: 0,
}));
