// Exercise and meal photos from the SolidRep (Formory) design set.
import type { ImageSourcePropType } from 'react-native'

export const EXERCISE_ART: Record<string, ImageSourcePropType> = {
  'Bench Press': require('../../assets/exercises/bench-press.jpg'),
  'Incline Press': require('../../assets/exercises/incline-press.jpg'),
  'Push-up': require('../../assets/exercises/push-up.jpg'),
  'Chest Fly': require('../../assets/exercises/chest-fly.jpg'),
  'Row': require('../../assets/exercises/row.jpg'),
  'Pull-up': require('../../assets/exercises/pull-up.jpg'),
  'Lat Pulldown': require('../../assets/exercises/lat-pulldown.jpg'),
  'Face Pull': require('../../assets/exercises/face-pull.jpg'),
  'Back Squat': require('../../assets/exercises/back-squat.jpg'),
  'Deadlift': require('../../assets/exercises/deadlift.jpg'),
  'Lunge': require('../../assets/exercises/lunge.jpg'),
  'Hip Thrust': require('../../assets/exercises/hip-thrust.jpg'),
  'Overhead Press': require('../../assets/exercises/overhead-press.jpg'),
  'Lateral Raise': require('../../assets/exercises/lateral-raise.jpg'),
  'Front Raise': require('../../assets/exercises/front-raise.jpg'),
  'Reverse Fly': require('../../assets/exercises/reverse-fly.jpg'),
  'Bicep Curl': require('../../assets/exercises/bicep-curl.jpg'),
  'Hammer Curl': require('../../assets/exercises/hammer-curl.jpg'),
  'Tricep Dip': require('../../assets/exercises/tricep-dip.jpg'),
  'Tricep Extension': require('../../assets/exercises/tricep-extension.jpg'),
  'Plank': require('../../assets/exercises/plank.jpg'),
  'Crunch': require('../../assets/exercises/crunch.jpg'),
  'Leg Raise': require('../../assets/exercises/leg-raise.jpg'),
  'Dead Bug': require('../../assets/exercises/dead-bug.jpg'),
  'Run': require('../../assets/exercises/run.jpg'),
  'Bike': require('../../assets/exercises/bike.jpg'),
  'Rowing': require('../../assets/exercises/rowing.jpg'),
  'Jump Rope': require('../../assets/exercises/jump-rope.jpg'),
  'Farmer Carry': require('../../assets/exercises/farmer-carry.jpg'),
  'Stretch': require('../../assets/exercises/stretch.jpg'),
  'Mobility': require('../../assets/exercises/mobility.jpg'),
  'Jump': require('../../assets/exercises/jump.jpg'),
  'Machine Chest Press': require('../../assets/exercises/machine-chest-press.jpg'),
  'Cable Fly': require('../../assets/exercises/cable-fly.jpg'),
  'Pec Deck': require('../../assets/exercises/pec-deck.jpg'),
  'Cable Row': require('../../assets/exercises/cable-row.jpg'),
  'Seated Row': require('../../assets/exercises/seated-row.jpg'),
  'Assisted Pull-up': require('../../assets/exercises/assisted-pull-up.jpg'),
  'Leg Press': require('../../assets/exercises/leg-press.jpg'),
  'Leg Extension': require('../../assets/exercises/leg-extension.jpg'),
  'Leg Curl': require('../../assets/exercises/leg-curl.jpg'),
  'Calf Raise': require('../../assets/exercises/calf-raise.jpg'),
  'Machine Shoulder Press': require('../../assets/exercises/machine-shoulder-press.jpg'),
  'Cable Lateral Raise': require('../../assets/exercises/cable-lateral-raise.jpg'),
  'Cable Curl': require('../../assets/exercises/cable-curl.jpg'),
  'Cable Pushdown': require('../../assets/exercises/cable-pushdown.jpg'),
  'Cable Crunch': require('../../assets/exercises/cable-crunch.jpg'),
  'Cable Rollout': require('../../assets/exercises/cable-rollout.jpg'),
  'Elliptical': require('../../assets/exercises/elliptical.jpg'),
  'Stair Climber': require('../../assets/exercises/stair-climber.jpg'),
}

export const MEAL_ART: Record<string, ImageSourcePropType> = {
  breakfast: require('../../assets/meals/breakfast.jpg'),
  lunch: require('../../assets/meals/lunch.jpg'),
  dinner: require('../../assets/meals/dinner.jpg'),
  snack: require('../../assets/meals/snack.jpg'),
}

export function exerciseArt(name: string): ImageSourcePropType {
  return EXERCISE_ART[name] ?? EXERCISE_ART.Jump
}

export function mealArt(type: string): ImageSourcePropType {
  return MEAL_ART[type.toLowerCase()] ?? MEAL_ART.snack
}
