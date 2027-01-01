# Recipes and articles

Every recipe and every article is one file in this folder. Add a file and the
website makes its page, puts it in the list, the filters and the sitemap, and
works out the protein and calories. Nothing else needs changing.

    content/recipes/moong-dal-chilla.json    →  transformica.in/recipes/moong-dal-chilla
    content/articles/how-much-protein.md     →  transformica.in/articles/how-much-protein

The file name becomes the address: small letters, numbers and dashes only.
Don't rename a file once it's live, because old links would stop working.

**Drafts.** `"draft": true` shows a page on this computer (`npm run dev`) and
keeps it off the live site. Remove the line to publish. The pages, menu links
and footer links for Recipes and Articles appear by themselves with the first
published one.

If something is missing or misspelt, the build stops and says which file and
what to fix.

## A recipe

Copy any file in `recipes/` and change it.

| Field | What goes in it |
|---|---|
| `title` | Name of the dish |
| `summary` | One or two sentences. Also shown on Google |
| `made` | The main thing on the plate: one of `paneer`, `curd`, `dal`, `soya`, `egg`, `chicken`, `fish`, `mutton` |
| `meals` | Any of `breakfast`, `lunch`, `dinner`, `snack`, `drink`. The first one is shown first |
| `diet` | One of `veg`, `vegan`, `egg`, `nonveg` |
| `jain` | Optional. `true` when there's no onion, garlic, potato, ginger or other root |
| `minutes` | Time at the counter and the stove, as a number. This decides the shelf |
| `wait` | Optional, for time when nobody has to be there: `"overnight to soak"` |
| `serves` | How many people, as a number |
| `goodFor` | Any of `high-protein`, `pcos`, `thyroid`, `post-pregnancy`, `wedding`, `busy`, `tiffin`. The goal pages show dishes with their tag |
| `ingredients` | A list, see below |
| `steps` | A list of sentences, one step each. Write times as `8 minutes` or `8 to 10 minutes` and they turn into timers |
| `per` | Optional. `{ "protein": 32, "kcal": 410 }` for one serving, if you already know it. Otherwise it's worked out from the ingredients |
| `side` | Optional. `true` adds a line saying the roti or rice beside it isn't counted |
| `note` | Optional. A short line of small print |
| `tip` | Optional. One useful extra |
| `region` | Optional, for example `Gujarat`. People can search for it |
| `uses` | Optional. Extra words people might search for |

Each ingredient:

    { "amount": "120 g", "text": "yellow moong dal, soaked", "food": "moong-dal", "grams": 120 }

- `amount` changes when someone picks a different number of people.
- `food` and `grams` are for the sums: the food's name in `src/data/foods.js`
  and its **raw weight for the whole recipe**. Leave both out for spices and
  water. Always include oil and ghee, they're most of the hidden calories.
- `"part": "Marinade"` puts an ingredient under its own small heading.

### Pictures

Save a photo as `public/recipes/<file name of the recipe>.webp` and it's used
everywhere by itself: `public/recipes/palak-paneer.webp` for `palak-paneer.json`.
Square, 1200 × 1200 px, under 500 KB (the build stops if it's bigger). It's shown
as a circle, so keep the dish in the middle. `.jpg` and `.png` work too.

Without a photo a recipe shows its 3D dish, from `public/recipes/art/`. A new
recipe with neither borrows the dish of a similar one, by what it's made with.

## An article

    ---
    title: Why the scale jumps overnight
    summary: One or two sentences, also shown on Google.
    topic: fat-loss
    date: 2027-01-15
    ---

    First paragraph.

    ## A heading

`topic` is one of `fat-loss`, `food`, `training`, `womens-health`, `habits`.

You can use `## headings` and `### smaller ones`, `**bold**`, `*italics*`,
`- lists`, `1. numbered lists`, tables, `[links](https://…)` and `> notes` for
a highlighted box. Leave an empty line between blocks. Use at least two `##`
headings in a long article: they become the list of contents.

More you can add to the block at the top:

- `seo`: a shorter title for Google, 60 letters at most.
- `picture`: the cover. A dish from `public/recipes/art/`, or a render from
  `src/assets/goals/`, without `.webp`.
- `goal`: the goal page this belongs with, such as `pcos`. The article links to
  it, and it lists the article.
- `updated`: the date of the last real change. Google sees it too.
- `order`: its place among articles of the same date.

### Tables that do their own sums

    ::day Monday
    Breakfast: @paneer-bhurji, roti
    Lunch: rajma, rice x2, salad

`@` is a recipe's file name. The rest are ids from `src/data/portions.js`, plus
`sabzi`, `salad`, `fruit`, `banana` and `chai`. Protein and calories are worked
out for each meal and the day. In the same way:

    ::portions dal, roti x2, egg
    ::per100 paneer, soya, chicken-breast
    ::dishes paneer-bhurji, adai

### Exercises with pictures

    ::moves
    moves/injury-man-rehabwall | Wall slide | 2 sets of 10.

## Before publishing

- Health claims need a source link in the article.
- Never say food or coaching cures or treats a condition.
- Photos must be your own or licensed.
