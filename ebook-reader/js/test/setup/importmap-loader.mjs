import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Project root is ebook-reader/js, related from this file
const projectRoot = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../..",
);
const jsRoot = path.join(projectRoot, ".");

// simulate importmap in html file:
//
// <script type="importmap">
//   {
//     "imports": {
//       "@/": "./js/"
//     }
//   }
// </script>
export async function resolve(specifier, context, nextResolve) {
	if (!specifier.startsWith("@/")) {
		return nextResolve(specifier, context);
	}

	const relativePath = specifier.slice(2); // 1:"@/" 2:"app/reader/foo.js"
	const targetUrl = pathToFileURL(path.join(jsRoot, relativePath)).href;
	return nextResolve(targetUrl, context);
}
