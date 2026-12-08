/* ==========================================================================
   Kitchen Safety & Culinary Simulator - Data Layer (1_data/data.js)
   Contains stations, safety rules, full pantry/fridge catalog, and recipes.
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
    description: "Open the fridge and pantry to gather the right ingredients into your basket."
  },
  {
    id: "sink",
    name: "Hand & Dish Sink",
    icon: "🚰",
    x: 225,
    y: 35,
    width: 145,
    height: 85,
    description: "Turn on the tap, scrub hands clean, rinse vegetables, and turn off the water!"
  },
  {
    id: "prep",
    name: "Prep Counter",
    icon: "🔪",
    x: 415,
    y: 35,
    width: 165,
    height: 85,
    description: "Use the Claw Grip and slice along the dashed cut guidelines!"
  },
  {
    id: "stove",
    name: "Stove & Oven",
    icon: "🍳",
    x: 625,
    y: 35,
    width: 140,
    height: 85,
    description: "Equip oven mitts, cook food to safe temps, and watch the heat!"
  },
  {
    id: "safety",
    name: "Safety Station",
    icon: "⛑️",
    x: 35,
    y: 380,
    width: 165,
    height: 85,
    description: "Grab the Fire Extinguisher or a First-Aid Band-Aid for minor cuts!"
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
    message: "Ouch! Put on Oven Mitts before placing or removing hot pots and pans!"
  },
  STOVE_FIRE: {
    penalty: 25,
    message: "FIRE! Run to the Fire Safety Station, grab the Extinguisher, and put it out!"
  },
  OVERTIME: {
    penalty: 10,
    message: "Ticket Delayed: You went past the recommended order time!"
  },
  WRONG_INGREDIENT: {
    penalty: 5,
    message: "Order Check: That item isn't on this ticket! Put only the required items in your basket."
  },
  WATER_LEFT_ON: {
    penalty: 5,
    message: "Water Waste Alert: You left the sink tap running! Return to the sink and turn it off!"
  },
  BURNER_LEFT_ON: {
    penalty: 5,
    message: "Fire Hazard: A stove burner was left ON without cooking food! Turn off unused burners!"
  },
  WRONG_UTENSIL: {
    penalty: 5,
    message: "Utensil Check: Use the Spatula to flip meats and the Spoon to stir veggies or rice!"
  },
  KNIFE_NICK: {
    penalty: 15,
    message: "Ouch! You sliced without the Claw Grip! Walk to the Safety Station to get a Band-Aid!"
  },
  SLOPPY_CUT: {
    penalty: 5,
    message: "Uneven Cut: Missed the guideline! Food cooks unevenly unless you discard and re-prep."
  }
};

/* Custom cartoon SVG artwork for each ingredient (replaces emojis in Pantry, Fridge & Basket) */
const INGREDIENT_ART = {
  potatoes: `<svg viewBox="0 0 64 48" class="food-svg"><ellipse cx="22" cy="28" rx="13" ry="9" fill="#d4a373" stroke="#5c3a21" stroke-width="2.5"/><ellipse cx="42" cy="26" rx="14" ry="10" fill="#e6ccb2" stroke="#5c3a21" stroke-width="2.5"/><ellipse cx="31" cy="34" rx="12" ry="8" fill="#ddb892" stroke="#5c3a21" stroke-width="2.5"/><circle cx="19" cy="26" r="1.2" fill="#7f5539"/><circle cx="44" cy="24" r="1.2" fill="#7f5539"/></svg>`,
  asparagus: `<svg viewBox="0 0 64 48" class="food-svg"><g stroke="#1b4332" stroke-width="2" stroke-linecap="round"><rect x="18" y="10" width="5" height="32" rx="2.5" fill="#52b788"/><rect x="25" y="7" width="5" height="35" rx="2.5" fill="#40916c"/><rect x="32" y="9" width="5" height="33" rx="2.5" fill="#52b788"/><rect x="39" y="12" width="5" height="30" rx="2.5" fill="#2d6a4f"/><path d="M17 29h28" stroke="#d97706" stroke-width="3"/></g></svg>`,
  tomatoes: `<svg viewBox="0 0 64 48" class="food-svg"><circle cx="22" cy="30" r="11" fill="#e63946" stroke="#5c1a1b" stroke-width="2.5"/><circle cx="42" cy="30" r="11" fill="#d62828" stroke="#5c1a1b" stroke-width="2.5"/><circle cx="32" cy="22" r="10" fill="#f94144" stroke="#5c1a1b" stroke-width="2.5"/><path d="M22 19l-3-4m3 4l4-3m16 3l-3-4m3 4l4-3m-14-5l-2-4m2 4l3-4" stroke="#2d6a4f" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  jasmine_rice: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M18 12h28l4 30H14z" fill="#f8edeb" stroke="#5c4d3c" stroke-width="2.5" stroke-linejoin="round"/><path d="M18 12c4 4 24 4 28 0" fill="none" stroke="#5c4d3c" stroke-width="2"/><rect x="22" y="21" width="20" height="12" rx="2" fill="#fde4cf" stroke="#b08968" stroke-width="1.5"/><text x="32" y="30" text-anchor="middle" font-size="8" font-weight="800" fill="#5c4d3c">RICE</text></svg>`,
  romaine: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M22 40c-6-10-5-26 3-31 4-2 10-2 14 0 8 5 9 21 3 31z" fill="#70e000" stroke="#1b4332" stroke-width="2.5"/><path d="M32 39V11M26 26l6-5m6 7l-6-5" stroke="#d8f3dc" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  lemon: `<svg viewBox="0 0 64 48" class="food-svg"><ellipse cx="26" cy="28" rx="14" ry="10" fill="#ffd60a" stroke="#7f5539" stroke-width="2.5"/><circle cx="11" cy="28" r="2.5" fill="#ffd60a" stroke="#7f5539" stroke-width="2"/><ellipse cx="42" cy="24" rx="12" ry="9" fill="#ffc300" stroke="#7f5539" stroke-width="2.5"/><circle cx="55" cy="24" r="2.2" fill="#ffc300" stroke="#7f5539" stroke-width="2"/></svg>`,
  avocado: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M32 7c8 0 15 12 15 23 0 8-7 13-15 13s-15-5-15-13c0-11 7-23 15-23z" fill="#2d6a4f" stroke="#1b4332" stroke-width="2.5"/><path d="M32 11c6 0 11 10 11 19 0 6-5 10-11 10s-11-4-11-10c0-9 5-19 11-19z" fill="#b5e48c"/><circle cx="32" cy="30" r="6" fill="#7f4f24" stroke="#432818" stroke-width="2"/></svg>`,
  brioche_bun: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M14 29c0-11 8-17 18-17s18 6 18 17z" fill="#e09f3e" stroke="#5c3a21" stroke-width="2.5"/><rect x="13" y="29" width="38" height="8" rx="4" fill="#f4d58d" stroke="#5c3a21" stroke-width="2.5"/><circle cx="26" cy="19" r="1.2" fill="#fff3b0"/><circle cx="34" cy="17" r="1.2" fill="#fff3b0"/><circle cx="39" cy="21" r="1.2" fill="#fff3b0"/></svg>`,
  raw_steak: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M12 24c0-10 11-14 23-13 12 1 18 6 17 15-1 9-10 13-22 13-11 0-18-5-18-15z" fill="#c1121f" stroke="#590d22" stroke-width="2.5"/><path d="M16 24c3-5 12-7 21-6m-14 11c6 2 14 1 19-3" fill="none" stroke="#fff0f3" stroke-width="2.5" stroke-linecap="round"/><circle cx="40" cy="24" r="3.5" fill="#fff0f3"/></svg>`,
  raw_salmon: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M12 31c4-12 18-18 36-15 4 1 5 6 2 11-5 8-20 12-34 9-3-1-5-2-4-5z" fill="#f77f00" stroke="#7f2704" stroke-width="2.5"/><path d="M20 23l5 9m4-11l5 10m4-10l4 9" stroke="#ffedd8" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  raw_chicken: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M15 28c2-10 13-15 24-12 9 2 13 9 10 16-3 6-13 8-23 6-7-1-12-4-11-10z" fill="#f4acb7" stroke="#6d3b47" stroke-width="2.5"/><path d="M23 23c5-2 11-1 15 2" fill="none" stroke="#ffe5ec" stroke-width="2" stroke-linecap="round"/></svg>`,
  raw_beef_patty: `<svg viewBox="0 0 64 48" class="food-svg"><rect x="11" y="11" width="42" height="28" rx="6" fill="#2b2d42" stroke="#111" stroke-width="2"/><ellipse cx="24" cy="25" rx="9" ry="7" fill="#a4161a" stroke="#590d22" stroke-width="1.8"/><ellipse cx="40" cy="25" rx="9" ry="7" fill="#ba181b" stroke="#590d22" stroke-width="1.8"/></svg>`,
  raw_bacon: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M12 18c8-4 14 4 22 0s14-4 18 0v6c-6-4-12 4-18 0s-14-4-22 0z" fill="#d62828" stroke="#590d22" stroke-width="2"/><path d="M12 28c8-4 14 4 22 0s14-4 18 0v6c-6-4-12 4-18 0s-14-4-22 0z" fill="#e63946" stroke="#590d22" stroke-width="2"/><path d="M14 21c7-3 13 3 20 0s12-3 16 0" fill="none" stroke="#ffccd5" stroke-width="1.8"/></svg>`,
  garlic_butter: `<svg viewBox="0 0 64 48" class="food-svg"><rect x="16" y="21" width="32" height="17" rx="3" fill="#f8f9fa" stroke="#495057" stroke-width="2.2"/><path d="M20 21v-7h24v7" fill="#ffd166" stroke="#7f5539" stroke-width="2.2"/><circle cx="29" cy="17" r="1.5" fill="#2d6a4f"/><circle cx="35" cy="18" r="1.5" fill="#2d6a4f"/></svg>`,
  cheddar_cheese: `<svg viewBox="0 0 64 48" class="food-svg"><path d="M13 33L38 13l13 20z" fill="#ffb703" stroke="#7f4f24" stroke-width="2.5" stroke-linejoin="round"/><rect x="13" y="33" width="38" height="7" fill="#fb8500" stroke="#7f4f24" stroke-width="2.2"/><circle cx="31" cy="27" r="2.5" fill="#e07a5f"/><circle cx="40" cy="29" r="2" fill="#e07a5f"/></svg>`,
  eggs: `<svg viewBox="0 0 64 48" class="food-svg"><rect x="11" y="24" width="42" height="14" rx="4" fill="#d4a373" stroke="#5c3a21" stroke-width="2.2"/><ellipse cx="21" cy="21" rx="6" ry="8" fill="#faedcd" stroke="#5c3a21" stroke-width="2"/><ellipse cx="32" cy="21" rx="6" ry="8" fill="#fefae0" stroke="#5c3a21" stroke-width="2"/><ellipse cx="43" cy="21" rx="6" ry="8" fill="#faedcd" stroke="#5c3a21" stroke-width="2"/></svg>`
};

