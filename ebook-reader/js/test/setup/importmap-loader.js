// simulate importmap in html file:
//
// WARNING: 需要保持和 html 中的 importmap 同步
//
// <script type="importmap">
//   {
//     "imports": {
//       "@/": "./js/",
//			 "@immer": "./js/vendor/immer@11.2.15.production.mjs.js"
//     }
//   }
// </script>

import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../../..",
);
const jsRoot = path.join(projectRoot, "js"); // set to root dir

console.log(jsRoot);

// Mirror exact bare-specifier entries from your HTML <script type="importmap">
const EXACT_IMPORTS = {
	// immer: path.join(jsRoot, "vendor", "immer@11.2.15.production.mjs.js"),
};

// Mirror prefix entries from your HTML <script type="importmap">
const PREFIX_IMPORTS = {
	"@/": jsRoot,
};

function splitQueryAndHash(specifier) {
	const match = specifier.match(/^([^?#]+)([?#].*)?$/);
	return {
		base: match?.[1] ?? specifier,
		suffix: match?.[2] ?? "",
	};
}

export async function resolve(specifier, context, nextResolve) {
	const { base, suffix } = splitQueryAndHash(specifier);

	// 1. Exact bare-specifier match (e.g., "immer" -> js/vendor/immer.mjs)
	if (Object.hasOwn(EXACT_IMPORTS, base)) {
		const targetUrl = pathToFileURL(EXACT_IMPORTS[base]).href + suffix;
		return nextResolve(targetUrl, context);
	}

	// 2. Prefix match (e.g., "@/app/..." -> js/app/...)
	for (const [prefix, targetDir] of Object.entries(PREFIX_IMPORTS)) {
		if (base.startsWith(prefix)) {
			const relativePath = base.slice(prefix.length);
			const targetUrl =
				pathToFileURL(path.join(targetDir, relativePath)).href + suffix;
			return nextResolve(targetUrl, context);
		}
	}

	// 3. Everything else (Node built-ins, relative paths, file:// URLs)
	return nextResolve(specifier, context);
}
