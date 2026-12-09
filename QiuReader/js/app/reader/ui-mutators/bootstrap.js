// explicit module list: best for zero-build reliability and clear load order
const MUTATOR_MODULES = [
	"./init-page-render.js",
	"./change-style.js",
	"./change-margin.js",
	"./vertical-mode.js",
];

export async function loadUiMutators(ctx, modules = MUTATOR_MODULES) {
	const loaded = await Promise.all(
		modules.map(async (specifier) => {
			const mod = await import(specifier);
			if (typeof mod.register !== "function") {
				throw new Error(
					`UI mutator "${specifier}" must export a register(ctx) function`,
				);
			}
			return { specifier, register: mod.register };
		}),
	);

	for (const { register } of loaded) {
		if (ctx.signal?.aborted) break;
		await register(ctx);
	}
}