/* Full stocked catalog for the Pantry & Refrigerator shelves */
const INGREDIENT_CATALOG = {
  // --- PANTRY ITEMS (Produce crates, grains, bread, dry goods) ---
  potatoes: { id: "potatoes", name: "Baby Potatoes", icon: "🥔", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: true, cookStyle: "stir", cookware: "pot" },
  asparagus: { id: "asparagus", name: "Fresh Asparagus", icon: "🥦", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: true, cookStyle: "stir", cookware: "pot" },
  tomatoes: { id: "tomatoes", name: "Vine Tomatoes", icon: "🍅", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: false },
  jasmine_rice: { id: "jasmine_rice", name: "Jasmine Rice", icon: "🍚", category: "pantry", isRawProtein: false, needsWash: false, needsChop: false, needsCook: true, cookStyle: "stir", cookware: "pot" },
  romaine: { id: "romaine", name: "Romaine Lettuce", icon: "🥬", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: false },
  lemon: { id: "lemon", name: "Fresh Lemon", icon: "🍋", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: false },
  avocado: { id: "avocado", name: "Ripe Avocado", icon: "🥑", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: false },
  brioche_bun: { id: "brioche_bun", name: "Brioche Buns", icon: "🍔", category: "pantry", isRawProtein: false, needsWash: false, needsChop: false, needsCook: false },

  // --- FRIDGE ITEMS (Raw proteins, dairy, eggs, cold items) ---
  raw_steak: { id: "raw_steak", name: "Raw Sirloin Steak", icon: "🥩", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true, cookStyle: "flip", cookware: "pan" },
  raw_salmon: { id: "raw_salmon", name: "Raw Salmon Fillet", icon: "🐟", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true, cookStyle: "flip", cookware: "pan" },
  raw_chicken: { id: "raw_chicken", name: "Raw Chicken Breast", icon: "🍗", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true, cookStyle: "flip", cookware: "pan" },
  raw_beef_patty: { id: "raw_beef_patty", name: "Raw Beef Patty", icon: "🍖", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true, cookStyle: "flip", cookware: "pan" },
  raw_bacon: { id: "raw_bacon", name: "Raw Bacon Strips", icon: "🥓", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true, cookStyle: "flip", cookware: "pan" },
  garlic_butter: { id: "garlic_butter", name: "Herb Butter", icon: "🧈", category: "fridge", isRawProtein: false, needsWash: false, needsChop: false, needsCook: false },
  cheddar_cheese: { id: "cheddar_cheese", name: "Cheddar Cheese", icon: "🧀", category: "fridge", isRawProtein: false, needsWash: false, needsChop: false, needsCook: false },
  eggs: { id: "eggs", name: "Farm Eggs", icon: "🥚", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true, cookStyle: "flip", cookware: "pan" }
};

