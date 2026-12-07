import { createAppContext } from "@/app/common/lifecycle.js";
import QiuPen from "@/app/reader/highlight.js";
import Location from "@/app/reader/location.js";
import Pagination from "@/app/reader/pagination.js";
import TOC from "@/app/reader/toc.js";
import Toolbar from "@/app/reader/toolbar/index.js";
import PageModifier from "@/app/reader/toolbar/pageModifier.js";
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
		var iframe;
		if (readerStore.isPageMode())
			iframe = $$("#epub-page").getElementsByTagName("iframe")[0];
		else iframe = $$("#full-page-iframe");

		copyText =
			iframe.contentDocument.getSelection().toString() ||
			document.getSelection().toString();
		e.clipboardData.setData("text/plain", copyText);
		e.preventDefault(); // We want our data, not data from any selection, to be written to the clipboard
	});
}
fixCopyPaste(document);

function renderBook(book) {
	// 设置样式
	book.setStyle("background-color", "transparent"); // 背景透明

	// 根据设置确定按钮内容
	document.getElementById("toggle-popup").textContent = readerStore.popup
		? "enabled"
		: "disabled";

	// 显示内容
	const page = $$("#epub-page");
	book.renderTo(page);

	// 跳转到上一次阅读点
	if (Location.getCurrentLocation() != null) {
		const pos = Location.getCurrentLocation();
		book.gotoCfi(pos.cfi);
	}
}

// 进入页面后的一系列初始化操作
async function init(BookDB) {
	const key = localStorage.getItem("reading"); // 获取存储在 localStorage 中的当前阅读书籍的 key
	// console.log(key);

	Pagination.init();
	QiuPen.init();
	QiuModal.init();
	EPubHooks.init();

	await BookDB.open();

	const result = await BookDB.getBook(key);

	const book = await openBook({
		bookPath: result.content,
		restore: false,
	});

	renderBook(book);
	bootReader(readerStore);
}

function bootReader(store) {
	const ctx = createAppContext();

	// 1. Core feature services (no UI dependencies)
	const pageModifier = PageModifier.createPageModifier(store, ctx);
	Toolbar.init(pageModifier.setStyle, pageModifier.setMargins);
	TOC.init();

	return ctx; // Caller can call ctx.destroy() when switching views or unmounting
}

await init(BookDB);
