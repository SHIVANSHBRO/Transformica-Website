// The supplements shop's data: the products table in Supabase, kept live with
// a realtime subscription. Shared by the shop page and the admin screen.
import { useEffect, useState } from "react";
import { supabase } from "../supabase";

export const rowToProduct = (r) => ({
  id: r.id,
  name: r.name,
  brand: r.brand,
  price: r.price,
  category: r.category,
  tag: r.tag || "",
  color: r.color,
  image: r.image_url || null,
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
  color: p.color,
  image_url: p.image || null,
  flavours: p.flavours || [],
  benefits: p.benefits || [],
});

export function useSupplementsStore() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) { setError(error.message); setLoading(false); return; }
    setItems((data || []).map(rowToProduct));
    setError(null);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
    const channel = supabase
      .channel("products-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const add = async (product) => {
    const id = product.id || `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const { error } = await supabase.from("products").insert(productToRow({ ...product, id }));
    if (error) throw error;
    await refresh();
  };

  const update = async (id, patch) => {
    const { error } = await supabase.from("products").update(productToRow({ ...patch, id })).eq("id", id);
    if (error) throw error;
    await refresh();
  };

  const remove = async (id) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
    await refresh();
  };

  return { items, loading, error, add, update, remove, refresh };
}
