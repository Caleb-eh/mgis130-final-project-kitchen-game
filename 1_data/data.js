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
    description: "Equip oven mitts, cook food to safe temps, and watch the heat!"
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
  },
  WRONG_INGREDIENT: {
    penalty: 5,
    message: "Order Check: That item isn't on this ticket! Put only the required items in your basket."
  }
};

/* Full stocked catalog for the Pantry & Refrigerator shelves */
const INGREDIENT_CATALOG = {
  // --- PANTRY ITEMS (Produce crates, grains, bread, dry goods) ---
  potatoes: { id: "potatoes", name: "Baby Potatoes", icon: "🥔", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: true },
  asparagus: { id: "asparagus", name: "Fresh Asparagus", icon: "🥦", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: true },
  tomatoes: { id: "tomatoes", name: "Vine Tomatoes", icon: "🍅", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: false },
  jasmine_rice: { id: "jasmine_rice", name: "Jasmine Rice", icon: "🍚", category: "pantry", isRawProtein: false, needsWash: false, needsChop: false, needsCook: true },
  romaine: { id: "romaine", name: "Romaine Lettuce", icon: "🥬", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: false },
  lemon: { id: "lemon", name: "Fresh Lemon", icon: "🍋", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: false },
  avocado: { id: "avocado", name: "Ripe Avocado", icon: "🥑", category: "pantry", isRawProtein: false, needsWash: true, needsChop: true, needsCook: false },
  brioche_bun: { id: "brioche_bun", name: "Brioche Buns", icon: "🍔", category: "pantry", isRawProtein: false, needsWash: false, needsChop: false, needsCook: false },

  // --- FRIDGE ITEMS (Raw proteins, dairy, eggs, cold items) ---
  raw_steak: { id: "raw_steak", name: "Raw Sirloin Steak", icon: "🥩", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true },
  raw_salmon: { id: "raw_salmon", name: "Raw Salmon Fillet", icon: "🐟", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true },
  raw_chicken: { id: "raw_chicken", name: "Raw Chicken Breast", icon: "🍗", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true },
  raw_beef_patty: { id: "raw_beef_patty", name: "Raw Beef Patty", icon: "🍖", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true },
  raw_bacon: { id: "raw_bacon", name: "Raw Bacon Strips", icon: "🥓", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true },
  garlic_butter: { id: "garlic_butter", name: "Herb Butter", icon: "🧈", category: "fridge", isRawProtein: false, needsWash: false, needsChop: false, needsCook: false },
  cheddar_cheese: { id: "cheddar_cheese", name: "Cheddar Cheese", icon: "🧀", category: "fridge", isRawProtein: false, needsWash: false, needsChop: false, needsCook: false },
  eggs: { id: "eggs", name: "Farm Eggs", icon: "🥚", category: "fridge", isRawProtein: true, needsWash: false, needsChop: false, needsCook: true }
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