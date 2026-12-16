import UIUtils from "@/app/reader/ui-mutators/utils.js";

import { defaultSettings, readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

export function register(ctx) {
	let stop = watch(
		() => [
			readerStore.lineHeight,
			readerStore.letterSpacing,
			readerStore.wordSpacing,
			readerStore.fontSize,
		],
		([lineHeight, letterSpacing, wordSpacing, fontSize]) => {
			UIUtils.setStyle(lineHeight, letterSpacing, wordSpacing, fontSize);
		},
	);
	ctx.onDispose(stop);

	stop = watch(
		readerStore.styleSource,
		([_]) => {
			UIUtils.setStyle(
				defaultSettings.lineHeight,
				defaultSettings.letterSpacing,
				defaultSettings.wordSpacing,
				defaultSettings.fontSize,
			);
		},
		{ immediate: true },
	);
	ctx.onDispose(stop);
}

watch(readerStore.vWidthSource, ([width]) => {
	UIUtils.setMargins(width);
});

watch(
	() => [
		readerStore.lineHeight,
		readerStore.letterSpacing,
		readerStore.wordSpacing,
		readerStore.fontSize,
	],
	([lineHeight, letterSpacing, wordSpacing, fontSize]) => {
		UIUtils.setStyle(lineHeight, letterSpacing, wordSpacing, fontSize);
	},
);

watch(
	readerStore.styleSource,
	([_]) => {
		UIUtils.setStyle(
			defaultSettings.lineHeight,
			defaultSettings.letterSpacing,
			defaultSettings.wordSpacing,
			defaultSettings.fontSize,
		);
	},
	{ immediate: true },
);
