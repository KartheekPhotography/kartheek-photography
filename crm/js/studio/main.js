import { boot } from "./core.js";
import "./v-leads.js"; import "./v-book.js"; import "./v-money.js";
boot();
if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations?.().then((rs) => rs.forEach((r) => r.update?.()));
