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
    name: "Lower A",
    exercises: [
      { id: "hip-thrust",        name: "Hip Thrust",        sets: 3, reps: "8-10" },
      { id: "bulgarian-squat", name: "Bulgarian Split Squat", sets: 2, reps: "10-12" },
      { id: "b-stance-rdl",         name: "B-Stance RDL",         sets: 3, reps: "8" }
    ]
  },
  {
    id: "day-2",
    name: "Lower B",
    exercises: [
      { id: "glute-kickback", name: "Glute Med Kickback", sets: 3, reps: "12" },
      { id: "leg-press",   name: "Single Leg Press",         sets: 3, reps: "8" },
      { id: "hip-abductions", name: "Seated Hip Abduction",       sets: 3, reps: "15" }
    ]
  },
  {
    id: "day-3",
    name: "Lower C",
    exercises: [
      { id: "leg-curl",    name: "Leg Curl",        sets: 2, reps: "12-15" },
      { id: "goblet-squat",  name: "Goblet Squat",      sets: 3, reps: "8-12" },
      { id: "bstance-hip-thrust",   name: "B-Stance Hip Thrust", sets: 3, reps: "8" }
    ]
  },
  {
    id: "day-4",
    name: "Shoulders & Back",
    exercises: [
      { id: "db-shoulder-press",    name: "DB Shoulder Press",        sets: 3, reps: "6-10" },
      { id: "lat-raise",  name: "Lat Raise",      sets: 3, reps: "8-10" },
      { id: "lat-pulldown",   name: "Lat Pulldown", sets: 3, reps: "8-10" },
      { id: "cable-row", name: "Low Seated Cable Row",   sets: 3, reps: "10-12" },
      { id: "cable-rear-delt-fly", name: "Single Arm Cable Rear Delt Fly",   sets: 3, reps: "10" }
    ]
  },
  {
    id: "abs",
    name: "Abs",
    exercises: [
      { id: "hanging-raises",    name: "Hanging Leg Raises",        sets: 3, reps: "AMRAP" },
      { id: "cable-crunches",  name: "Cable Crunches",      sets: 3, reps: "10" },
      { id: "incline-bench-situps",   name: "Incline Sit Ups", sets: 3, reps: "10" }
    ]
  }
];
