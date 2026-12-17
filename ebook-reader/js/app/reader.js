import QiuPen from "@/app/common/highlight.js";
import Location from "@/app/common/location.js";
import { createAppContext } from "@/app/context.js";
import Pagination from "@/app/reader/pagination.js";
import { mountTOC } from "@/app/reader/toc.js";
import Toolbar from "@/app/reader/toolbar/index.js";
import UIUtils from "@/app/reader/ui-mutators/utils.js";
import utils from "@/app/reader/utils.js";
import {
	activeBook,
	defaultSettings,
	openBook,
	readerStore,
} from "@/app/state/reader-store.js";
import EPubHooks from "../epub/hooks.js";
import BookDB from "./common/BookDB.js";

let copyText = ""; // 复制的文本内容

// 解决复制粘贴问题的 hack
function fixCopyPaste(document) {
	document.addEventListener("keydown", (e) => {
		var key = e.keyCode || e.which;
		if (key === 67 && e.ctrlKey) {
			document.execCommand("copy", false, null);
		}
	});

	// 解决复制粘贴问题的 hack
	document.addEventListener("copy", (e) => {
		const iframe = $$(".view-container").getElementsByTagName("iframe")[0];

		copyText =
			iframe.contentDocument.getSelection().toString() ||
			document.getSelection().toString();
		e.clipboardData.setData("text/plain", copyText);
		e.preventDefault(); // We want our data, not data from any selection, to be written to the clipboard
	});
}
fixCopyPaste(document);

async function beforeBookLoad(ctx) {
	Pagination.init();
	QiuPen.init();
	EPubHooks.init();
}

async function afterBookLoad(ctx, book) {}

function getActiveChapterDocument(rendition) {
	const iframe =
		rendition?.viewport?.container?.querySelector(".view-container iframe") ||
		rendition?.viewport?.container?.querySelector("iframe") ||
		document.querySelector("#epub-page iframe");

	return iframe?.contentDocument ?? null;
}

function handleChapterBodyStyleOnRelocated(rendition) {
	const applyToDoc = (doc) => {
		const body = doc?.body;
		if (!body) return;

		if (body.style.getPropertyValue("width")) {
			body.style.removeProperty("width");
		}
		if (body.style.getPropertyValue("padding")) {
			body.style.removeProperty("padding");
		}
		if (body.style.getPropertyValue("margin")) {
			body.style.setProperty("margin", "20px");
		}

		if (!body.style.getPropertyValue("background-color")) {
			body.style.setProperty("background-color", "transparent", "important");
		}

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

		// 定位到上次阅读的地方
		const lastReadPosY = Location.getCurrentLocation().posY;
		if (lastReadPosY !== 0) {
			utils.setYScroll(lastReadPosY);
		}
		UIUtils.setStyle(
			defaultSettings.lineHeight,
			defaultSettings.letterSpacing,
			defaultSettings.wordSpacing,
			defaultSettings.fontSize,
		);
	};

	rendition.on("relocated", (loc) => {
		const doc = getActiveChapterDocument(rendition);
		if (!doc) return;
		applyToDoc(doc);
	});
}

async function afterBookDisplayed(ctx, book, rendition) {
	await mountTOC(ctx, "#toc", { book });
	await Toolbar.init(ctx, book);

	const metadata = book.packaging.metadata;
	readerStore.title = metadata.get("title") || "Untitled Book";

	const iframe = rendition.viewport.container.getElementsByTagName("iframe")[0];
	const indexNum = window.location.href.lastIndexOf("/");
	const pageUri = window.location.href.substring(0, indexNum);

	iframe.contentDocument.head.appendChild(
		utils.createLink(`${pageUri}/css/epub/single-page.css`),
	);
	iframe.contentDocument.head.appendChild(
		utils.createLink(`${pageUri}/css/epub/common.css`),
	);

	// TODO: 不需要，删除相关代码

	// 为页面添加动态脚本
	// const bookBody = iframe.contentDocument.body;
	// let script = utils.createScript(`${pageUri}/js/epub/locate.js`);
	// bookBody.appendChild(script);
	// const script = utils.createScript(`${pageUri}/js/epub/selection.js`);
	// bookBody.appendChild(script);
	// QiuPen.create(iframe.contentWindow.document);
	// QiuPen.load(book);

	// 监听进度变化，记录进度信息 TODO: 无效
	iframe.contentWindow.onscroll = () => {
		Location.recordCurrentLocation(book, false);
	};
}

async function renderBook(ctx, book) {
	// inject ebook 内容到指定位置
	const rendition = book.renderTo("epub-page", {
		flow: "scrolled",
	});

	rendition.on("displayed", async (section) => {
		handleChapterBodyStyleOnRelocated(rendition);

		// 通知发生了 renderer:chapterDisplayed
		readerStore.force_chapterDisplayed();
	});

	// 跳转到上一次阅读点
	if (Location.getCurrentLocation() != null) {
		const pos = Location.getCurrentLocation();
		await rendition.display(pos.cfi);
	} else {
		await rendition.display();
	}

	await afterBookDisplayed(ctx, book, rendition);
	activeBook.value = book; // Triggers all reactive subscribers atomically

	return rendition;
}

async function init() {
	const ctx = createAppContext();
	await beforeBookLoad(ctx);

	await BookDB.open();

	const bookKey = localStorage.getItem("reading"); // 获取存储在 localStorage 中的当前阅读书籍的 key
	// console.log(bookKey);

	const result = await BookDB.getBook(bookKey);
	const book = await openBook(result.content); // ebook file as ArrayBuffer

	await afterBookLoad(ctx, book);

	const rendition = await renderBook(ctx, book);
}

await init();
