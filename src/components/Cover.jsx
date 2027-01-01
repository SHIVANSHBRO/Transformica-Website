// The cover of an article: one of the site's own renders on a plain ground in
// its topic's colour. Without a picture, the ground stands by itself.
export function Cover({ a, eager = false, className = "" }) {
  return (
    <div className={`ar-art ${className}`} data-topic={a.topic} data-dish={a.pic?.startsWith("/recipes/")}>
      {a.pic && <img src={a.pic} alt="" decoding="async" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} draggable="false" />}
    </div>
  );
}
