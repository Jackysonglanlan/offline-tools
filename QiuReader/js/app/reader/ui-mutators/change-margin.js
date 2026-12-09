import UIUtils from "@/app/reader/ui-mutators/utils.js";
import { readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

export function register(ctx) {
	const stop = watch(readerStore.vWidthSource, ([width]) => {
		UIUtils.setMargins(width);
	});

	ctx.onDispose(stop);
}
