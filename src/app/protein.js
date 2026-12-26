// The shop's protein check: how close everyday food gets you, before any whey.
// Grams of protein are typical values for cooked Indian portions (IFCT 2017
// and USDA, rounded). The target is 1.4 g per kg of body weight, the lower end
// of the 1.4 to 2.0 g range the International Society of Sports Nutrition gives
// for people who train.
export const PER_KG = 1.4;
export const SCOOP = 24; // a typical scoop of whey

export const FOODS = [
  { id: "dal", name: "Dal, 1 katori", g: 7, color: "#E9A72E" },
  { id: "roti", name: "Roti, 2", g: 6, color: "#C98F56" },
  { id: "paneer", name: "Paneer, 100 g", g: 18, color: "#F6EFDD" },
  { id: "eggs", name: "Eggs, 2", g: 12, color: "#FFC94D" },
  { id: "curd", name: "Curd, 1 katori", g: 5, color: "#DDE6FF" },
  { id: "chicken", name: "Chicken, 100 g", g: 27, color: "#E08A5B" },
  { id: "soya", name: "Soya chunks, 30 g", g: 15, color: "#A9764A" },
  { id: "milk", name: "Milk, 1 glass", g: 8, color: "#FFFFFF" },
];

export function proteinCheck(kg, counts) {
  const target = Math.round(kg * PER_KG);
  const have = FOODS.reduce((n, f) => n + f.g * (counts[f.id] ?? 0), 0);
  const gap = Math.max(0, target - have);
  return { target, have, gap, scoops: gap / SCOOP };
}
