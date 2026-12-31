// Every study and guideline the goal pages lean on, read and checked between 27
// and 31 December 2026. Pages list the ones they use; the numbers in the text link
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
  pcosAfter: { title: "The maintenance of long-term weight loss after semaglutide withdrawal in obese women with PCOS treated with metformin", from: "Frontiers in Endocrinology, 2024. 25 women followed for two years, no comparison group", url: doi("10.3389/fendo.2024.1366940") },
  // weight medicines, and what goes with them
  glpLabel: { title: "Semaglutide injection for weight management: prescribing information", from: "US label, DailyMed, June 2026", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ee06186f-2aa3-4990-a760-757579d8f77b" },
  whoGlp: { title: "Global guideline on the use of GLP-1 medicines in treating obesity", from: "World Health Organization, December 2025", url: "https://www.who.int/news/item/01-12-2025-who-issues-global-guideline-on-the-use-of-glp-1-medicines-in-treating-obesity" },
  regain: { title: "Weight regain after cessation of medication for weight management: systematic review and meta-analysis", from: "BMJ, 2026. 37 studies, 9,341 people", url: doi("10.1136/bmj-2025-085304") },
  stepOff: { title: "Weight regain and cardiometabolic effects after withdrawal of semaglutide: the STEP 1 trial extension", from: "Diabetes, Obesity and Metabolism, 2022. 327 people, one year after stopping", url: doi("10.1111/dom.14725") },
  halfway: { title: "Healthy weight loss maintenance with exercise, liraglutide, or both combined", from: "New England Journal of Medicine, 2021. Randomised trial, 195 people", url: doi("10.1056/NEJMoa2028198") },
  trained: { title: "Healthy weight loss maintenance with exercise, GLP-1 receptor agonist, or both combined followed by one year without treatment", from: "eClinicalMedicine, 2024. Randomised trial, 109 people measured a year after stopping", url: doi("10.1016/j.eclinm.2024.102475") },
  scans: { title: "Body composition changes during weight reduction with tirzepatide in the SURMOUNT-1 study", from: "Diabetes, Obesity and Metabolism, 2025. Body scans of 160 people", url: doi("10.1111/dom.16275") },
  leanShare: { title: "Changes in lean body mass with GLP-1-based therapies and mitigation strategies", from: "Diabetes, Obesity and Metabolism, 2024. Review", url: doi("10.1111/dom.15728") },
  glpFood: { title: "Nutritional priorities to support GLP-1 therapy for obesity: a joint advisory", from: "Obesity, 2025. Four US societies for nutrition, lifestyle and obesity medicine", url: doi("10.1002/oby.24336") },
  glpIndia: { title: "Nutritional considerations for glucagon-like peptide-based therapies: an Asian Indian consensus recommendation", from: "Obesity Pillars, 2026. 13 Indian specialists, with support from a nutrition company", url: doi("10.1016/j.obpill.2026.100296") },
  glpGaps: { title: "Nutritional deficiencies and muscle loss in adults with type 2 diabetes using GLP-1 receptor agonists", from: "Obesity Pillars, 2025. Records of 461,382 US adults", url: doi("10.1016/j.obpill.2025.100186") },
  glpGut: { title: "Clinical recommendations to manage gastrointestinal adverse events in patients treated with GLP-1 receptor agonists", from: "Journal of Clinical Medicine, 2022. Expert consensus", url: doi("10.3390/jcm12010145") },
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
  bigGap: { title: "Energy deficiency impairs resistance training gains in lean mass but not strength", from: "Scandinavian Journal of Medicine & Science in Sports, 2022. Meta-analysis", url: doi("10.1111/sms.14075") },
  loads: { title: "Resistance training load effects on muscle hypertrophy and strength gain", from: "Medicine & Science in Sports & Exercise, 2021. 28 studies, 747 adults", url: doi("10.1249/MSS.0000000000002585") },
  pace: { title: "Tips to help you lose weight", from: "NHS, UK", url: "https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/tips-to-help-you-lose-weight/" },
  // sticking with it
  deposit: { title: "Financial incentive-based approaches for weight loss: a randomized trial", from: "JAMA, 2008. 57 people, 16 weeks", url: doi("10.1001/jama.2008.804") },
  incentives: { title: "Enhancing weight loss programs: a meta-analysis of financial incentives and behavior change techniques", from: "Obesity Reviews, 2026. 29 studies, 5,793 adults", url: doi("10.1111/obr.70124") },
  coachApp: { title: "Effectiveness of combined health coaching and self-monitoring apps on weight-related outcomes", from: "Journal of Medical Internet Research, 2023. 14 studies, 2,478 people", url: doi("10.2196/42432") },
  logging: { title: "Log often, lose more: electronic dietary self-monitoring for weight loss", from: "Obesity, 2019. 142 people, 24 weeks", url: doi("10.1002/oby.22382") },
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
  ataPregnancy: { title: "Hypothyroidism in pregnancy", from: "American Thyroid Association, with its 2026 guideline for thyroid disease in pregnancy", url: "https://www.thyroid.org/hypothyroidism-in-pregnancy/" },
  selenium: { title: "Selenium supplementation in patients with Hashimoto thyroiditis", from: "Thyroid, 2024. 35 studies", url: doi("10.1089/thy.2023.0556") },
  // after pregnancy
  postpartum: { title: "Guideline for physical activity, sedentary behaviour and sleep throughout the first year postpartum", from: "Canadian Society for Exercise Physiology, 2025", url: "https://csepguidelines.ca/?p=3102" },
  gap: { title: "Diastasis recti abdominis during pregnancy and 12 months after childbirth", from: "British Journal of Sports Medicine, 2016. 300 first-time mothers", url: doi("10.1136/bjsports-2016-096065") },
  milk: { title: "The effect of weight loss in overweight, lactating women on the growth of their infants", from: "New England Journal of Medicine, 2000. 40 women", url: doi("10.1056/NEJM200002173420701") },
  milkFood: { title: "Maternal diet and breastfeeding", from: "US Centers for Disease Control and Prevention", url: "https://www.cdc.gov/breastfeeding-special-circumstances/hcp/diet-micronutrients/maternal-diet.html" },
  // busy weeks
  nightDay: { title: "Daytime eating prevents internal circadian misalignment and glucose intolerance in night work", from: "Science Advances, 2021. 19 adults, 14 days in a lab", url: doi("10.1126/sciadv.abg9910") },
  nightMeal: { title: "Fasting as an intervention to alter the impact of simulated night-shift work on glucose metabolism", from: "Diabetologia, 2025. Randomised trial, 52 adults", url: doi("10.1007/s00125-024-06279-1") },
  weekend: { title: "Association of weekend warrior and other activity patterns with obesity and adiposity", from: "Diabetes, Obesity and Metabolism, 2025. 9,863 adults in Hong Kong", url: doi("10.1111/dom.16017") },
  snacks: { title: "Exercise snacks for improving cardiometabolic health in adults: systematic review and meta-analysis", from: "Frontiers in Cardiovascular Medicine, 2025. 27 studies, 970 people", url: doi("10.3389/fcvm.2025.1643153") },
  sleep: { title: "Effect of sleep extension on objectively assessed energy intake among adults with overweight", from: "JAMA Internal Medicine, 2022. Randomised trial, 80 people", url: doi("10.1001/jamainternmed.2021.8098") },
  steps: { title: "Daily steps and health outcomes in adults: dose-response meta-analysis", from: "The Lancet Public Health, 2025", url: doi("10.1016/S2468-2667(25)00164-1") },
  sitting: { title: "Breaking up prolonged sitting: dose-response analysis of a randomised crossover trial", from: "Medicine & Science in Sports & Exercise, 2023. 11 adults", url: doi("10.1249/MSS.0000000000003109") },
};

/** What a question's answer rests on: cite(["ataWeight", "American Thyroid Association"], …) */
export const cite = (...list) => list.map(([id, label]) => [label, SOURCES[id].url]);

export const pick = (...ids) => ids.map((id) => ({ id, ...SOURCES[id] }));
