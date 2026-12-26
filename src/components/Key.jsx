import { tapHaptic } from "../lib/haptics.js";
import { PageLink } from "../lib/router.jsx";

/**
 * The site's button: a physical key that sinks onto its edge when pressed.
 * Renders a link when given `to` (a page of this site, see lib/routes.js) or
 * `href` (anywhere else), otherwise a <button type="button">.
 *
 * variant: "primary" (blue) | "ink" (secondary on navy) | "light" (secondary on light)
 * size:    "sm" | "md" | "lg"
 * haptic:  buzz on touch devices when pressed (main actions only)
 */
export function Key({
  variant = "primary",
  size = "md",
  block = false,
  iconOnly = false,
  haptic = false,
  to,
  anchor,
  href,
  external = false,
  className = "",
  onPointerDown,
  children,
  ...rest
}) {
  const classes = [
    "tx-key",
    variant !== "primary" && `tx-key--${variant}`,
    size !== "md" && `tx-key--${size}`,
    block && "tx-key--block",
    iconOnly && "tx-key--icon",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const handlePointerDown = (e) => {
    if (haptic) tapHaptic();
    onPointerDown?.(e);
  };

  if (to) {
    return (
      <PageLink to={to} anchor={anchor} className={classes} onPointerDown={handlePointerDown} {...rest}>
        {children}
      </PageLink>
    );
  }

  if (href) {
    return (
      <a
        className={classes}
        href={href}
        onPointerDown={handlePointerDown}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...rest}
      >
        {children}
      </a>
    );
  }

  return (
    <button type="button" className={classes} onPointerDown={handlePointerDown} {...rest}>
      {children}
    </button>
  );
}
