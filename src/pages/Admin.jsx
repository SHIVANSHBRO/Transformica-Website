import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ExternalLink, ImagePlus, LogOut, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { BrandMark } from "../components/BrandMark.jsx";
import { Key } from "../components/Key.jsx";
import { SUPPLEMENT_CATEGORIES, CATEGORY_INFO, categoryLabel } from "../data/supplements.js";
import { PRODUCT_IMAGE_BUCKET, adminClient, hasDatabase } from "../lib/db.js";
import { IMAGE_BUCKET_PATH, prepareImage } from "../lib/productImage.js";
import { PageLink } from "../lib/router.jsx";
import { productToRow, rowToProduct } from "../lib/supplementsStore.js";
import "../styles/admin.css";

const EMPTY = { name: "", brand: "", price: "", category: SUPPLEMENT_CATEGORIES[0], tag: "", benefits: ["", "", "", ""], flavours: [], image: null };

const forForm = (p) => ({ ...EMPTY, ...p, benefits: [...(p.benefits ?? []), "", "", "", ""].slice(0, 4) });
const tidyPrice = (v) => {
  const n = v.trim().replace(/[₹,\s]/g, "");
  return /^\d+(\.\d+)?$/.test(n) ? `₹${Number(n).toLocaleString("en-IN")}` : v.trim();
};
/** Messages from the database, in words that help. */
const explain = (e) => {
  const m = String(e?.message ?? e);
  if (/row-level security|permission denied|not authorized/i.test(m)) return "This account isn't allowed to change the shop. Ask the owner to add it as an admin.";
  if (/fetch|network|timed? ?out/i.test(m)) return "The shop's database can't be reached. Check your connection and try again.";
  if (/products_image_https/.test(m)) return "The picture's address has to start with https://.";
  if (/products_sizes/.test(m)) return "One of the texts is too long. Shorten it and save again.";
  return m;
};

/* ─── signing in ──────────────────────────────────────────────────────── */
function Gate({ title, children }) {
  return (
    <div className="ad-gate tx-on-ink">
      <BrandMark />
      <div className="ad-gate__card">
        <h1 className="tx-h3">{title}</h1>
        {children}
      </div>
    </div>
  );
}

function SignIn({ client }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(/invalid login/i.test(err.message) ? "That email and password don't match. Check both and try again." : explain(err));
      setBusy(false);
    }
  };
  return (
    <Gate title="Sign in to manage the shop">
      <form onSubmit={submit} className="ad-form">
        <label className="ad-field">
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </label>
        <label className="ad-field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        <p className="ad-error" role="alert">
          {error}
        </p>
        <Key size="lg" block type="submit" disabled={busy}>
          {busy ? "Signing in" : "Sign in"}
        </Key>
      </form>
    </Gate>
  );
}

/* ─── one product ─────────────────────────────────────────────────────── */
function Field({ label, hint, error, children }) {
  const id = useId();
  return (
    <div className="ad-field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-n` : undefined })}
      {(error || hint) && (
        <small id={`${id}-n`} className={error ? "ad-error" : undefined}>
          {error ?? hint}
        </small>
      )}
    </div>
  );
}

