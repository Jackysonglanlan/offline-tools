import QiuPen from "@/app/common/highlight.js";
import Location from "@/app/common/location.js";
import UIUtils from "@/app/reader/ui-mutators/utils.js";
import utils from "@/app/reader/utils.js";
import { activeBook, readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

export function register(ctx) {
	const stop = watch(readerStore.chapterDisplayedSource, ([_]) => {
		setVerticalMode();
	});

	ctx.onDispose(stop);
}

function setVerticalMode() {
	const pageSingle = $$("#epub-page"),
		pageFull = $$("#epub-page-vertical"),
		iframe = document.getElementById("full-page-iframe"),
		indexNum = window.location.href.lastIndexOf("/"),
		pageUri = window.location.href.substring(0, indexNum);

	pageSingle.classList.add("hide");
	pageFull.classList.add("hide");

	iframe.contentDocument.head.innerHTML = activeBook.value.renderer.render
		.getDocumentElement()
		.getElementsByTagName("head")[0].innerHTML;
	iframe.contentDocument.body.innerHTML = activeBook.value.renderer.render
		.getDocumentElement()
		.getElementsByTagName("body")[0].innerHTML;

	const style = activeBook.value.renderer.render
		.getDocumentElement()
		.getElementsByTagName("body")[0].style.cssText;
	iframe.contentDocument.body.setAttribute("style", style);

	iframe.contentDocument.head.appendChild(
		utils.createLink(`${pageUri}/css/epub/single-page.css`),
	);
	iframe.contentDocument.head.appendChild(
		utils.createLink(`${pageUri}/css/epub/common.css`),
	);
	pageFull.classList.remove("hide");

	UIUtils.setStyle(
		readerStore.lineHeight,
		readerStore.letterSpacing,
		readerStore.wordSpacing,
		readerStore.fontSize,
	);

	UIUtils.setMargins(readerStore.vWidth);

	// 为页面添加动态脚本
	let script = utils.createScript(`${pageUri}/js/epub/locate.js`);
	iframe.contentDocument.body.appendChild(script);
	script = utils.createScript(`${pageUri}/js/epub/selection.js`);
	iframe.contentDocument.body.appendChild(script);

	// 定位到上次阅读的地方
	const lastReadPosY = Location.getCurrentLocation().posY;
	if (lastReadPosY !== 0) {
		utils.setYScroll(lastReadPosY);
	}

	// 监听进度变化，记录进度信息
	iframe.contentWindow.onscroll = () => {
		Location.recordCurrentLocation(activeBook.value, false);
	};

	QiuPen.create(iframe.contentWindow.document);
	QiuPen.load(activeBook.value);
}
