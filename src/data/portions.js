// Indian food in the portions people actually count. Each one is a mix of raw
// ingredients in grams, so its protein and calories come from the national food
// tables in foods.js. Cooked food weighs more only because of the water.
//   is     the strictest diet it fits: vegan, veg, egg or nonveg
//   jain   false when it needs a root vegetable or sprouts
//   quiet  never offered first: only when it suits (soy milk, whey)
//   art    how it's drawn (components/FoodArt.jsx)
import { nutrition } from "./foods.js";

export const GROUPS = [
  { id: "dal", label: "Dal and beans" },
  { id: "grain", label: "Roti, rice, breakfast" },
  { id: "dairy", label: "Milk, curd, paneer" },
  { id: "meat", label: "Eggs, chicken, fish" },
  { id: "more", label: "Soya, nuts, shakes" },
];

const P = (id, group, name, unit, mix, is, art, more) => {
  const n = nutrition(mix);
  return { id, group, name, unit, mix, is, art, protein: n.protein, kcal: n.kcal, ...more };
};

export const PORTIONS = [
  P("dal", "dal", "Dal", "1 katori", [["toor-dal", 30], ["oil", 5]], "vegan", ["bowl", "#E8B93C"], { also: "toor arhar tadka lentil" }),
  P("moong-dal", "dal", "Moong dal", "1 katori", [["moong-dal", 30], ["oil", 5]], "vegan", ["bowl", "#F2D15C"], { also: "lentil yellow" }),
  P("rajma", "dal", "Rajma", "1 katori", [["rajma", 35], ["oil", 6]], "vegan", ["bowl", "#A8452F"], { also: "kidney beans" }),
  P("chole", "dal", "Chole", "1 katori", [["chana", 35], ["oil", 6]], "vegan", ["bowl", "#C07A35"], { also: "chana chickpeas kabuli kala" }),
  P("dal-makhani", "dal", "Dal makhani", "1 katori", [["urad-dal", 28], ["rajma", 5], ["ghee", 8]], "veg", ["bowl", "#6E3B2A"], { also: "black urad" }),
  P("sambar", "dal", "Sambar", "1 katori", [["toor-dal", 18], ["tomato", 30], ["oil", 3]], "vegan", ["bowl", "#D77A2B"]),
  P("kadhi", "dal", "Kadhi", "1 katori", [["curd", 80], ["chana-dal", 12], ["oil", 5]], "veg", ["bowl", "#F0CC57"], { also: "curry besan" }),
  P("sprouts", "dal", "Sprouts chaat", "1 katori", [["moong", 30], ["tomato", 30], ["cucumber", 30]], "vegan", ["bowl", "#9DBF5A"], { jain: false, also: "moong ankurit salad" }),
  P("roasted-chana", "dal", "Roasted chana", "1 handful, 30 g", [["chana", 30]], "vegan", ["nuts", "#C9954D"], { also: "bhuna snack" }),

  P("roti", "grain", "Roti", "1 medium", [["atta", 30]], "vegan", ["roti"], { also: "chapati phulka" }),
  P("rice", "grain", "Rice", "1 katori, cooked", [["rice", 40]], "vegan", ["bowl", "#FBFAF4"], { also: "chawal bhaat" }),
  P("paratha", "grain", "Paratha, plain", "1 medium", [["atta", 45], ["ghee", 7]], "veg", ["roti", "#D69B4A"]),
  P("aloo-paratha", "grain", "Aloo paratha", "1 medium", [["atta", 45], ["potato", 60], ["ghee", 7]], "veg", ["roti", "#D69B4A"], { jain: false }),
  P("missi-roti", "grain", "Missi roti", "1 medium", [["atta", 20], ["chana-dal", 20]], "vegan", ["roti", "#E0AF4A"], { also: "besan" }),
  P("bajra-roti", "grain", "Bajra or jowar roti", "1 medium", [["bajra", 40]], "vegan", ["roti", "#B59C78"], { also: "millet bhakri" }),
  P("khichdi", "grain", "Moong dal khichdi", "1 bowl", [["rice", 35], ["moong-dal", 25], ["ghee", 5]], "veg", ["bowl", "#EFD27A"]),
  P("moong-chilla", "grain", "Moong dal chilla", "1 medium", [["moong-dal", 30], ["oil", 3]], "vegan", ["chilla", "#E3B23C"], { also: "cheela pancake" }),
  P("besan-chilla", "grain", "Besan chilla", "1 medium", [["chana-dal", 30], ["oil", 3]], "vegan", ["chilla", "#E9BE4E"], { also: "cheela pancake" }),
  P("idli", "grain", "Idli", "1 piece", [["rice", 12], ["urad-dal", 4]], "vegan", ["idli"]),
  P("dosa", "grain", "Dosa, plain", "1 medium", [["rice", 27], ["urad-dal", 9], ["oil", 4]], "vegan", ["dosa"]),
  P("poha", "grain", "Poha with peanuts", "1 plate", [["poha", 50], ["peanuts", 10], ["oil", 5]], "vegan", ["plate", "#F2D568"], { also: "flattened rice" }),
  P("upma", "grain", "Upma", "1 plate", [["sooji", 45], ["oil", 6]], "vegan", ["plate", "#F0E3BE"], { also: "rava" }),
  P("oats", "grain", "Oats with milk", "1 bowl", [["oats", 40], ["milk-cow", 200]], "veg", ["bowl", "#E9DCC0"], { also: "porridge daliya" }),
  P("bread", "grain", "Brown bread", "1 slice", [["bread", 28]], "vegan", ["bread"], { also: "toast sandwich" }),

  P("milk", "dairy", "Milk, cow's", "1 glass, 200 ml", [["milk-cow", 206]], "veg", ["glass", "#FFFFFF"], { also: "doodh" }),
  P("curd", "dairy", "Curd", "1 katori", [["curd", 120]], "veg", ["bowl", "#FFFFFF"], { also: "dahi yogurt" }),
  P("hung-curd", "dairy", "Hung curd", "1 katori", [["hung-curd", 100]], "veg", ["bowl", "#FFFDF4"], { also: "greek yogurt thick dahi" }),
  P("paneer", "dairy", "Paneer", "50 g, about 4 cubes", [["paneer", 50]], "veg", ["cubes", "#FFF8E6"], { also: "cottage cheese" }),
  P("palak-paneer", "dairy", "Palak or matar paneer", "1 katori", [["paneer", 60], ["spinach", 80], ["oil", 6]], "veg", ["bowl", "#5E8E45"], { also: "sabzi" }),
  P("chaas", "dairy", "Chaas", "1 glass", [["curd", 70]], "veg", ["glass", "#F6F7EE"], { also: "buttermilk mattha" }),

  P("egg", "meat", "Egg", "1 whole", [["egg", 50]], "egg", ["egg"], { also: "anda boiled omelette bhurji" }),
  P("chicken-curry", "meat", "Chicken curry", "1 katori, 2 to 3 pieces", [["chicken-thigh", 110], ["oil", 6]], "nonveg", ["bowl", "#B4502B", "meat"], { also: "murgh" }),
  P("chicken-breast", "meat", "Chicken breast", "1 palm-size piece", [["chicken-breast", 120], ["oil", 3]], "nonveg", ["leg", "#D08A4A"], { also: "grilled tandoori tikka" }),
  P("fish", "meat", "Fish, rohu", "1 large piece", [["rohu", 100], ["oil", 5]], "nonveg", ["fish"], { also: "machli curry fry" }),
  P("prawns", "meat", "Prawns", "1 katori", [["prawns", 100], ["oil", 5]], "nonveg", ["bowl", "#E58A62", "meat"], { also: "jhinga shrimp" }),
  P("mutton", "meat", "Mutton curry", "1 katori, 3 pieces", [["mutton", 100], ["oil", 6]], "nonveg", ["bowl", "#8A3A26", "meat"], { also: "goat gosht" }),

  P("soya", "more", "Soya chunks", "1 katori, 25 g dry", [["soya", 25], ["oil", 4]], "vegan", ["bowl", "#A9743F", "meat"], { also: "nutri nutrela keema" }),
  P("tofu", "more", "Tofu", "100 g", [["tofu", 100]], "vegan", ["cubes", "#F7F1E2"], { also: "soya paneer" }),
  P("soy-milk", "more", "Soy milk, unsweetened", "1 glass, 200 ml", [["soy-milk", 200]], "vegan", ["glass", "#F5ECD6"], { quiet: true }),
  P("peanuts", "more", "Peanuts", "1 handful, 25 g", [["peanuts", 25]], "vegan", ["nuts", "#C98A55"], { also: "moongfali groundnut butter" }),
  P("almonds", "more", "Almonds", "10 pieces", [["almonds", 12]], "vegan", ["nuts", "#A9622F"], { also: "badam" }),
  P("seeds", "more", "Til or flax seeds", "1 tablespoon", [["flax", 10]], "vegan", ["nuts", "#8A5A33"], { also: "alsi sesame" }),
  P("whey", "more", "Whey protein", "1 scoop, 30 g", [["whey", 30]], "veg", ["scoop"], { quiet: true, also: "shake powder supplement" }),
];
export const PORTION = Object.fromEntries(PORTIONS.map((p) => [p.id, p]));

export const EATS = [
  { id: "veg", label: "Vegetarian" },
  { id: "egg", label: "Veg with eggs" },
  { id: "nonveg", label: "Non-veg" },
  { id: "vegan", label: "Vegan" },
  { id: "jain", label: "Jain" },
];
const FITS = { vegan: ["vegan"], veg: ["vegan", "veg"], jain: ["vegan", "veg"], egg: ["vegan", "veg", "egg"], nonveg: ["vegan", "veg", "egg", "nonveg"] };
export const fits = (p, eats) => FITS[eats].includes(p.is) && (eats !== "jain" || p.jain !== false);
