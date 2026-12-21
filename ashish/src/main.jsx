import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/portfolio.css";
import "./styles/theme-overrides.css";
import { PortfolioApp } from "./components/portfolio/PortfolioApp";

createRoot(document.getElementById("root")).render(<PortfolioApp />);