/* Base recipes + possible customer substitutions */
const BASE_RECIPES = [
  {
    id: "steak_asparagus",
    baseName: "Steak & Asparagus",
    difficulty: "Classic",
    recommendedTime: 125,
    description: "Seared sirloin steak paired with crisp, garlic-roasted greens.",
    baseIngredients: [
      { catalogId: "raw_steak", plateZone: "left" },
      { catalogId: "asparagus", plateZone: "right" },
      { catalogId: "garlic_butter", plateZone: "top" }
    ],
    substitutions: [
      {
        swapOutId: "asparagus",
        swapInId: "potatoes",
        newName: "Steak & Potatoes (Customer Swap!)",
        customerNote: "Customer Request: \"Can I swap the Asparagus for Baby Potatoes instead?\""
      },
      {
        swapOutId: "garlic_butter",
        swapInId: "tomatoes",
        newName: "Steak & Asparagus + Tomatoes",
        customerNote: "Customer Request: \"No Herb Butter please—add fresh Vine Tomatoes on top!\""
      }
    ]
  },
  {
    id: "salmon_potatoes",
    baseName: "Salmon & Potatoes",
    difficulty: "Medium",
    recommendedTime: 140,
    description: "Pan-seared Atlantic salmon fillet with golden diced sides.",
    baseIngredients: [
      { catalogId: "raw_salmon", plateZone: "left" },
      { catalogId: "potatoes", plateZone: "right" },
      { catalogId: "lemon", plateZone: "top" }
    ],
    substitutions: [
      {
        swapOutId: "potatoes",
        swapInId: "jasmine_rice",
        newName: "Salmon & Rice (Customer Swap!)",
        customerNote: "Customer Request: \"Please swap Baby Potatoes for steamed Jasmine Rice!\""
      },
      {
        swapOutId: "lemon",
        swapInId: "avocado",
        newName: "Salmon, Potatoes & Avocado",
        customerNote: "Customer Request: \"Swap the Lemon garnish for sliced Ripe Avocado!\""
      }
    ]
  },
  {
    id: "chicken_rice",
    baseName: "Grilled Chicken & Rice",
    difficulty: "Starter",
    recommendedTime: 115,
    description: "Juicy grilled chicken breast served over fluffy steamed rice.",
    baseIngredients: [
      { catalogId: "raw_chicken", plateZone: "left" },
      { catalogId: "jasmine_rice", plateZone: "right" },
      { catalogId: "romaine", plateZone: "top" }
    ],
    substitutions: [
      {
        swapOutId: "jasmine_rice",
        swapInId: "asparagus",
        newName: "Chicken & Asparagus (Low-Carb Swap!)",
        customerNote: "Customer Request: \"No rice today—swap Jasmine Rice for Fresh Asparagus!\""
      }
    ]
  },
  {
    id: "cheeseburger",
    baseName: "Classic Cheeseburger",
    difficulty: "Classic",
    recommendedTime: 130,
    description: "Seared beef patty on a toasted brioche bun with melty cheddar.",
    baseIngredients: [
      { catalogId: "raw_beef_patty", plateZone: "left" },
      { catalogId: "brioche_bun", plateZone: "right" },
      { catalogId: "cheddar_cheese", plateZone: "top" }
    ],
    substitutions: [
      {
        swapOutId: "cheddar_cheese",
        swapInId: "avocado",
        newName: "Avocado Burger (Dairy-Free Swap!)",
        customerNote: "Customer Request: \"No Cheddar Cheese—top it with Ripe Avocado instead!\""
      },
      {
        swapOutId: "cheddar_cheese",
        swapInId: "tomatoes",
        newName: "Tomato Burger (No Cheese!)",
        customerNote: "Customer Request: \"Hold the cheese and give me fresh Vine Tomatoes!\""
      }
    ]
  }
];