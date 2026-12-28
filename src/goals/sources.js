// Every study and guideline the goal pages lean on, read and checked on
// 27 December 2026. Pages list the ones they use; the numbers in the text link
// to that list.
const doi = (d) => `https://doi.org/${d}`;

export const SOURCES = {
  // PCOS
  pcosGuide: { title: "International evidence-based guideline for the assessment and management of PCOS", from: "2023. Monash University, ASRM, ESHRE and partners", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10505534/" },
  pmos: { title: "Polyendocrine metabolic ovarian syndrome, the new name for polycystic ovary syndrome", from: "The Lancet, 2026. Consensus of 56 organisations", url: doi("10.1016/S0140-6736(26)00717-8") },
  pcosTrain: { title: "Exercise interventions in polycystic ovary syndrome: systematic review and meta-analysis", from: "Frontiers in Physiology, 2020. 19 studies pooled, 777 women", url: doi("10.3389/fphys.2020.00606") },
  pcosProtein: { title: "Effects of high-protein diets in women with PCOS: systematic review and meta-analysis", from: "Nutrition & Diabetes, 2024. 8 trials, 300 women", url: doi("10.1038/s41387-024-00263-9") },
  metGlp: { title: "Effects of GLP-1 receptor agonists on metabolic and reproductive outcomes in women with PCOS: systematic review and meta-analysis", from: "Endocrine, 2026. 20 trials, 1,190 women", url: doi("10.1007/s12020-026-04877-0") },
  glpCombo: { title: "GLP-1R agonists in polyendocrine metabolic ovarian syndrome: network meta-analysis and drug-target Mendelian randomization", from: "European Journal of Endocrinology, 2026. 35 trials, 2,580 women", url: doi("10.1093/ejendo/lvag203") },
  glpAfter: { title: "Weight regain after discontinuation of GLP-1 and GIP/GLP-1 receptor agonists: a systematic review", from: "Metabolites, 2026", url: doi("10.3390/metabo16100757") },
  ccjm: { title: "Polycystic ovary syndrome: an update on diagnosis and management", from: "Cleveland Clinic Journal of Medicine, 2026", url: doi("10.3949/ccjm.93a.25090") },
  insulinPcos: { title: "Insulin resistance in polycystic ovary syndrome across various tissues: an updated review", from: "Journal of Ovarian Research, 2023", url: doi("10.1186/s13048-022-01091-0") },
  // food
  order: { title: "Food order has a significant impact on postprandial glucose and insulin levels", from: "Diabetes Care, 2015. Small trial in people with type 2 diabetes", url: doi("10.2337/dc15-0429") },
  walkBreaks: { title: "Interrupting prolonged sitting with standing and light walking: systematic review and meta-analysis", from: "Sports Medicine, 2022. 7 one-day trials", url: doi("10.1007/s40279-022-01649-4") },
  ninGuide: { title: "Dietary guidelines for Indians: a manual", from: "National Institute of Nutrition, Hyderabad", url: "https://nin.res.in/downloads/DietaryGuidelinesforNINwebsite.pdf" },
  ninRda: { title: "Nutrient requirements for Indians: recommended dietary allowances, brief note", from: "ICMR-National Institute of Nutrition, 2020", url: "https://www.nin.res.in/rdabook/brief_note.pdf" },
  ifct: { title: "Indian Food Composition Tables", from: "National Institute of Nutrition, 2017", url: "https://nin.res.in/ebooks/IFCT2017.pdf" },
  mifflin: { title: "A new predictive equation for resting energy expenditure in healthy individuals", from: "American Journal of Clinical Nutrition, 1990. 498 people", url: doi("10.1093/ajcn/51.2.241") },
  // losing fat, keeping muscle
  protein: { title: "Enhanced protein intake on maintaining muscle mass in adults with overweight or obesity", from: "Clinical Nutrition ESPEN, 2024. 47 trials, 3,218 people", url: doi("10.1016/j.clnesp.2024.06.030") },
  build: { title: "Effect of protein supplementation on resistance training-induced gains in muscle mass and strength", from: "British Journal of Sports Medicine, 2018. 49 studies, 1,863 people", url: doi("10.1136/bjsports-2017-097608") },
  older: { title: "Evidence-based recommendations for optimal dietary protein intake in older people", from: "PROT-AGE Study Group. J. of the American Medical Directors Association, 2013", url: doi("10.1016/j.jamda.2013.05.021") },
  kidney: { title: "Changes in kidney function do not differ between healthy adults consuming higher- and lower-protein diets", from: "The Journal of Nutrition, 2018. 28 trials, 1,358 people", url: doi("10.1093/jn/nxy197") },
  lift: { title: "Effect of resistance exercise during dietary weight loss: systematic review and meta-analysis", from: "BMJ Open Sport & Exercise Medicine, 2025", url: doi("10.1136/bmjsem-2024-002363") },
  slowFast: { title: "Effect of two different weight-loss rates on body composition and strength", from: "Int. J. Sport Nutrition and Exercise Metabolism, 2011. 24 athletes", url: doi("10.1123/ijsnem.21.2.97") },
  gallstones: { title: "Risk of symptomatic gallstones after a very-low-calorie or low-calorie diet", from: "International Journal of Obesity, 2014. 6,640 people, one year", url: doi("10.1038/ijo.2013.83") },
  harvard: { title: "Trying to lose weight? Be careful not to lose muscle", from: "Harvard Health Publishing", url: "https://www.health.harvard.edu/weight-loss/trying-to-lose-weight-be-careful-not-to-lose-muscle" },
  // thyroid
  ataWeight: { title: "Thyroid and weight", from: "American Thyroid Association", url: "https://www.thyroid.org/thyroid-and-weight/" },
  ataTablet: { title: "Thyroid hormone treatment", from: "American Thyroid Association", url: "https://www.thyroid.org/thyroid-hormone-treatment/" },
  label: { title: "Levothyroxine sodium tablets: prescribing information", from: "US National Library of Medicine, DailyMed", url: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=levothyroxine+sodium+tablet" },
  btf: { title: "Diets and supplements for thyroid disorders", from: "British Thyroid Foundation", url: "https://www.btf-thyroid.org/diets-and-supplements-for-thyroid-disorders" },
  thyroidIndia: { title: "Prevalence of hypothyroidism in adults: a study in eight cities of India", from: "Indian J. of Endocrinology and Metabolism, 2013. 5,360 adults", url: doi("10.4103/2230-8210.113755") },
  thyroidMove: { title: "Effect of physical exercise in people with hypothyroidism: systematic review and meta-analysis", from: "Scandinavian J. of Clinical and Laboratory Investigation, 2023. 10 studies", url: doi("10.1080/00365513.2023.2286651") },
  thySymptoms: { title: "Hypothyroidism", from: "MedlinePlus, US National Library of Medicine, 2026", url: "https://medlineplus.gov/ency/article/000353.htm" },
  thyNhs: { title: "Underactive thyroid (hypothyroidism): symptoms", from: "NHS, 2025", url: "https://www.nhs.uk/conditions/underactive-thyroid-hypothyroidism/symptoms/" },
  thyHair: { title: "Hair loss and thyroid disorders", from: "British Thyroid Foundation, 2026", url: "https://www.btf-thyroid.org/hair-loss-and-thyroid-disorders" },
  ataTests: { title: "Thyroid function tests", from: "American Thyroid Association", url: "https://www.thyroid.org/thyroid-function-tests/" },
  tshTest: { title: "TSH test", from: "MedlinePlus, US National Library of Medicine, 2026", url: "https://medlineplus.gov/ency/article/003684.htm" },
  t4Test: { title: "Free T4 test", from: "MedlinePlus, US National Library of Medicine, 2026", url: "https://medlineplus.gov/ency/article/003517.htm" },
  selenium: { title: "Selenium supplementation in patients with Hashimoto thyroiditis", from: "Thyroid, 2024. 35 studies", url: doi("10.1089/thy.2023.0556") },
  // after pregnancy
  postpartum: { title: "Guideline for physical activity, sedentary behaviour and sleep throughout the first year postpartum", from: "Canadian Society for Exercise Physiology, 2025", url: "https://csepguidelines.ca/?p=3102" },
  gap: { title: "Diastasis recti abdominis during pregnancy and 12 months after childbirth", from: "British Journal of Sports Medicine, 2016. 300 first-time mothers", url: doi("10.1136/bjsports-2016-096065") },
  milk: { title: "The effect of weight loss in overweight, lactating women on the growth of their infants", from: "New England Journal of Medicine, 2000. 40 women", url: doi("10.1056/NEJM200002173420701") },
  manas: { title: "Tele MANAS, the national mental health helpline", from: "Ministry of Health and Family Welfare", url: "https://telemanas.mohfw.gov.in/" },
  // busy weeks
  weekend: { title: "Association of weekend warrior and other activity patterns with obesity and adiposity", from: "Diabetes, Obesity and Metabolism, 2025. 9,863 adults in Hong Kong", url: doi("10.1111/dom.16017") },
  snacks: { title: "Exercise snacks for improving cardiometabolic health in adults: systematic review and meta-analysis", from: "Frontiers in Cardiovascular Medicine, 2025. 27 studies, 970 people", url: doi("10.3389/fcvm.2025.1643153") },
  sleep: { title: "Effect of sleep extension on objectively assessed energy intake among adults with overweight", from: "JAMA Internal Medicine, 2022. Randomised trial, 80 people", url: doi("10.1001/jamainternmed.2021.8098") },
  steps: { title: "Daily steps and health outcomes in adults: dose-response meta-analysis", from: "The Lancet Public Health, 2025", url: doi("10.1016/S2468-2667(25)00164-1") },
  sitting: { title: "Breaking up prolonged sitting: dose-response analysis of a randomised crossover trial", from: "Medicine & Science in Sports & Exercise, 2023. 11 adults", url: doi("10.1249/MSS.0000000000003109") },
};

export const pick = (...ids) => ids.map((id) => ({ id, ...SOURCES[id] }));
