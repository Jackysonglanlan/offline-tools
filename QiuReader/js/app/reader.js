import QiuPen from "@/app/common/highlight.js";
import Location from "@/app/common/location.js";
import { createAppContext } from "@/app/context.js";
import Pagination from "@/app/reader/pagination.js";
import { mountTOC } from "@/app/reader/toc.js";
import Toolbar from "@/app/reader/toolbar/index.js";
import { openBook, readerStore } from "@/app/state/reader-store.js";
import EPubHooks from "../epub/hooks.js";
import BookDB from "./common/BookDB.js";
import QiuModal from "./common/modal.js";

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
		const iframe = $$("#full-page-iframe");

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
	QiuModal.init();
	EPubHooks.init();
}

async function afterBookLoad(ctx, book) {
	Toolbar.init(ctx, book);
	mountTOC(ctx, "#toc", { book });
}

async function afterBookDisplayed(ctx, book) {}

function renderBook(ctx, book) {
	// 设置样式
	book.setStyle("background-color", "transparent"); // 背景透明

	// 显示内容
	const page = $$("#epub-page");
	book.renderTo(page);

	// 跳转到上一次阅读点
	if (Location.getCurrentLocation() != null) {
		const pos = Location.getCurrentLocation();
		book.gotoCfi(pos.cfi);
	}
}

async function init() {
	const ctx = createAppContext();
	await beforeBookLoad(ctx);

	await BookDB.open();

	const bookKey = localStorage.getItem("reading"); // 获取存储在 localStorage 中的当前阅读书籍的 key
	// console.log(bookKey);

	const result = await BookDB.getBook(bookKey);
	const book = await openBook({
		bookPath: result.content, // ebook file as ArrayBuffer
		restore: false,
	});

	await afterBookLoad(ctx, book);

	book.on("renderer:chapterDisplayed", async () => {
		await afterBookDisplayed(ctx, book);

		// 通知发生了 renderer:chapterDisplayed
		readerStore.force_chapterDisplayed();
	});

	renderBook(ctx, book);
}

await init();
