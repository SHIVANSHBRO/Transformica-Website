// A typical home-style vegetarian thali. Values are rounded estimates for
// common home portions (Indian food-composition tables), shown as "about".
export const THALI = [
  { id: "dal", name: "Dal tadka", portion: "1 katori", kcal: 160, protein: 8 },
  { id: "sabzi", name: "Palak paneer", portion: "1 katori", kcal: 230, protein: 11 },
  { id: "raita", name: "Cucumber raita", portion: "1 katori", kcal: 80, protein: 4 },
  { id: "rice", name: "Steamed rice", portion: "1 katori", kcal: 190, protein: 4 },
  { id: "roti", name: "Roti", portion: "2 medium", kcal: 240, protein: 7 },
  { id: "salad", name: "Salad", portion: "1 small plate", kcal: 30, protein: 1 },
];

export const THALI_TOTAL = THALI.reduce(
  (t, d) => ({ kcal: t.kcal + d.kcal, protein: t.protein + d.protein }),
  { kcal: 0, protein: 0 },
);
