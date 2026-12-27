import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Clock, Lightbulb, Minus, Plus, Share2, Smartphone } from "lucide-react";
import recipes, { load } from "virtual:recipes";
import { Key } from "../components/Key.jsx";
import { DietMark, DishArt, RecipeCard } from "../components/RecipeCard.jsx";
import { GOOD_FOR } from "../data/recipeFilters.js";
import { tapHaptic } from "../lib/haptics.js";
import { scale, similar } from "../lib/recipes.js";
import { PageLink, setMeta, useRouter } from "../lib/router.jsx";
import { PAGES, SITE, pathFor } from "../lib/routes.js";
import { useItem } from "../lib/useItem.js";
import NotFound from "./NotFound.jsx";
import "../styles/recipes.css";

const canStayOn = () => "wakeLock" in navigator;

/** Keeps the phone from going dark while you cook. */
function StayOn() {
  const [on, setOn] = useState(false);
  const lock = useRef(null);
  useEffect(() => {
    if (!on) return undefined;
    let live = true;
    const ask = async () => {
      try {
        const l = await navigator.wakeLock.request("screen");
        if (live) lock.current = l;
        else l.release();
      } catch {
        if (live) setOn(false); // low battery, for example
      }
    };
    const back = () => document.visibilityState === "visible" && ask();
    ask();
    document.addEventListener("visibilitychange", back);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", back);
      lock.current?.release().catch(() => {});
      lock.current = null;
    };
  }, [on]);
  if (!canStayOn()) return null;
  return (
    <button type="button" className="rc-stay" aria-pressed={on} onClick={() => setOn(!on)}>
      <Smartphone size={18} aria-hidden="true" />
      {on ? "Screen stays on" : "Keep my screen on"}
    </button>
  );
}

function Tick({ done, onClick, children, className = "" }) {
  return (
    <button
      type="button"
      className={`rc-tick ${className}`}
      aria-pressed={done}
      onClick={() => {
        tapHaptic(6);
        onClick();
      }}
    >
      <span className="rc-tick__box" aria-hidden="true">
        <Check size={16} strokeWidth={3} />
      </span>
      <span>{children}</span>
    </button>
  );
}

