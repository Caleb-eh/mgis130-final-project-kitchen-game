/* ==========================================================================
   Kitchen Safety & Culinary Simulator - Data Layer (1_data/data.js)
   Contains kitchen stations, Papa's-style recipes, ingredients, and rules.
   ========================================================================== */

const KITCHEN_STATIONS = [
  {
    id: "fridge",
    name: "Fridge & Pantry",
    icon: "🧊",
    x: 35,
    y: 35,
    width: 145,
    height: 85,
    description: "Open the fridge and pantry to gather ingredients into your basket."
  },
  {
    id: "sink",
    name: "Hand & Dish Sink",
    icon: "🚰",
    x: 225,
    y: 35,
    width: 145,
    height: 85,
    description: "Scrub hands and rinse vegetables until dirt and germs are gone."
  },
  {
    id: "prep",
    name: "Prep Counter",
    icon: "🔪",
    x: 415,
    y: 35,
    width: 165,
    height: 85,
    description: "Chop ingredients safely on the cutting board."
  },
  {
    id: "stove",
    name: "Stove & Oven",
    icon: "🍳",
    x: 625,
    y: 35,
    width: 140,
    height: 85,
    description: "Equip oven mitts, cook food to safe temps, and stir so nothing burns!"
  },
  {
    id: "safety",
    name: "Fire Safety Station",
    icon: "🧯",
    x: 35,
    y: 380,
    width: 165,
    height: 85,
    description: "Grab the Fire Extinguisher in case a stove fire breaks out!"
  },
  {
    id: "plating",
    name: "Plating Window",
    icon: "🍽️",
    x: 595,
    y: 380,
    width: 170,
    height: 85,
    description: "Arrange the finished meal to match the order diagram."
  }
];

const SAFETY_RULES = {
  NO_HANDWASH: {
    penalty: 15,
    message: "Safety Alert: Wash your hands at the sink after handling raw meat or fish!"
  },
  UNWASHED_PRODUCE: {
    penalty: 10,
    message: "Hygiene Alert: Rinse fresh produce at the sink before chopping or plating!"
  },
  NO_OVEN_MITTS: {
    penalty: 10,
    message: "Ouch! Put on Oven Mitts inside the Stove station before handling hot pans!"
  },
  STOVE_FIRE: {
    penalty: 25,
    message: "FIRE! Run to the Fire Safety Station, grab the Extinguisher, and put it out!"
  },
  OVERTIME: {
    penalty: 10,
    message: "Ticket Delayed: You went past the recommended order time!"
  }
};

const RECIPES = [
  {
    id: "steak_asparagus",
    name: "Steak & Asparagus",
    difficulty: "Classic",
    recommendedTime: 120,
    description: "Seared sirloin steak paired with crisp, garlic-roasted asparagus spears.",
    ingredients: [
      { id: "raw_steak", name: "Raw Sirloin Steak", icon: "🥩", category: "fridge", needsWash: false, needsChop: false, needsCook: true, plateZone: "left" },
      { id: "asparagus", name: "Fresh Asparagus", icon: "🥦", category: "fridge", needsWash: true, needsChop: true, needsCook: true, plateZone: "right" },
      { id: "garlic_butter", name: "Herb Butter", icon: "🧈", category: "pantry", needsWash: false, needsChop: false, needsCook: false, plateZone: "top" }
    ],
    steps: [
      "1. Fridge & Pantry: Collect Steak, Asparagus & Herb Butter",
      "2. Sink: Wash hands & scrub Asparagus clean",
      "3. Prep & Stove: Trim Asparagus, wear Oven Mitts & sear Steak",
      "4. Plating Window: Plate according to the order ticket"
    ]
  },
  {
    id: "salmon_potatoes",
    name: "Salmon & Potatoes",
    difficulty: "Medium",
    recommendedTime: 140,
    description: "Pan-seared Atlantic salmon fillet with golden diced baby potatoes.",
    ingredients: [
      { id: "raw_salmon", name: "Raw Salmon Fillet", icon: "🐟", category: "fridge", needsWash: false, needsChop: false, needsCook: true, plateZone: "left" },
      { id: "potatoes", name: "Baby Potatoes", icon: "🥔", category: "pantry", needsWash: true, needsChop: true, needsCook: true, plateZone: "right" },
      { id: "lemon", name: "Fresh Lemon", icon: "🍋", category: "fridge", needsWash: true, needsChop: true, needsCook: false, plateZone: "top" }
    ],
    steps: [
      "1. Fridge & Pantry: Collect Salmon, Potatoes & Lemon",
      "2. Sink: Wash hands & scrub Potatoes and Lemon",
      "3. Prep & Stove: Dice Potatoes, slice Lemon & sear Salmon",
      "4. Plating Window: Plate according to the order ticket"
    ]
  },
  {
    id: "chicken_rice",
    name: "Grilled Chicken & Rice",
    difficulty: "Starter",
    recommendedTime: 110,
    description: "Juicy grilled chicken breast served over fluffy steamed jasmine rice.",
    ingredients: [
      { id: "raw_chicken", name: "Raw Chicken Breast", icon: "🍗", category: "fridge", needsWash: false, needsChop: false, needsCook: true, plateZone: "left" },
      { id: "jasmine_rice", name: "Jasmine Rice", icon: "🍚", category: "pantry", needsWash: false, needsChop: false, needsCook: true, plateZone: "right" },
      { id: "scallions", name: "Green Scallions", icon: "🥬", category: "fridge", needsWash: true, needsChop: true, needsCook: false, plateZone: "top" }
    ],
    steps: [
      "1. Fridge & Pantry: Collect Chicken, Rice & Scallions",
      "2. Sink: Wash hands & rinse Scallions clean",
      "3. Prep & Stove: Chop Scallions & grill Chicken to 165°F",
      "4. Plating Window: Plate according to the order ticket"
    ]
  }
];