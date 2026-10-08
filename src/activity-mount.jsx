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
      className="w-full"
    />,
  );
}
