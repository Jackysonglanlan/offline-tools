import UIUtils from "@/app/biz/reader/ui-mutators/utils.js";
import { readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

export function register(ctx) {
	const stop = watch(readerStore.marginSource, ([width]) => {
		UIUtils.setMargins(width);
	});

	ctx.onDispose(stop);
}
