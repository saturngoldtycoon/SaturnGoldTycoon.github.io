// =====================================================================
// STARTUP — the first code that runs when the game page opens
// =====================================================================
// It loads the styles (theme.css), finds the empty box in index.html,
// and starts the game (App.tsx) inside it.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./theme.css";

const box = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!box) throw new Error("the page has no box for the game");
createRoot(box).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
