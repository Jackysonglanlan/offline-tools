import UIUtils from "@/app/reader/ui-mutators/utils.js";
import { readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

export function register(ctx) {
	const stop = watch(
		() => [readerStore.title],
		([title]) => {
			initRender(title);
		},
	);

	ctx.onDispose(stop);
}

function initRender(title) {
	$$("head title").textContent = `Qiu: ${title}`;

	const bgColor = localStorage.getItem("bg-color") || "#1f1f1f";
	UIUtils.setColor(bgColor, "background");

	const fontColor = localStorage.getItem("font-color") || "#8b8b8b";
	UIUtils.setColor(fontColor, "font");

	const hlColor = localStorage.getItem("hl-color");
	if (hlColor) {
		UIUtils.setColor(hlColor, "highlight");
	}

	UIUtils.setMargins(readerStore.vWidth);
}
