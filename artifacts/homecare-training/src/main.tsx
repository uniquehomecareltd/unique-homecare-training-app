import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { removeLegacyWorkbookAnswers } from "./lib/workbook-privacy";

// Clear answers left by older releases before any workbook can be opened.
try {
  removeLegacyWorkbookAnswers(window.localStorage);
} catch {
  // Private browsing or disabled storage must not prevent the app from opening.
}
createRoot(document.getElementById("root")!).render(<App />);