function Editor({ client, product, onClose, onSaved }) {
  const isNew = !product.id;
  const [form, setForm] = useState(() => forForm(product));
  const first = useRef(JSON.stringify(form));
  const [flavour, setFlavour] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null); // "save" | "image"
  const [leaving, setLeaving] = useState(false);
  const dialog = useRef(null);
  const file = useRef(null);
  const titleId = useId();
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined, all: undefined }));
  };

  useEffect(() => {
    dialog.current.showModal();
  }, []);
  const changed = JSON.stringify(form) !== first.current || !!flavour.trim();
  const askToClose = () => {
    if (busy) return;
    if (changed && !leaving) setLeaving(true);
    else onClose();
  };

  const upload = async (e) => {
    const chosen = e.target.files?.[0];
    e.target.value = "";
    if (!chosen) return;
    setBusy("image");
    setErrors((x) => ({ ...x, image: undefined }));
    try {
      const { blob, name } = await prepareImage(chosen);
      const bucket = client.storage.from(PRODUCT_IMAGE_BUCKET);
      const { error } = await bucket.upload(name, blob, { cacheControl: "31536000", contentType: blob.type });
      if (error) throw error;
      set("image", bucket.getPublicUrl(name).data.publicUrl);
    } catch (err) {
      setErrors((x) => ({ ...x, image: explain(err) }));
    }
    setBusy(null);
  };

  const addFlavour = () => {
    const f = flavour.trim();
    if (f && !form.flavours.includes(f)) set("flavours", [...form.flavours, f]);
    setFlavour("");
  };

  const save = async (e) => {
    e.preventDefault();
    const extra = flavour.trim();
    const p = {
      ...form,
      name: form.name.trim(),
      brand: form.brand.trim(),
      price: tidyPrice(form.price),
      tag: form.tag.trim(),
      benefits: form.benefits.map((b) => b.trim()).filter(Boolean),
      flavours: extra && !form.flavours.includes(extra) ? [...form.flavours, extra] : form.flavours,
    };
    const missing = {};
    if (!p.name) missing.name = "Add the product's name.";
    if (!p.brand) missing.brand = "Add the brand.";
    if (!p.price) missing.price = "Add the price.";
    if (p.image && !/^https:\/\//i.test(p.image)) missing.image = "The address has to start with https://.";
    if (Object.keys(missing).length) {
      setErrors(missing);
      requestAnimationFrame(() => dialog.current?.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy("save");
    const row = productToRow({ ...p, id: p.id ?? `p-${crypto.randomUUID()}` });
    const table = client.from("products");
    const { data, error } = await (isNew ? table.insert(row) : table.update(row).eq("id", row.id)).select();
    if (error || !data?.length) {
      setErrors({ all: error ? explain(error) : "Nothing was saved: this account isn't allowed to change the shop." });
      setBusy(null);
      return;
    }
    onSaved(rowToProduct(data[0]), isNew);
  };

  return (
    <dialog
      ref={dialog}
      className="ad-sheet"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        askToClose();
      }}
    >
      <form onSubmit={save} noValidate>
        <header className="ad-sheet__head">
          <h2 id={titleId} className="tx-h3">
            {isNew ? "Add a product" : "Edit product"}
          </h2>
          <button type="button" className="ad-icon" onClick={askToClose} aria-label="Close">
            <X size={21} aria-hidden="true" />
          </button>
        </header>

        <div className="ad-sheet__body">
          <div className="ad-photo">
            <div className="ad-photo__view" style={{ "--tint": CATEGORY_INFO[form.category]?.tint }}>
              {form.image ? <img src={form.image} alt="The product as it will look in the shop" /> : <span>{form.brand || "No picture yet"}</span>}
            </div>
            <div className="ad-photo__do">
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} hidden />
              <Key variant="light" size="sm" onClick={() => file.current.click()} disabled={!!busy}>
                <ImagePlus size={17} aria-hidden="true" />
                {busy === "image" ? "Uploading" : form.image ? "Change picture" : "Upload a picture"}
              </Key>
              {form.image && (
                <button type="button" className="tx-link" onClick={() => set("image", null)}>
                  Remove picture
                </button>
              )}
              <small>JPG, PNG or WebP. It's shrunk for the web for you.</small>
            </div>
          </div>
          <Field label="Or the picture's web address" error={errors.image}>
            {(p) => <input {...p} type="url" inputMode="url" placeholder="https://" value={form.image ?? ""} onChange={(e) => set("image", e.target.value.trim() || null)} />}
          </Field>

          <Field label="Name" error={errors.name}>
            {(p) => <input {...p} value={form.name} maxLength={120} onChange={(e) => set("name", e.target.value)} />}
          </Field>
          <div className="ad-two">
            <Field label="Brand" error={errors.brand}>
              {(p) => <input {...p} value={form.brand} maxLength={80} onChange={(e) => set("brand", e.target.value)} />}
            </Field>
            <Field label="Price" error={errors.price}>
              {(p) => <input {...p} value={form.price} maxLength={40} inputMode="numeric" placeholder="₹1,999" onChange={(e) => set("price", e.target.value)} onBlur={(e) => e.target.value && set("price", tidyPrice(e.target.value))} />}
            </Field>
            <Field label="Category">
              {(p) => (
                <select {...p} value={form.category} onChange={(e) => set("category", e.target.value)}>
                  {SUPPLEMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {categoryLabel(c)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Label on the picture (optional)">
              {(p) => <input {...p} value={form.tag} maxLength={40} placeholder="New" onChange={(e) => set("tag", e.target.value)} />}
            </Field>
          </div>

          <fieldset className="ad-field">
            <legend>Benefits (the shop shows the first three)</legend>
            {form.benefits.map((b, i) => (
              <input key={i} value={b} maxLength={90} aria-label={`Benefit ${i + 1}`} onChange={(e) => set("benefits", form.benefits.map((x, j) => (j === i ? e.target.value : x)))} />
            ))}
          </fieldset>

          <Field label="Flavours or forms" hint="Press Enter after each one.">
            {(p) => (
              <div className="ad-add">
                <input
                  {...p}
                  value={flavour}
                  maxLength={40}
                  onChange={(e) => setFlavour(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    addFlavour();
                  }}
                />
                <Key variant="light" size="sm" onClick={addFlavour}>
                  Add
                </Key>
              </div>
            )}
          </Field>
          {form.flavours.length > 0 && (
            <ul className="ad-chips">
              {form.flavours.map((f) => (
                <li key={f}>
                  {f}
                  <button type="button" onClick={() => set("flavours", form.flavours.filter((x) => x !== f))} aria-label={`Remove ${f}`}>
                    <X size={15} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="ad-sheet__foot">
          {errors.all && (
            <p className="ad-error" role="alert">
              {errors.all}
            </p>
          )}
          {leaving ? (
            <div className="ad-sheet__ask" role="alert">
              <p>Your changes aren't saved.</p>
              <Key variant="light" size="sm" onClick={onClose}>
                Discard them
              </Key>
              <Key size="sm" onClick={() => setLeaving(false)}>
                Keep editing
              </Key>
            </div>
          ) : (
            <Key block type="submit" disabled={!!busy}>
              {busy === "save" ? "Saving" : isNew ? "Add to the shop" : "Save changes"}
            </Key>
          )}
        </footer>
      </form>
    </dialog>
  );
}

/* ─── the shop ────────────────────────────────────────────────────────── */
function Manager({ client, email }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [said, setSaid] = useState("");

  const load = useCallback(async () => {
    setError(null);
    const { data, error: err } = await client.from("products").select("*").order("sort_order").order("created_at");
    if (err) setError(explain(err));
    else setItems(data.map(rowToProduct));
  }, [client]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!said) return undefined;
    const t = window.setTimeout(() => setSaid(""), 5000);
    return () => window.clearTimeout(t);
  }, [said]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter((p) => (cat === "All" || p.category === cat) && (!q || `${p.name} ${p.brand}`.toLowerCase().includes(q)));
  }, [items, cat, query]);
  const count = (c) => (c === "All" ? items?.length : items?.filter((p) => p.category === c).length) ?? 0;

  const remove = async (p) => {
    const { data, error: err } = await client.from("products").delete().eq("id", p.id).select("id");
    setDeleting(null);
    if (err || !data?.length) {
      setSaid(err ? explain(err) : "Nothing was deleted: this account isn't allowed to change the shop.");
      return;
    }
    setItems((l) => l.filter((x) => x.id !== p.id));
    setSaid(`${p.name} was deleted.`);
    const at = p.image?.split(IMAGE_BUCKET_PATH)[1];
    if (at) client.storage.from(PRODUCT_IMAGE_BUCKET).remove([decodeURIComponent(at)]); // its picture goes too
  };
  const saved = (p, isNew) => {
    setItems((l) => (isNew ? [p, ...l] : l.map((x) => (x.id === p.id ? p : x))));
    setEditing(null);
    setSaid(isNew ? `${p.name} is in the shop.` : `${p.name} was saved.`);
  };

  return (
    <div className="ad">
      <header className="ad-bar tx-on-ink">
        <div className="ad-wrap">
          <BrandMark />
          <span className="ad-bar__who">{email}</span>
          <PageLink className="ad-bar__link" to="supplements">
            <ExternalLink size={17} aria-hidden="true" />
            See the shop
          </PageLink>
          <button type="button" className="ad-bar__link" onClick={() => client.auth.signOut()}>
            <LogOut size={17} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </header>

      <div className="ad-wrap ad-main">
        <div className="ad-head">
          <h1 className="tx-h2">Shop products</h1>
          <Key onClick={() => setEditing({})} disabled={!items}>
            <Plus size={19} aria-hidden="true" />
            Add a product
          </Key>
        </div>

        <div className="ad-tools">
          <label className="ad-search">
            <span className="tx-sr">Search products</span>
            <Search size={18} aria-hidden="true" />
            <input type="search" placeholder="Search by name or brand" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <div className="ad-tabs" role="group" aria-label="Filter by category">
            {["All", ...SUPPLEMENT_CATEGORIES].map((c) => (
              <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
                {c === "All" ? "All" : categoryLabel(c)} <span className="tx-num">{count(c)}</span>
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="ad-empty">
            <p role="alert">{error}</p>
            <Key variant="light" onClick={load}>
              Try again
            </Key>
          </div>
        ) : !items ? (
          <p className="ad-empty" role="status">
            Loading products
          </p>
        ) : shown.length === 0 ? (
          <div className="ad-empty">
            <p>{items.length ? "No products match." : "The shop is empty. Add the first product."}</p>
            {items.length > 0 && (
              <Key
                variant="light"
                onClick={() => {
                  setQuery("");
                  setCat("All");
                }}
              >
                Show all products
              </Key>
            )}
          </div>
        ) : (
          <ul className="ad-list">
            {shown.map((p) => (
              <li key={p.id} className="ad-row">
                <span className="ad-row__pic" style={{ "--tint": CATEGORY_INFO[p.category]?.tint }}>
                  {p.image ? <img src={p.image} alt="" loading="lazy" /> : <span aria-hidden="true">{p.brand.slice(0, 2)}</span>}
                </span>
                <span className="ad-row__what">
                  <b>{p.name}</b>
                  <span>
                    {p.brand}, {categoryLabel(p.category)}
                  </span>
                </span>
                <span className="ad-row__price tx-num">{p.price}</span>
                {deleting === p.id ? (
                  <span className="ad-row__ask">
                    <span>Delete it from the shop?</span>
                    <button type="button" className="ad-danger" autoFocus onClick={() => remove(p)}>
                      Delete
                    </button>
                    <button type="button" className="ad-plain" onClick={() => setDeleting(null)}>
                      Keep it
                    </button>
                  </span>
                ) : (
                  <span className="ad-row__do">
                    <button type="button" className="ad-plain" onClick={() => setEditing(p)}>
                      <Pencil size={16} aria-hidden="true" />
                      Edit<span className="tx-sr"> {p.name}</span>
                    </button>
                    <button type="button" className="ad-icon" onClick={() => setDeleting(p.id)} aria-label={`Delete ${p.name}`}>
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="ad-toast" role="status" data-on={!!said || undefined}>
        {said}
      </p>
      {editing && <Editor key={editing.id ?? "new"} client={client} product={editing} onClose={() => setEditing(null)} onSaved={saved} />}
    </div>
  );
}

export default function Admin() {
  // Another site must not be able to show this page inside its own.
  const framed = window.self !== window.top;
  const [client, setClient] = useState(null);
  const [session, setSession] = useState(undefined);
  const [allowed, setAllowed] = useState(undefined); // true | false | "setup"
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (framed || !hasDatabase) return undefined;
    let sub;
    let alive = true;
    adminClient()
      .then(async (c) => {
        if (!alive) return;
        setClient(c);
        sub = c.auth.onAuthStateChange((_e, s) => setSession(s)).data.subscription;
        setSession((await c.auth.getSession()).data.session);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      sub?.unsubscribe();
    };
  }, [framed]);

  const user = session?.user?.id;
  useEffect(() => {
    if (!user) {
      setAllowed(undefined);
      return;
    }
    client.rpc("is_admin").then(({ data, error }) => setAllowed(error ? "setup" : data === true));
  }, [client, user]);

  if (framed)
    return (
      <Gate title="Open this page on its own">
        <p>For safety, the shop admin doesn't work inside another website.</p>
      </Gate>
    );
  if (!hasDatabase || failed)
    return (
      <Gate title="The shop's database isn't connected">
        <p>Products can't be changed until it is. The shop itself still shows the standard range.</p>
        <Key to="supplements" variant="ink">
          See the shop
        </Key>
      </Gate>
    );
  if (session === undefined || (user && allowed === undefined)) return <div className="tx-page-wait" role="status"><span aria-hidden="true" /><p className="tx-sr">Loading</p></div>;
  if (!session) return <SignIn client={client} />;
  if (allowed !== true)
    return (
      <Gate title={allowed === "setup" ? "The database needs its last setup step" : "This account can't manage the shop"}>
        <p>
          {allowed === "setup"
            ? "Run supabase/04_security.sql in the Supabase SQL editor, add yourself as an admin, then reload this page."
            : `You're signed in as ${session.user.email}. Ask the owner to add this account as an admin.`}
        </p>
        <Key variant="ink" onClick={() => client.auth.signOut()}>
          Sign out
        </Key>
      </Gate>
    );
  return <Manager client={client} email={session.user.email} />;
}
