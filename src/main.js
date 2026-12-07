import { mount } from "svelte";
import "./app.css";
import App from "./App.svelte";
import { startRouter } from "$lib/router.svelte.js";
import { initTheme } from "$lib/theme.svelte.js";
import { initInstall } from "$lib/pwa.svelte.js";

initTheme();
startRouter();
initInstall();

const app = mount(App, { target: /** @type {HTMLElement} */ (document.getElementById("app")) });

export default app;
