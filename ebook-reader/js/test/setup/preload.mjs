import { register } from "node:module";

import { installBrowserPolyfills } from "./runner-polyfills.js";

installBrowserPolyfills({ frameMs: 5 });

// register importmap
register("./importmap-loader.mjs", import.meta.url);
