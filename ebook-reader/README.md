## build-free + node.js unit test

本项目使用 `file://` 直接访问，没有 builder，没有 http server，所以如何测试 js 代码需要自己写框架。

因为 node 和 browser 都支持 ESM module，所以可以用 node 测试，但是因为没有 builder，所以需要自己处理代码在 browser 和 node 两种环境的兼容性，包括 browser global 对象的 polyfill。

`js/test/setup` 文件夹的 `importmap-loader.mjs` 和 `runner-polyfills.mjs` 就是为解决上述问题准备的，目的是为确保 `js/app` 中的文件能够同时支持 node 和 browser，这样就实现了 "在 browser 中运行，在 node 中测试"。

> WARN: 必须确保 node 和 browser 使用的是同一个版本的 js 文件，避免行为不一致。

## 关于 JS 的 module system

**JavaScript spent its first 15 years with no built-in module system at all**, so the community invented competing workarounds for servers vs. browsers before TC39 finally standardized **ES Modules (ESM)** in 2015. The mess you are feeling today comes from **two fundamentally different worlds (CommonJS and ESM)** still living side-by-side inside Node.js while browsers only speak ESM.

Every module system tries to solve two problems: **namespace isolation** (don't pollute `window`/`globalThis`) and **dependency loading** (fetch/execute B before A). The core split comes down to **synchronous disk reads** (Node/CJS) vs. **asynchronous network/graph loading** (Browsers/ESM).

### Timeline: How We Got This Mess

- **Pre-2009 — Global `<script>` & IIFEs:** Everything shared the global `window` scope. Script order in HTML mattered, and developers wrapped code in Immediately Invoked Function Expressions `(function(){ ... })()` to avoid variable collisions.

- **2009 — CommonJS (CJS):** Node.js needed server-side modules. Disk reads are fast and local, so CJS loaded files **synchronously** with `require()` and exported with `module.exports`.

- **2010–2011 — AMD (RequireJS):** Browsers couldn't block on synchronous `require()` over HTTP, so AMD introduced **asynchronous** callbacks (`define(['dep'], fn)`).

- **2011–2014 — UMD (Universal Module Definition):** Library authors got tired of shipping separate builds, so UMD wrapped code in an ugly `if (define.amd) ... else if (module.exports) ... else root.MyLib = ...` shim.

- **2015 — ES Modules (ESM / ES6):** The official language standard (`import` / `export`) landed—combining CJS-like clean syntax with AMD-like async loading and static analysis.

- **2017–2020 — Native Adoption:** Browsers shipped `<script type="module">` (2017–2018) and Node.js stabilized ESM (2020), inventing `.mjs` and `.cjs` extensions to tell the two systems apart.

### What the Extensions & `package.json` Mean in Node.js

Node decides whether a file is CJS or ESM using these strict rules:

| Marker     | Treated As                        | Notes                                                              |
| ---------- | --------------------------------- | ------------------------------------------------------------------ |
| **`.mjs`** | **Always ESM**                    | Overrides `package.json`. Uses `import` / `export`.                |
| **`.cjs`** | **Always CJS**                    | Overrides `package.json`. Uses `require()` / `module.exports`.     |
| **`.js`**  | Depends on nearest `package.json` | `"type": "module"` → ESM. `"type": "commonjs"` (or missing) → CJS. |

### Head-to-Head Comparison

| Feature               | CommonJS (`CJS` / `.cjs`)             | AMD                      | UMD                                      | ES Modules (`ESM` / `.mjs`)                        |
| --------------------- | ------------------------------------- | ------------------------ | ---------------------------------------- | -------------------------------------------------- |
| **Era / Origin**      | 2009 (Node.js)                        | 2010–2011 (Browsers)     | 2011–2014 (Libraries)                    | 2015 (Official JS spec)                            |
| **Syntax**            | `require()` / `module.exports`        | `define()` / `require()` | `if (amd) / else if (cjs) / else global` | `import` / `export`                                |
| **Loading**           | **Synchronous** (blocking)            | **Asynchronous**         | Adapts to host env                       | **Asynchronous** (graph parsed first)              |
| **Evaluation Timing** | **Dynamic** (runtime `if` ok)         | Dynamic                  | Runtime                                  | **Static** (hoisted; tree-shakeable)               |
| **Browser Native?**   | No                                    | No (needs RequireJS)     | Only via `<script>` global               | **Yes** (`<script type="module">`)                 |
| **Resolution Quirks** | Uses `NODE_PATH`, implicit `index.js` | Base URL config          | Global variable names                    | **Ignores `NODE_PATH`**, requires `.js` extensions |
| **Interop Today**     | Can use `await import()`              | Legacy                   | Legacy fallback                          | Can `import` CJS as default export                 |

### Sources & Further Reading

- [ECMAScript modules | Node.js Documentation](https://nodejs.org/api/esm.html) — Official rules for `.mjs`, `.cjs`, `type: "module"`, and CJS interop.

- [A Chronological Guide to JavaScript Modules](https://pearpages.com/blog/2026/07/10/a-chronological-guide-to-javascript-modules) — History from IIFEs through ESM and modern Node.

- [JavaScript Modules: The 2026 Guide (ESM vs CommonJS)](https://dev.to/armorbreak/javascript-modules-the-2026-guide-esm-vs-commonjs-21fn) — Practical interop and import-map summary.

## How ESM handles module loading

**ESM separates dependency discovery/fetching from code execution into three distinct phases — Construction (Resolve + Fetch), Instantiation (Link), and Evaluation** — so the runtime can download modules asynchronously in parallel while still executing them in deterministic, depth-first order.

### Underlying Principle

Unlike CommonJS (`require()`), which pauses execution mid-file to read and run a dependency right on the spot, ESM parses the **module graph** first. Because `import` and `export` declarations are static, the host (browser or Node) knows every dependency before running a single line of module body code.

### How the Async Pipeline Works

1. **Construction (Resolve & Fetch — Async / Parallel)**

   - **Resolve:** Turn specifiers (`./foo.js`, `@/bar.js`, or bare names via `<script type="importmap">` / `importmap-loader.mjs`) into canonical URLs.

   - **Fetch:** Download/read bytes asynchronously and cache module records by URL (so a diamond dependency is fetched once).

   - **Parse into a Module Record:** Build the AST and record `import` / `export` slots without executing top-level statements.

2. **Instantiation (Linking — Synchronous, Graph-Wide)**

   - Wire every imported binding to its exported slot in memory (creating **live bindings**, not copied values).
   - Validate exports up front — missing named exports fail before any module body runs.

3. **Evaluation (Execution — Post-Order / Depth-First + Async Edges)**

   - Walk the graph depth-first: dependencies execute before dependents.

   - **Circular dependencies:** Allowed because of live bindings, though reading an uninitialized `export const` / `let` from a cycle still hits the Temporal Dead Zone (TDZ).

   - **Top-Level `await` (TLA):** If a module has `await` at top level, its subgraph pauses asynchronously while **sibling branches** that don't depend on it can keep instantiating/evaluating; callers wait until the awaited promise settles.

### Dynamic `import()` vs. Static `import`

- **Static `import`:** Part of the initial graph, blocks _that_ graph's evaluation until resolved, fetched, linked, and evaluated.

- **Dynamic `import(specifier)`:** Returns a `Promise` that kicks off a fresh **Resolve → Fetch → Link → Evaluate** cycle on demand.

### What Still Differs Between Browser (`file://`) and Node

Even with unified ESM syntax, the **host hooks** differ:

- **Browser:** Uses `<script type="importmap">` and `HTTP/MIME/CORS/file://` rules.

- **Node:** Uses `package.json` `exports`, filesystem paths, and custom hooks(plus no `NODE_PATH` or implicit `index.js`).

  **ESM `import` ignores `NODE_PATH`**, and Node's ESM resolver does **not** automatically fall back to `index.js` the way legacy CommonJS `require()` does.

  1. **`NODE_PATH` is CJS-only:** `require()` walks `node_modules` up the directory tree and falls back to `NODE_PATH`. ESM module resolution intentionally ignores `NODE_PATH` and only checks ancestor `node_modules` directories (plus hooks/loaders).

  2. **No implicit `index.js` fallback in ESM:** In ESM, directory imports and deep subpath guesses like `"sanctuary/index.js"` do not trigger CJS `index.js` resolution — and if a package has an `exports` map (or lacks an ESM export condition), subpath imports fail directly.

### Sources & Further Reading

- [ECMAScript modules | Node.js Documentation](https://nodejs.org/api/esm.html) — Module resolution, hooks, and execution semantics.
- [ES modules: A cartoon deep-dive (Lin Clark / Mozilla Hacks)](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/) — Visual breakdown of construction, instantiation, and evaluation.
- [How modern browsers work (web.dev / Addy Osmani)](https://medium.com/@addyosmani/how-modern-browsers-work-7e1cc7337fff) — Rendering and script loading context.
