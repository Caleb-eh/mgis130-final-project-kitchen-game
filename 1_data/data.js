/* ==========================================================================
   Kitchen Safety & Culinary Simulator - Data Layer (data.js)
   Contains kitchen stations, recipes, ingredients, and safety rules.
   ========================================================================== */

const KITCHEN_STATIONS = [
  {
    id: "fridge",
    name: "Fridge & Pantry",
    icon: "🧊",
    x: 40,
    y: 35,
    width: 140,
    height: 75,
    color: "#38bdf8",
    borderColor: "#0284c7",
    description: "Grab raw ingredients like chicken, lettuce, and buns."
  },
  {
    id: "sink",
    name: "Hand & Dish Sink",
    icon: "🚰",
    x: 230,
    y: 35,
    width: 140,
    height: 75,
    color: "#60a5fa",
    borderColor: "#1d4ed8",
    description: "Wash hands with soap and clean dirty cutting boards."
  },
  {
    id: "prep",
    name: "Prep Counter",
    icon: "🔪",
    x: 420,
    y: 35,
    width: 160,
    height: 75,
    color: "#fbbf24",
    borderColor: "#b45309",
    description: "Chop veggies safely using the claw grip."
  },
  {
    id: "stove",
    name: "Stove & Oven",
    icon: "🍳",
    x: 620,
    y: 35,
    width: 140,
    height: 75,
    color: "#f87171",
    borderColor: "#b91c1c",
    description: "Cook food to safe temperatures and watch for smoke!"
  },
  {
    id: "safety",
    name: "Safety Station",
    icon: "🧯",
    x: 40,
    y: 385,
    width: 170,
    height: 75,
    color: "#fb923c",
    borderColor: "#c2410c",
    description: "Equip Oven Mitts, Fire Extinguisher, or First-Aid Kit."
  },
  {
    id: "plating",
    name: "Plating Window",
    icon: "🍽️",
    x: 590,
    y: 385,
    width: 170,
    height: 75,
    color: "#4ade80",
    borderColor: "#15803d",
    description: "Assemble and serve your completed dish."
  }
];

const SAFETY_RULES = {
  NO_HANDWASH: {
    penalty: 15,
    message: "Safety Alert: Wash your hands after touching raw chicken before handling fresh food!"
  },
  DIRTY_BOARD: {
    penalty: 15,
    message: "Safety Alert: Clean the cutting board after raw meat before chopping produce!"
  },
  NO_OVEN_MITTS: {
    penalty: 10,
    message: "Ouch! Always equip Oven Mitts at the Safety Station before touching hot pans!"
  },
  WATER_ON_GREASE_FIRE: {
    penalty: 35,
    message: "DANGER! Never throw water on a grease fire! Use a Pan Lid, Baking Soda, or Extinguisher."
  },
  UNDERCOOKED_MEAT: {
    penalty: 20,
    message: "Health Hazard: Chicken must reach 165°F (74°C) on the meat thermometer before serving!"
  }
};

const RECIPES = [
  {
    id: "chicken_sandwich",
    name: "Grilled Chicken Sandwich",
    difficulty: "Starter",
    timeLimit: 180,
    ingredients: [
      { id: "raw_chicken", name: "Raw Chicken", icon: "🍗", state: "raw", isRawMeat: true },
      { id: "lettuce", name: "Fresh Lettuce", icon: "🥬", state: "whole", isRawMeat: false },
      { id: "bun", name: "Toasted Bun", icon: "🍔", state: "ready", isRawMeat: false }
    ],
    steps: [
      "Grab Raw Chicken from the Fridge",
      "Cook Chicken to 165°F at the Stove (use Oven Mitts!)",
      "Wash hands at the Sink, then chop Lettuce at Prep",
      "Serve at the Plating Window"
    ]
  }
];