import Location from "@/app/common/location.js";
import UIUtils from "@/app/reader/ui-mutators/utils.js";
import utils from "@/app/reader/utils.js";
import { activeBook, readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

export function register(ctx) {
	// FIXME: 只在 ebook 第一次显示时触发，切换 ebook 内 chapter 不会触发
	const stop = watch(readerStore.chapterFullyDisplayedSource, ([_]) => {
		initRender(activeBook.value);
	});

	ctx.onDispose(stop);
}

function initRender(book) {
	const meta = book.packaging.metadata;
	const title = meta.get("title") || "Untitled Book";
	$$("head title").textContent += ` - ${title}`;

	setTimeout(() => {
		const doc = utils.ebookDoc();
		if (!doc) return;
		initSetPageStyle(doc);
	}, 500);
}

function initSetPageStyle(doc) {
	const body = doc?.body;
	if (!body) return;

	if (body.style.getPropertyValue("width")) {
		body.style.removeProperty("width");
	}
	if (body.style.getPropertyValue("padding")) {
		body.style.removeProperty("padding");
	}
	// if (body.style.getPropertyValue("margin")) {
	// 	body.style.setProperty("margin", "20px");
	// }

	if (body.style.getPropertyValue("background-color")) {
		const bgColor = localStorage.getItem("bg-color") || "#1f1f1f";
		body.style.setProperty("background-color", bgColor, "important");
	}

	UIUtils.setMargins(readerStore.margin);

	const fontColor = localStorage.getItem("font-color") || "#8b8b8b";
	UIUtils.setColor(fontColor, "font");

	// let styleEl = doc.getElementById("body-override");
	// if (!styleEl) {
	//  styleEl = doc.createElement("style");
	//  styleEl.id = "body-override";
	//  doc.head.appendChild(styleEl);
	// }
	// styleEl.textContent = `
	//   body {
	//     padding: 0 !important;
	//   }
	// `;

	const indexNum = window.location.href.lastIndexOf("/");
	const pageUri = window.location.href.substring(0, indexNum);
	doc.head.appendChild(utils.createLink(`${pageUri}/css/epub/single-page.css`));
	doc.head.appendChild(utils.createLink(`${pageUri}/css/epub/common.css`));

	// 监听进度变化，记录进度信息 TODO: 无效
	// iframe.contentWindow.onscroll = () => {
	// 	Location.recordCurrentLocation(book, false);
	// };

	// 滚动到上次阅读的地方
	const lastReadPosY = Location.getCurrentLocation().posY;
	if (lastReadPosY !== 0) {
		utils.setYScroll(lastReadPosY);
	}
	UIUtils.resetStyle();
}
