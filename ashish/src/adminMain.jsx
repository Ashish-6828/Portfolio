import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/admin.css";
import { AdminApp } from "./components/admin/AdminApp";

createRoot(document.getElementById("admin-root")).render(<AdminApp />);
