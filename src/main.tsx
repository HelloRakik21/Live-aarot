import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);

// Splash is in index.html so it shows before JS loads. Keep it at least 700ms (once per tab session), then fade out.
const splash = document.getElementById("splash");
if (splash) {
  const seen = sessionStorage.getItem("aarot.splash") === "1";
  const done = () => { splash.classList.add("hide"); sessionStorage.setItem("aarot.splash", "1"); setTimeout(() => splash.remove(), 500); };
  const minWait = new Promise((r) => setTimeout(r, seen ? 0 : 700));
  const loaded = document.readyState === "complete" ? Promise.resolve() : new Promise((r) => window.addEventListener("load", () => r(null), { once: true }));
  Promise.race([Promise.all([minWait, loaded]), new Promise((r) => setTimeout(r, 4000))]).then(done);
}
