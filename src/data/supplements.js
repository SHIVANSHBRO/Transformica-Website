// Supplement categories as stored in the products table, with the names and tile
// tints the site shows, and the standard range (also in supabase/02_seed.sql),
// which the shop shows without prices while the products table can't be reached.


export const SUPPLEMENT_CATEGORIES = ["Whey Protein", "Creatine", "Pre Workout", "Multi Vitamins", "Peptides", "Others"];

export const CATEGORY_INFO = {
  "Whey Protein": { label: "Whey protein", tint: "#DDE6FF" },
  Creatine: { label: "Creatine", tint: "#D8F5EA" },
  "Pre Workout": { label: "Pre-workout", tint: "#FCE9D2" },
  "Multi Vitamins": { label: "Multivitamins", tint: "#E6F4D9" },
  Peptides: { label: "Peptides", tint: "#ECE3FF" },
  Others: { label: "Others", tint: "#E4E8F2" },
};

export const categoryLabel = (c) => CATEGORY_INFO[c]?.label ?? c;

export const SEED_PRODUCTS = [
  { id: "whey-001", name: "Gold Standard 100% Whey", brand: "Optimum Nutrition", price: "₹3,299", category: "Whey Protein", tag: "Best Seller", image: null, flavours: ["Double Rich Chocolate", "Vanilla Ice Cream", "Strawberry", "Cookies & Cream"], benefits: ["24g whey protein", "Rapid recovery", "Low sugar", "Trusted formula"] },
  { id: "whey-002", name: "ISO 100 Whey Protein", brand: "Dymatize", price: "₹3,799", category: "Whey Protein", tag: "Premium", image: null, flavours: ["Gourmet Chocolate", "Birthday Cake", "Cinnamon Bun", "Vanilla"], benefits: ["Hydrolyzed whey isolate", "Fast digestion", "0g fat", "Great for cutting"] },
  { id: "whey-003", name: "Whey Protein Plus", brand: "MuscleBlaze", price: "₹2,499", category: "Whey Protein", tag: "Value", image: null, flavours: ["Rich Milk Chocolate", "Mango", "Strawberry", "Café Mocha"], benefits: ["25g protein", "Enhanced BCAAs", "Great taste", "Sustained energy"] },
  { id: "whey-004", name: "Impact Whey Protein", brand: "MyProtein", price: "₹2,199", category: "Whey Protein", tag: "Popular", image: null, flavours: ["Chocolate Smooth", "Banana", "Vanilla", "Salted Caramel", "Cookies & Cream"], benefits: ["20g protein", "30+ flavours", "Low carbs", "Muscle support"] },
  { id: "whey-005", name: "Performance Whey", brand: "Ultimate Nutrition", price: "₹3,199", category: "Whey Protein", tag: "Muscle", image: null, flavours: ["Chocolate Crème", "French Vanilla", "Strawberry"], benefits: ["High protein", "Great mixability", "Muscle recovery", "Low lactose"] },
  { id: "whey-006", name: "Whey Advanced", brand: "Gaspari", price: "₹3,599", category: "Whey Protein", tag: "Strength", image: null, flavours: ["Chocolate", "Vanilla", "Cookies & Cream"], benefits: ["20g protein", "Added amino acids", "Lean gains", "Premium formula"] },
  { id: "creatine-001", name: "Micronized Creatine", brand: "Optimum Nutrition", price: "₹1,199", category: "Creatine", tag: "Strength", image: null, flavours: ["Unflavoured"], benefits: ["5g creatine", "Pure micronized", "Faster uptake", "Improves power"] },
  { id: "creatine-002", name: "Creatine Monohydrate", brand: "Thorne Research", price: "₹1,499", category: "Creatine", tag: "Certified", image: null, flavours: ["Unflavoured"], benefits: ["High purity", "No fillers", "Endurance boost", "Muscle strength"] },
  { id: "creatine-003", name: "Creatine HCL", brand: "MuscleTech", price: "₹1,699", category: "Creatine", tag: "Fast Absorb", image: null, flavours: ["Unflavoured", "Fruit Punch"], benefits: ["Superior solubility", "Less bloat", "Power gains", "Stamina support"] },
  { id: "creatine-004", name: "Creatine Complex", brand: "MyProtein", price: "₹1,399", category: "Creatine", tag: "Combo", image: null, flavours: ["Unflavoured", "Berry Burst", "Lemon"], benefits: ["Loaded with creatine", "Carb recovery", "Supports strength", "Daily formula"] },
  { id: "creatine-005", name: "Peak Creatine", brand: "Cellucor", price: "₹1,599", category: "Creatine", tag: "Elite", image: null, flavours: ["Unflavoured"], benefits: ["2100mg CEE", "Muscle pump", "Fast strength", "Premium delivery"] },
  { id: "creatine-006", name: "Creatine Focus", brand: "Transparent Labs", price: "₹1,799", category: "Creatine", tag: "Pure", image: null, flavours: ["Unflavoured"], benefits: ["100% creatine", "No artificial sweeteners", "Strength support", "Recovery aid"] },
  { id: "pre-001", name: "Pulse Pre-Workout", brand: "Legion Pulse", price: "₹2,499", category: "Pre Workout", tag: "Energy", image: null, flavours: ["Fruit Punch", "Watermelon", "Blue Raspberry", "Tropical Storm"], benefits: ["350mg caffeine", "Beta-alanine", "L-citrulline", "Pump support"] },
  { id: "pre-002", name: "C4 Original", brand: "Cellucor", price: "₹1,899", category: "Pre Workout", tag: "Popular", image: null, flavours: ["Fruit Punch", "Icy Blue Razz", "Pink Lemonade", "Watermelon"], benefits: ["Explosive energy", "Focus blend", "Strength boost", "Improved endurance"] },
  { id: "pre-003", name: "Pre-Kaged", brand: "Kaged", price: "₹2,999", category: "Pre Workout", tag: "Premium", image: null, flavours: ["Fruit Punch", "Berry Blast", "Cherry Bomb"], benefits: ["Clean energy", "Nitric oxide", "Endurance", "Hydration support"] },
  { id: "pre-004", name: "Mr. Hyde", brand: "ProSupps", price: "₹1,699", category: "Pre Workout", tag: "Intense", image: null, flavours: ["Tropical Storm", "Blue Razz Popsicle", "Pixie Dust"], benefits: ["High caffeine", "Extreme energy", "Focus boost", "Strength performance"] },
  { id: "pre-005", name: "Pre-Boost", brand: "Optimum", price: "₹2,299", category: "Pre Workout", tag: "Balance", image: null, flavours: ["Blueberry Lemonade", "Fruit Punch", "Sour Apple"], benefits: ["Nootropic blend", "Pump enhancers", "Endurance support", "Great taste"] },
  { id: "pre-006", name: "Nitro Surge", brand: "BSN", price: "₹1,799", category: "Pre Workout", tag: "Performance", image: null, flavours: ["Cherry Limeade", "Grape", "Strawberry Kiwi"], benefits: ["Energy boost", "Pump enhancement", "Strength support", "Focus complex"] },
  { id: "multi-001", name: "Multivitamin Pro", brand: "Garden of Life", price: "₹2,199", category: "Multi Vitamins", tag: "Complete", image: null, flavours: ["Tablet"], benefits: ["30+ nutrients", "Made from whole food", "Immune support", "Energy boost"] },
  { id: "multi-002", name: "One Daily Multi", brand: "Optimum Nutrition", price: "₹1,799", category: "Multi Vitamins", tag: "Daily", image: null, flavours: ["Tablet"], benefits: ["Balanced nutrition", "Bone support", "Skin health", "Energy formula"] },
  { id: "multi-003", name: "Mega Men", brand: "GNC", price: "₹2,299", category: "Multi Vitamins", tag: "Men's", image: null, flavours: ["Tablet"], benefits: ["Heart support", "Eye health", "Muscle recovery", "Immune support"] },
  { id: "multi-004", name: "Herbal Multi", brand: "HealthKart", price: "₹1,699", category: "Multi Vitamins", tag: "Natural", image: null, flavours: ["Tablet"], benefits: ["Plant-based", "Digestive enzymes", "Stress support", "Daily wellness"] },
  { id: "multi-005", name: "Daily Wellness", brand: "Himalaya", price: "₹1,399", category: "Multi Vitamins", tag: "Trusted", image: null, flavours: ["Tablet"], benefits: ["Essential vitamins", "Mineral support", "Immunity", "Energy focus"] },
  { id: "multi-006", name: "Multi Boost", brand: "Nature's Bounty", price: "₹1,999", category: "Multi Vitamins", tag: "Complete", image: null, flavours: ["Tablet"], benefits: ["Complete daily blend", "Immune support", "Energy", "Metabolism"] },
  { id: "pep-001", name: "Marine Collagen Peptides", brand: "Sports Research", price: "₹3,499", category: "Peptides", tag: "Skin & Joints", image: null, flavours: ["Unflavoured", "Lemon"], benefits: ["10g hydrolysed marine collagen", "Type I peptides", "Skin elasticity & hair strength", "Joint comfort support"] },
  { id: "pep-002", name: "Bovine Collagen Peptides", brand: "Vital Proteins", price: "₹2,899", category: "Peptides", tag: "Recovery", image: null, flavours: ["Unflavoured", "Chocolate", "Vanilla"], benefits: ["20g grass-fed collagen", "Type I & III peptides", "Faster muscle recovery", "Bone & joint support"] },
  { id: "pep-003", name: "Creatine Peptides", brand: "MuscleTech", price: "₹1,899", category: "Peptides", tag: "Strength", image: null, flavours: ["Unflavoured", "Fruit Punch"], benefits: ["Bonded peptide form", "Faster absorption than monohydrate", "Lean strength gains", "Reduced water retention"] },
  { id: "pep-004", name: "Glutamine Peptides", brand: "Optimum Nutrition", price: "₹1,799", category: "Peptides", tag: "Recovery", image: null, flavours: ["Unflavoured"], benefits: ["5g glutamine peptides", "Reduces muscle soreness", "Supports gut health", "Boosts immunity"] },
  { id: "pep-005", name: "Whey Protein Hydrolysate", brand: "Dymatize", price: "₹4,199", category: "Peptides", tag: "Rapid Absorb", image: null, flavours: ["Chocolate", "Vanilla", "Strawberry"], benefits: ["Pre-digested whey peptides", "Fastest absorption rate", "Ideal for post-workout", "30g protein per scoop"] },
  { id: "pep-006", name: "Casein Peptides", brand: "Optimum Nutrition", price: "₹3,499", category: "Peptides", tag: "Sustained Release", image: null, flavours: ["Chocolate", "Vanilla"], benefits: ["Slow-digesting micellar peptides", "8-hour amino release", "Anti-catabolic overnight", "Lean muscle preservation"] },
  { id: "pep-007", name: "BCAA Peptides Plus", brand: "Scivation Xtend", price: "₹2,299", category: "Peptides", tag: "Recovery", image: null, flavours: ["Watermelon Smash", "Blue Raspberry", "Mango Madness"], benefits: ["7g BCAAs in peptide form", "Faster amino delivery", "Reduces fatigue", "Hydration electrolytes"] },
  { id: "pep-008", name: "Beef Protein Peptides", brand: "MuscleMeds Carnivor", price: "₹3,299", category: "Peptides", tag: "Lean Mass", image: null, flavours: ["Chocolate", "Vanilla", "Fruit Punch"], benefits: ["23g beef protein isolate", "Hydrolyzed peptide form", "Lactose-free", "Creatine and BCAAs included"] },
  { id: "pep-009", name: "Pea Protein Peptides", brand: "Naked Nutrition", price: "₹2,599", category: "Peptides", tag: "Vegan", image: null, flavours: ["Unflavoured", "Vanilla", "Chocolate"], benefits: ["27g plant-based peptides", "Allergen-free", "Easy digestion", "Complete amino profile"] },
  { id: "pep-010", name: "Hydrolyzed Collagen Type I & III", brand: "NeoCell Super Collagen", price: "₹2,799", category: "Peptides", tag: "Anti-Aging", image: null, flavours: ["Tablet", "Unflavoured Powder"], benefits: ["6g collagen Type I & III", "Skin firmness & elasticity", "Hair growth support", "Nail strength"] },
  { id: "other-001", name: "Omega 3 Fish Oil", brand: "Nordic Naturals", price: "₹1,899", category: "Others", tag: "Recovery", image: null, flavours: ["Lemon Softgel", "Unflavoured"], benefits: ["2000mg EPA+DHA", "Heart support", "Brain health", "Joint recovery"] },
  { id: "other-002", name: "BCAA Plus", brand: "Transparent Labs", price: "₹1,699", category: "Others", tag: "Recovery", image: null, flavours: ["Tropical Punch", "Strawberry Lemonade", "Blue Raspberry"], benefits: ["7g BCAAs", "Muscle repair", "Zero sugar", "Hydration support"] },
  { id: "other-003", name: "Glutamine Core", brand: "Dymatize", price: "₹1,499", category: "Others", tag: "Repair", image: null, flavours: ["Unflavoured"], benefits: ["Supports recovery", "Immune health", "Muscle repair", "Strength support"] },
  { id: "other-004", name: "ZMA Night", brand: "MuscleTech", price: "₹1,299", category: "Others", tag: "Sleep", image: null, flavours: ["Capsule"], benefits: ["Sleep support", "Recovery", "Testosterone support", "Muscle growth"] },
  { id: "other-005", name: "CLA Lean", brand: "GNC", price: "₹1,299", category: "Others", tag: "Lean", image: null, flavours: ["Softgel"], benefits: ["Fat metabolism", "Lean support", "Natural blend", "Weight management"] },
  { id: "other-006", name: "Collagen Boost", brand: "Vital Proteins", price: "₹2,199", category: "Others", tag: "Beauty", image: null, flavours: ["Unflavoured", "Lemon", "Berry"], benefits: ["Skin support", "Joint health", "Hair strength", "Recovery"] },
];
