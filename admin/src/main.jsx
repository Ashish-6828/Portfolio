import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./styles/admin.css";
import { AdminApp } from "./components/AdminApp";

createRoot(document.getElementById("admin-root")).render(
  <BrowserRouter>
    <AdminApp />
  </BrowserRouter>
);
