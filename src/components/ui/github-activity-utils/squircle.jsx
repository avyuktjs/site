import { cn } from "../../../lib/utils.js";

/**
 * Background layer for GitHubActivity. The original renders a squircle-clipped
 * surface; here we approximate it with a rounded layer that carries the
 * variant paint (white / calamansi / slate / citrus).
 */
export function Squircle({ className, style, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn("absolute inset-0", className)}
      style={{ borderRadius: 20, ...style }}
      {...props}
    />
  );
}

export default Squircle;
