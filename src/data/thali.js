// A home-style vegetarian thali, balanced the way a coach would: half the
// usual rice and one roti, with thicker dal, extra paneer, hung curd and
// sprouts for protein. About 740 kcal and 42 g protein (a typical thali is
// nearer 930 kcal and 35 g). Values are rounded estimates for common home
// portions (Indian food-composition tables), shown as "about".
export const THALI = [
  { id: "dal", name: "Dal tadka", portion: "1 katori, less ghee", kcal: 150, protein: 9 },
  { id: "sabzi", name: "Palak paneer", portion: "1 katori, extra paneer", kcal: 240, protein: 16 },
  { id: "raita", name: "Hung curd raita", portion: "1 katori", kcal: 90, protein: 8 },
  { id: "rice", name: "Steamed rice", portion: "½ katori", kcal: 95, protein: 2 },
  { id: "roti", name: "Roti", portion: "1 medium", kcal: 120, protein: 4 },
  { id: "salad", name: "Sprout salad", portion: "1 small plate", kcal: 45, protein: 3 },
];

export const THALI_TOTAL = THALI.reduce(
  (t, d) => ({ kcal: t.kcal + d.kcal, protein: t.protein + d.protein }),
  { kcal: 0, protein: 0 },
);
