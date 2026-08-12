import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import { AdvisoriesProvider } from "./context/AdvisoriesContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AdvisoriesProvider>
        <App />
      </AdvisoriesProvider>
    </BrowserRouter>
  </StrictMode>
);
