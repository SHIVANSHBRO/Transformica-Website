// The shop's products. They come from the products table; if the database can't
// be reached, the shop still opens with the standard range, without prices,
// so nobody sees an old price.
import { useEffect, useState } from "react";
import { SEED_PRODUCTS, SUPPLEMENT_CATEGORIES } from "../data/supplements.js";
import { readRows } from "./db.js";

const httpsOnly = (u) => (typeof u === "string" && /^https:\/\//i.test(u) ? u : null);

/** "8200" and "₹1900" both show as ₹8,200 and ₹1,900. */
export const tidyPrice = (v) => {
  const n = v.trim().replace(/[₹,\s]/g, "");
  return /^\d+(\.\d+)?$/.test(n) ? `₹${Number(n).toLocaleString("en-IN")}` : v.trim();
};

export const rowToProduct = (r) => ({
  id: r.id,
  name: r.name,
  brand: r.brand,
  price: r.price ? tidyPrice(String(r.price)) : r.price,
  category: r.category,
  tag: r.tag || "",
  image: httpsOnly(r.image_url),
  flavours: r.flavours || [],
  benefits: r.benefits || [],
});

export const productToRow = (p) => ({
  id: p.id,
  name: p.name,
  brand: p.brand,
  price: p.price,
  category: p.category,
  tag: p.tag || null,
  color: "#2E5CF6", // the first design coloured cards by product; the column is still required
  image_url: httpsOnly(p.image),
  flavours: p.flavours || [],
  benefits: p.benefits || [],
});

export const PRODUCTS_QUERY = "products?select=*&order=sort_order.asc,created_at.asc";
// one of each kind in turn, so "All" opens with some variety
const RANGE = SUPPLEMENT_CATEGORIES.flatMap((c, i) => SEED_PRODUCTS.filter((p) => p.category === c).map((p, j) => ({ ...p, price: null, tag: "", at: j * 10 + i })))
  .sort((a, b) => a.at - b.at)
  .map(({ at: _at, ...p }) => p);

let cached = null; // one request per visit, shared by Home and the shop
const load = () =>
  (cached ??= readRows(PRODUCTS_QUERY)
    .then((rows) => (rows.length ? { items: rows.map(rowToProduct), live: true } : { items: RANGE, live: false }))
    .catch(() => {
      cached = null; // try again next time
      return { items: RANGE, live: false };
    }));

/** { items, live, loading }: `live` is false when showing the standard range. */
export function useProducts() {
  const [state, setState] = useState({ items: [], live: false, loading: true });
  useEffect(() => {
    let alive = true;
    load().then((s) => alive && setState({ ...s, loading: false }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
