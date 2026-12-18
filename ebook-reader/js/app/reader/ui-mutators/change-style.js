import UIUtils from "@/app/reader/ui-mutators/utils.js";

import { readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

export function register(ctx) {
	const stop = watch(
		() => [
			readerStore.lineHeight,
			readerStore.letterSpacing,
			readerStore.wordSpacing,
			readerStore.fontSize,
		],
		([lineHeight, letterSpacing, wordSpacing, fontSize]) => {
			UIUtils.setStyle({ lineHeight, letterSpacing, wordSpacing, fontSize });
		},
	);
	ctx.onDispose(stop);

	// stop = watch(
	// 	readerStore.styleSource,
	// 	([_]) => {
	// 		UIUtils.resetStyle();
	// 	},
	// 	{ immediate: true },
	// );
	// ctx.onDispose(stop);
}
