/*
  THE WORKOUT PLAN
  This is the only file you need to edit.

  HOW TO EDIT
  - Change the text inside the "quotes".
  - Each day is inside { }. Each exercise is one line inside { }.
  - Keep the commas between items.

  ABOUT "id" (important!)
  - Her weight history is saved under the id, NOT the name.
  - You can rename an exercise any time. Just leave its id alone.
  - A new exercise needs a new id that you have never used before.
  - Don't reuse the id of an exercise you deleted.
  - If the same exercise is on two days and should share one history,
    give both lines the same id (but never twice on the SAME day).
  - Days have ids too. Same rule: rename freely, don't change the id.

  AFTER EDITING: save the file and upload the folder again.
  These are SAMPLE workouts. Replace them with your own.
*/

const PLAN = [
  {
    id: "day-1",
    name: "Lower Body",
    exercises: [
      { id: "back-squat",        name: "Back Squat",        sets: 3, reps: "8" },
      { id: "romanian-deadlift", name: "Romanian Deadlift", sets: 3, reps: "10" },
      { id: "leg-press",         name: "Leg Press",         sets: 3, reps: "12" },
      { id: "walking-lunge",     name: "Walking Lunge",     sets: 2, reps: "10 each leg" }
    ]
  },
  {
    id: "day-2",
    name: "Upper Body",
    exercises: [
      { id: "db-bench-press", name: "Dumbbell Bench Press", sets: 3, reps: "8-10" },
      { id: "lat-pulldown",   name: "Lat Pulldown",         sets: 3, reps: "10" },
      { id: "shoulder-press", name: "Shoulder Press",       sets: 3, reps: "10" },
      { id: "biceps-curl",    name: "Biceps Curl",          sets: 2, reps: "12" }
    ]
  },
  {
    id: "day-3",
    name: "Full Body",
    exercises: [
      { id: "deadlift",    name: "Deadlift",        sets: 3, reps: "5" },
      { id: "hip-thrust",  name: "Hip Thrust",      sets: 3, reps: "10" },
      { id: "cable-row",   name: "Seated Cable Row", sets: 3, reps: "10" },
      { id: "goblet-squat", name: "Goblet Squat",   sets: 2, reps: "12" }
    ]
  }
];
