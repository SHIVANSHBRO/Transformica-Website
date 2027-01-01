// The ready-made lists of recipes at /recipes/<name>. Their titles for search
// results are in src/lib/routes.js (RECIPE_LISTS); here is what goes on each
// one and what it says. Every number in the words comes from the recipes.
//   test    which dishes belong
//   pic     the picture on its tile: public/recipes/art/<pic>.webp
//   notes   short answers under the dishes
//   also    the lists to go to next
//   goal    the page of the site that carries on from here
const veg = (r) => r.diet === "veg" || r.diet === "vegan";
const meal = (id, grams) => (r) => r.meals.includes(id) && r.per.protein >= grams;
const made = (id, grams = 0) => (r) => r.made === id && r.per.protein >= grams;
const total = (list, k) => list.reduce((s, r) => s + r.per[k], 0);

const LISTS = {
  "high-protein-breakfast": {
    name: "High-protein breakfasts",
    pic: "moong-dal-chilla-with-paneer",
    test: meal("breakfast", 18),
    title: "High-protein Indian breakfasts",
    lede: ({ n, quick }) => `${n} breakfasts with 18 g of protein or more, veg and egg. ${quick} of them are on the plate in 15 minutes or less.`,
    notes: () => [
      ["How much protein should breakfast have?", "Aim for 20 to 30 g. Most home breakfasts stop far short: a plate of poha with peanuts has about 6 g and two plain parathas about 10 g, so the whole day's protein is left for dinner."],
      ["Don't want to give up poha or idli?", "Then add to it. 50 g of paneer brings 9 g, two eggs bring 13 g, a katori of curd 4 g and a scoop of whey about 22 g."],
      ["No time in the morning?", "A smoothie takes 3 minutes and egg bhurji takes 8. For chilla, soak the dal at night and grind it while the chai boils."],
    ],
    also: ["high-protein-snacks", "egg", "paneer", "high-protein-vegetarian"],
    goal: "protein-calculator",
  },
  "high-protein-lunch": {
    name: "High-protein lunches",
    pic: "rajma-bowl",
    test: meal("lunch", 20),
    title: "High-protein Indian lunches",
    lede: ({ n, tiffin }) => `${n} lunches with 20 g of protein or more, from rajma bowls to chicken curry. ${tiffin} of them travel well in a tiffin.`,
    notes: () => [
      ["What goes in a tiffin?", "Wraps, dry sabzis and keema travel best, because they don't leak and still taste right cold. Pack curd and salad in a box of their own."],
      ["How much roti or rice?", "A medium roti has about 95 calories and a katori of cooked rice about 140. Take one or two, and let the dal, paneer, soya or chicken fill you up."],
      ["Why protein at lunch?", "It keeps you full, which makes the 5 pm samosa easier to leave alone. 25 to 35 g is a good lunch for most adults."],
    ],
    also: ["high-protein-dinner", "dal-and-chana", "chicken", "low-calorie"],
    goal: "busy-professionals",
  },
  "high-protein-dinner": {
    name: "High-protein dinners",
    pic: "palak-paneer",
    test: meal("dinner", 20),
    title: "High-protein Indian dinners",
    lede: ({ n, quick, vegs }) => `${n} dinners with 20 g of protein or more. ${vegs} are vegetarian, and ${quick} take 15 minutes or less.`,
    notes: () => [
      ["What makes a good dinner for weight loss?", "Fill half the plate with sabzi or salad and a quarter with protein, then add a small helping of roti or rice. What you eat over the whole day matters more than the hour you eat dinner."],
      ["Home late, and too tired to cook?", "Egg bhurji, paneer bhurji and a dosa from ready batter all take 10 minutes or less. Keep boiled chana and hung curd in the fridge for the nights when even that is too much."],
      ["Cooking once for two days?", "Curries, dal and keema taste better the next day. Put them in the fridge within two hours and finish them in two days."],
    ],
    also: ["high-protein-lunch", "low-calorie", "chicken", "soya"],
    goal: "protein-calculator",
  },
  "high-protein-snacks": {
    name: "High-protein snacks",
    pic: "tawa-paneer-tikka",
    test: meal("snack", 14),
    title: "High-protein Indian snacks",
    lede: ({ n, light }) => `${n} snacks with 14 g of protein or more, for the 5 pm hunger. ${light} of them have 300 calories or fewer.`,
    notes: () => [
      ["Nothing cooked, and hungry now?", "A handful of roasted chana has about 6 g of protein, two boiled eggs 13 g, and 50 g of paneer with chaat masala 9 g. Biscuits and namkeen give you the calories with hardly any protein."],
      ["How big should a snack be?", "150 to 250 calories fits most weight-loss days. The bigger plates here, above 350, work better as a light dinner."],
      ["Going to the gym in the evening?", "Eat something with protein and a little carbohydrate an hour or two before, such as chana chaat, a chilla or a smoothie."],
    ],
    also: ["high-protein-breakfast", "low-calorie", "paneer", "egg"],
    goal: "protein-calculator",
  },
  "high-protein-vegetarian": {
    name: "High-protein vegetarian",
    pic: "soya-keema-matar",
    test: (r) => veg(r) && r.per.protein >= 18,
    title: "High-protein vegetarian Indian recipes",
    lede: ({ n, top }) => `${n} vegetarian dishes with 18 g of protein or more. ${top.title} leads with ${top.per.protein} g.`,
    notes: (by) => {
      const day = ["besan-chilla-hung-curd", "soya-keema-matar", "chana-chaat", "paneer-bhurji"].map(by);
      return [
        ["Which vegetarian food has the most protein?", "Soya chunks, with 52 g in 100 g before soaking. Peanuts and dals have 20 to 25 g, paneer 19 g, tofu 12 g and curd about 3 g."],
        ["Can you reach your target without eggs or whey?", `Yes. ${day[0].title}, ${day[1].title.toLowerCase()}, ${day[2].title.toLowerCase()} and ${day[3].title.toLowerCase()} add up to ${total(day, "protein")} g of protein in about ${total(day, "kcal").toLocaleString("en-IN")} calories, before any roti or rice.`],
        ["Do dal and rice have to be in the same meal?", "No. Dal has the lysine that rice and roti are short of, so the two complete each other, but eating both at some point in the day is enough."],
      ];
    },
    also: ["soya", "paneer", "dal-and-chana", "jain"],
    goal: "building-muscle",
  },
  "low-calorie": {
    name: "Low-calorie, for weight loss",
    pic: "chicken-tikka-salad-bowl",
    test: (r) => r.per.kcal <= 350 && r.per.protein >= 18,
    title: "Low-calorie Indian recipes for weight loss",
    lede: ({ n, vegs }) => `${n} dishes with 350 calories or fewer and at least 18 g of protein, so they fill you up. ${vegs} are vegetarian.`,
    notes: () => [
      ["Why count protein as well as calories?", "Because a 300-calorie plate of poha and a 300-calorie plate of soya keema don't leave you equally hungry. Protein keeps you full for longer and protects your muscle while you lose weight."],
      ["Where do the calories hide?", "In the oil. One tablespoon is about 120 calories, more than a roti. Measure it with a spoon instead of pouring, and most curries lose 100 to 200 calories without tasting different."],
      ["How low is too low?", "Going under 1,000 calories a day isn't safe to do alone, and most people lose weight well on far more than that. A coach can work out your number."],
    ],
    also: ["high-protein-dinner", "high-protein-snacks", "chicken", "pcos"],
    goal: "protein-calculator",
  },
  pcos: {
    name: "For PCOS and PCOD",
    pic: "chana-chaat",
    test: (r) => r.goodFor.includes("pcos"),
    title: "Indian recipes that suit PCOS and PCOD",
    lede: ({ n, vegs, quick }) => `${n} dishes with more protein and fibre and little sugar or maida. ${vegs} are vegetarian, and ${quick} take 15 minutes or less.`,
    notes: () => [
      ["What makes a dish suit PCOS?", "Protein and fibre slow down how fast sugar reaches your blood, so insulin rises less. That's why these dishes lean on dal, chana, paneer, eggs, fish and vegetables."],
      ["Are rice, roti and milk banned?", "No. The international PCOS guideline bans no food, and no single diet has beaten the others. Keep rice or roti to one helping and eat it with dal, sabzi and something with protein."],
      ["Can food cure PCOS?", "No food does that. Eating this way, strength training and losing even a little weight can make periods more regular and cravings quieter."],
    ],
    also: ["low-calorie", "high-protein-breakfast", "dal-and-chana", "high-protein-vegetarian"],
    goal: "pcos",
  },
  paneer: {
    name: "Paneer",
    pic: "pantry-paneer",
    test: made("paneer"),
    title: "High-protein paneer recipes",
    lede: ({ n, least, top }) => `${n} paneer dishes with ${least} to ${top.per.protein} g of protein a serving, and the calories worked out for each.`,
    notes: () => [
      ["How much protein is in paneer?", "About 19 g in 100 g, with 305 calories. 50 g, which is about four cubes, has 9 g."],
      ["Is paneer good for weight loss?", "Yes, when you weigh it. It has more fat than soya, chicken or egg whites, so 75 to 100 g is a sensible amount for one meal. Cook it in a teaspoon of oil, not a ladle."],
      ["How do you keep it soft?", "Take it off the heat within two or three minutes, or soak the cubes in warm salted water for ten minutes before they go in the gravy."],
    ],
    also: ["high-protein-vegetarian", "soya", "high-protein-breakfast", "jain"],
    goal: "protein-calculator",
  },
  chicken: {
    name: "Chicken",
    pic: "pantry-chicken",
    test: made("chicken"),
    title: "High-protein Indian chicken recipes",
    lede: ({ n, top, least }) => `${n} chicken dishes with ${least} to ${top.per.protein} g of protein a serving: curries, tikka, keema, salads and pulao.`,
    notes: () => [
      ["Breast or thigh?", "100 g of raw breast has about 22 g of protein and 168 calories, and thigh about 18 g and 200. Breast gives you more protein for the calories. Thigh stays juicier in a curry. Leave the skin off either."],
      ["How much chicken in a day?", "150 to 200 g raw gives most people 30 to 45 g of protein, which is one good meal's worth. Get the rest from eggs, dal, curd or fish."],
      ["Why is the curry here lighter than usual?", "Curd, tomato and onion make the gravy, and the oil is measured with a spoon. Restaurant versions can carry several spoons of oil and cream in one portion."],
    ],
    also: ["high-protein-dinner", "low-calorie", "egg", "high-protein-lunch"],
    goal: "building-muscle",
  },
  soya: {
    name: "Soya and tofu",
    pic: "pantry-soya",
    test: made("soya"),
    title: "High-protein soya chunk and tofu recipes",
    lede: ({ n, top }) => `${n} dishes made with soya chunks, soya keema or tofu, with up to ${top.per.protein} g of protein a serving. It's the cheapest protein in an Indian kitchen.`,
    notes: () => [
      ["How much protein is in soya chunks?", "52 g in 100 g before soaking, more than any other food in the kitchen. A cooked katori uses about 25 g of dry chunks and gives you 13 g."],
      ["Does soya lower testosterone in men?", "No. Researchers who pooled 41 studies found no change in men's testosterone or oestrogen, whatever the amount or the length of time.", ["Read the study", "https://doi.org/10.1016/j.reprotox.2020.12.019"]],
      ["Taking a thyroid tablet?", "Soya can get in the way of the tablet, so eat it at least four hours later. Lunch or dinner is fine if you take yours in the morning."],
    ],
    also: ["high-protein-vegetarian", "paneer", "high-protein-dinner", "low-calorie"],
    goal: "building-muscle",
  },
  egg: {
    name: "Eggs",
    pic: "pantry-egg",
    test: made("egg"),
    title: "High-protein Indian egg recipes",
    lede: ({ n, quick, top }) => `${n} egg dishes with up to ${top.per.protein} g of protein a serving. ${quick} of them take 15 minutes or less.`,
    notes: () => [
      ["How much protein is in one egg?", "About 6.5 g in a large egg, with around 75 calories. More than half of that protein is in the white."],
      ["Whole eggs or only whites?", "Keep some yolks: they hold most of the vitamins, including B12 and D. When you want more protein for fewer calories, use two whole eggs and add two whites."],
      ["Boiled, bhurji or omelette?", "The egg is the same. The oil is the difference: each teaspoon adds about 45 calories."],
    ],
    also: ["high-protein-breakfast", "chicken", "high-protein-snacks", "low-calorie"],
    goal: "protein-calculator",
  },
  "dal-and-chana": {
    name: "Dal, chana and besan",
    pic: "pantry-dal",
    test: made("dal", 12),
    title: "High-protein dal, chana and besan recipes",
    lede: ({ n, top, quick }) => `${n} dishes made with dal, chana, rajma, moong or besan, with up to ${top.per.protein} g of protein a serving. ${quick} take 15 minutes or less.`,
    notes: () => [
      ["Which dal has the most protein?", "They're close. In 100 g of raw dal, masoor and moong have about 24 g, urad 23 g, toor and chana dal nearly 22 g and rajma 20 g. Pick the one you like and eat more of it."],
      ["How much protein is in a katori of dal?", "6 to 7 g when it's made with 30 g of dal, about the same as one egg. A thin, watery dal can have half of that."],
      ["How do you get more from a dal meal?", "Take two katoris instead of one, add curd or 50 g of paneer, and eat one roti less. Soaking and a pinch of hing make it easier to digest."],
    ],
    also: ["high-protein-vegetarian", "soya", "jain", "pcos"],
    goal: "protein-calculator",
  },
  jain: {
    name: "Jain",
    pic: "methi-besan-chilla",
    test: (r) => !!r.jain && r.per.protein >= 12,
    title: "High-protein Jain recipes",
    lede: ({ n, top }) => `${n} dishes without onion, garlic, potato or other roots, with 12 to ${top.per.protein} g of protein a serving.`,
    notes: () => [
      ["Where does the protein come from?", "Paneer, curd, moong dal, besan, urad dal, peanuts and milk. None of them needs onion or garlic to taste good: hing, jeera, curry leaves and green chilli do that work."],
      ["Eating before sunset?", "Then you have fewer hours to fit your protein in. Put 25 to 30 g into breakfast, lunch and the early dinner, and the day still adds up."],
      ["Is whey Jain?", "Whey comes from milk, so many Jain families are fine with it, but check the packet for flavours and the green mark. It's handy, never necessary."],
    ],
    also: ["high-protein-vegetarian", "paneer", "dal-and-chana", "high-protein-breakfast"],
    goal: "protein-calculator",
  },
};
export const LIST_SLUGS = Object.keys(LISTS);

/** One list: its words, and its dishes with the most protein first. */
export function listOf(slug, recipes) {
  const d = LISTS[slug];
  const list = recipes.filter(d.test).sort((a, b) => b.per.protein - a.per.protein || a.per.kcal - b.per.kcal);
  const many = (f) => list.filter(f).length;
  const facts = { n: list.length, top: list[0], least: list.at(-1)?.per.protein, quick: many((r) => r.minutes <= 15), vegs: many(veg), tiffin: many((r) => r.goodFor.includes("tiffin")), light: many((r) => r.per.kcal <= 300) };
  return { ...d, slug, list, lede: list.length ? d.lede(facts) : "", notes: d.notes((s) => recipes.find((r) => r.slug === s)) };
}
/** Name, picture and number of dishes, for a tile. */
export const tileOf = (slug, recipes) => ({ slug, name: LISTS[slug].name, pic: LISTS[slug].pic, n: recipes.filter(LISTS[slug].test).length });
/** The lists a dish is on. */
export const listsWith = (r) => LIST_SLUGS.filter((s) => LISTS[s].test(r));