export default function Recipe() {
  const { slug } = useRouter();
  const r = useItem(load, slug);
  const [people, setPeople] = useState(null);
  const [got, setGot] = useState([]);
  const [done, setDone] = useState([]);
  const [shared, setShared] = useState("");
  useEffect(() => {
    setPeople(null);
    setGot([]);
    setDone([]);
    setShared("");
  }, [slug]);
  useEffect(() => {
    if (r) setMeta({ title: `${r.title} | Transformica`, description: r.summary, path: pathFor("recipe", slug), hidden: r.draft });
    else if (r === null) setMeta({ ...PAGES["not-found"], path: pathFor("recipe", slug) });
  }, [r, slug]);

  if (r === null) return <NotFound />;
  if (!r)
    return (
      <div className="tx-page-wait" role="status">
        <span aria-hidden="true" />
        <p className="tx-sr">Loading</p>
      </div>
    );

  const n = people ?? r.serves;
  const flip = (list, set) => (i) => set(list.includes(i) ? list.filter((x) => x !== i) : [...list, i]);
  const share = async () => {
    const data = { title: r.title, text: `${r.title}: ${r.per.protein} g protein, ${r.per.kcal} kcal`, url: SITE + pathFor("recipe", slug) };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(`${data.text}\n${data.url}`);
        setShared("Link copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") setShared("Couldn't share. Copy the address instead.");
    }
  };
  const goals = r.goodFor.map((g) => GOOD_FOR.find((x) => x.id === g)).filter((g) => g.page);
  const more = similar(recipes, r);

  return (
    <article className="rc rc-one">
      <header className="rc-one__top">
        <div className="tx-wrap rc-one__in">
          <DishArt r={r} className="rc-one__art" eager />
          <div>
            <PageLink className="rc-back" to="recipes">
              <ArrowLeft size={18} aria-hidden="true" /> All recipes
            </PageLink>
            <h1 className="tx-h1">{r.title}</h1>
            <p className="tx-lede">{r.summary}</p>
            <p className="rc-one__marks">
              <DietMark diet={r.diet} />
              <span>
                <Clock size={17} aria-hidden="true" /> {r.minutes} min
              </span>
              {r.draft && <span className="rc-draft rc-draft--flat">Draft, only on this computer</span>}
            </p>
            <dl className="rc-facts">
              <div>
                <dd className="tx-num">{r.per.protein} g</dd>
                <dt>protein</dt>
              </div>
              <div>
                <dd className="tx-num">{r.per.kcal}</dd>
                <dt>kcal</dt>
              </div>
            </dl>
            <p className="rc-one__per">
              For one serving.{" "}
              <PageLink className="tx-link" to="protein-calculator">
                How much do I need?
              </PageLink>
            </p>
          </div>
        </div>
      </header>

      <div className="tx-wrap rc-cook">
        <section aria-labelledby="ing-t" className="rc-ing">
          <div className="rc-ing__top">
            <h2 id="ing-t" className="tx-h3">
              Ingredients
            </h2>
            <div className="rc-people" role="group" aria-label="Number of people">
              <button type="button" aria-label="Fewer people" disabled={n <= 1} onClick={() => setPeople(n - 1)}>
                <Minus size={18} aria-hidden="true" />
              </button>
              <span aria-live="polite">
                <b className="tx-num">{n}</b> {n === 1 ? "person" : "people"}
              </span>
              <button type="button" aria-label="More people" disabled={n >= 12} onClick={() => setPeople(n + 1)}>
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <ul>
            {r.ingredients.map((i, k) => (
              <li key={k}>
                <Tick done={got.includes(k)} onClick={() => flip(got, setGot)(k)}>
                  {i.amount && <b className="tx-num">{scale(i.amount, n / r.serves)}</b>} {i.text}
                </Tick>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="steps-t" className="rc-steps">
          <div className="rc-ing__top">
            <h2 id="steps-t" className="tx-h3">
              Method
            </h2>
            <StayOn />
          </div>
          <ol>
            {r.steps.map((s, k) => (
              <li key={k} data-done={done.includes(k)}>
                <button type="button" aria-pressed={done.includes(k)} aria-label={`Step ${k + 1} done`} onClick={() => flip(done, setDone)(k)}>
                  {done.includes(k) ? <Check size={20} strokeWidth={3} aria-hidden="true" /> : k + 1}
                </button>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          {r.tip && (
            <p className="rc-tip">
              <Lightbulb size={22} aria-hidden="true" />
              <span>{r.tip}</span>
            </p>
          )}
          <div className="rc-share">
            <Key variant="light" onClick={share}>
              <Share2 size={18} aria-hidden="true" />
              Share this recipe
            </Key>
            <p role="status">{shared}</p>
          </div>
          <p className="rc-fine">
            Protein and calories are worked out from the raw ingredients with India's national food tables. Your brand of paneer and your hand
            with the oil will change them a little.
          </p>
        </section>
      </div>

      {(goals.length > 0 || more.length > 0) && (
        <section className="rc-next" aria-labelledby="next-t">
          <div className="tx-wrap">
            {more.length > 0 && (
              <>
                <h2 id="next-t" className="tx-h2">
                  Cook this next
                </h2>
                <ul className="rc-grid rc-grid--three">
                  {more.map((x) => (
                    <li key={x.slug}>
                      <RecipeCard r={x} />
                    </li>
                  ))}
                </ul>
              </>
            )}
            {goals.length > 0 && (
              <p className="rc-goals">
                Fits well with{" "}
                {goals.map((g, i) => (
                  <span key={g.id}>
                    {i > 0 && (i === goals.length - 1 ? " and " : ", ")}
                    <PageLink className="tx-link" to={g.page}>
                      {{ pcos: "eating for PCOS", thyroid: "fat loss with a slow thyroid", "post-pregnancy": "the months after pregnancy", wedding: "wedding prep", busy: "busy weeks" }[g.id]}
                    </PageLink>
                  </span>
                ))}
                .
              </p>
            )}
          </div>
        </section>
      )}
    </article>
  );
}
