import { boot } from "./core.js";
import "./v-leads.js"; import "./v-book.js"; import "./v-money.js"; import "./v-deliver.js"; import "./v-bin.js";
import { registerSW } from "./notify.js";
boot();
registerSW();
const sp = document.getElementById("splash"); if (sp) { const hide = () => { sp.classList.add("out"); setTimeout(() => sp.remove(), 600); }; const t0 = performance.now(); const wait = () => (document.querySelector("#view .page, .login") || performance.now() - t0 > 9000) ? setTimeout(hide, Math.max(0, 900 - (performance.now() - t0))) : setTimeout(wait, 80); wait(); }
