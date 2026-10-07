import { createRoot } from "react-dom/client";
import { GitHubActivity } from "./components/ui/github-activity.jsx";

export function mountActivity() {
  const el = document.getElementById("github-activity");
  if (!el) return;
  createRoot(el).render(
    <GitHubActivity
      username="yupskew"
      variant="white"
      months={12}
      showMonths
      label="Top repos"
      className="overflow-hidden rounded-[20px] border border-black/10 dark:border-white/10"
      style={{ width: "100%" }}
    />,
  );
}
