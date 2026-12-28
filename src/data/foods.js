// What's in the food: protein (g) and energy (kcal) per 100 g, as bought, raw
// and edible part only. The protein calculator, the recipes and the goal pages
// all read from here, so the numbers agree everywhere.
//
// Source: Indian Food Composition Tables 2017, National Institute of Nutrition
// (table 1; energy converted from kJ). `code` is the food's row in that book.
// A few foods aren't in it: those say where the number comes from instead.
const F = (name, p, k, code, more) => ({ name, p, k, code, ...more });

export const FOODS = {
  // grains
  rice: F("Rice", 7.94, 356, "A015"),
  atta: F("Whole wheat atta", 10.57, 320, "A019"),
  bajra: F("Bajra", 10.96, 348, "A003"),
  jowar: F("Jowar", 9.97, 334, "A005"),
  ragi: F("Ragi", 7.16, 321, "A010"),
  poha: F("Poha (rice flakes)", 7.44, 354, "A011"),
  sooji: F("Sooji", 11.38, 334, "A022"),
  oats: F("Rolled oats", 13, 380, "typical pack label"),
  bread: F("Brown bread", 9, 245, "typical pack label"),
  // dals and legumes, dry
  "chana-dal": F("Chana dal or besan", 21.55, 329, "B001"),
  chana: F("Whole chana", 18.77, 287, "B002"),
  "urad-dal": F("Urad dal", 23.06, 324, "B003"),
  "moong-dal": F("Yellow moong dal", 23.88, 326, "B010"),
  moong: F("Whole moong", 22.53, 294, "B011"),
  "masoor-dal": F("Masoor dal", 24.35, 322, "B013"),
  rajma: F("Rajma", 19.91, 299, "B020"),
  "toor-dal": F("Toor dal", 21.7, 331, "B021"),
  soybean: F("Soybean", 37.8, 377, "B025"),
  soya: F("Soya chunks", 52, 345, "typical pack label"),
  tofu: F("Tofu, firm", 12, 120, "typical pack label"),
  "soy-milk": F("Soy milk, unsweetened", 3, 40, "typical pack label"),
  sattu: F("Sattu", 22, 390, "typical pack label"),
  "roasted-chana": F("Roasted chana", 21, 370, "typical pack label"),
  // dairy and eggs
  "milk-toned": F("Toned milk", 3.1, 58, "typical pack label"),
  "milk-cow": F("Cow's milk", 3.26, 73, "L002"),
  "milk-buffalo": F("Buffalo milk", 3.68, 107, "L001"),
  curd: F("Curd", 3.3, 73, "same as the cow's milk it's set from, L002"),
  "hung-curd": F("Hung curd", 8, 130, "typical, curd strained to under half"),
  paneer: F("Paneer", 18.86, 305, "L003"),
  egg: F("Egg, boiled", 13.43, 148, "M004"),
  // meat and fish, raw
  "chicken-breast": F("Chicken breast, skinless", 21.81, 168, "N003"),
  "chicken-thigh": F("Chicken thigh, skinless", 18.18, 200, "N002"),
  mutton: F("Goat leg", 22.07, 160, "O003"),
  rohu: F("Rohu", 19.71, 102, "S006"),
  prawns: F("Prawns", 19.24, 91, "S008"),
  // vegetables and fruit
  onion: F("Onion", 1.5, 48, "G017"),
  tomato: F("Tomato", 0.76, 19, "D075"),
  spinach: F("Spinach", 2.14, 24, "C033"),
  methi: F("Methi leaves", 3.68, 34, "C020"),
  potato: F("Potato", 1.54, 70, "F006"),
  carrot: F("Carrot", 0.95, 33, "F002"),
  capsicum: F("Capsicum", 1.11, 16, "D033"),
  cabbage: F("Cabbage", 1.36, 22, "C015"),
  cauliflower: F("Cauliflower", 2.15, 23, "D036"),
  cucumber: F("Cucumber", 0.71, 20, "D043"),
  beans: F("French beans", 2.49, 24, "D049"),
  lauki: F("Lauki", 0.53, 11, "D007"),
  peas: F("Green peas", 7.25, 81, "D061"),
  mushroom: F("Button mushroom", 3.68, 27, "J001"),
  ginger: F("Ginger", 2.22, 55, "G014"),
  garlic: F("Garlic", 6.92, 124, "G011"),
  coriander: F("Coriander leaves", 3.52, 31, "G009"),
  lemon: F("Lemon juice", 0.41, 37, "E033"),
  banana: F("Banana", 1.23, 105, "E012"),
  papaya: F("Papaya", 0.42, 24, "E049"),
  apple: F("Apple", 0.29, 62, "E001"),
  dates: F("Dates, dry", 2.45, 320, "E017"),
  // nuts, seeds and fats
  peanuts: F("Peanuts", 23.65, 520, "H012"),
  almonds: F("Almonds", 18.41, 609, "H001"),
  cashews: F("Cashews", 18.78, 583, "H005"),
  walnuts: F("Walnuts", 14.92, 671, "H021"),
  til: F("Til (sesame)", 21.7, 520, "H011"),
  flax: F("Flax seeds", 18.55, 444, "H014"),
  coconut: F("Coconut, fresh", 3.84, 409, "H007"),
  oil: F("Oil", 0, 900, "all fat, 9 kcal a gram"),
  ghee: F("Ghee", 0, 900, "all fat, 9 kcal a gram"),
  jaggery: F("Jaggery", 1.85, 354, "I001"),
  whey: F("Whey powder", 75, 390, "typical pack label"),
};

/** Protein and energy of a mix: [["moong-dal", 30], ["oil", 5]] in raw grams. */
export function nutrition(mix) {
  let p = 0;
  let k = 0;
  for (const [id, g] of mix) {
    const f = FOODS[id];
    if (!f) throw new Error(`Unknown food "${id}"`);
    p += (f.p * g) / 100;
    k += (f.k * g) / 100;
  }
  return { protein: p, kcal: k };
}
