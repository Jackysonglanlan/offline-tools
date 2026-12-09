import { createAppContext } from "@/app/context.js";
import QiuPen from "@/app/reader/highlight.js";
import Location from "@/app/reader/location.js";
import Pagination from "@/app/reader/pagination.js";
import TOC from "@/app/reader/toc.js";
import Toolbar from "@/app/reader/toolbar/index.js";
import { loadUiMutators } from "@/app/reader/ui-mutators/bootstrap.js";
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

async function init() {
	await bootstrapReader(readerStore);

	await BookDB.open();

	const bookKey = localStorage.getItem("reading"); // 获取存储在 localStorage 中的当前阅读书籍的 key
	// console.log(bookKey);

	const result = await BookDB.getBook(bookKey);
	const book = await openBook({
		bookPath: result.content, // ebook file as ArrayBuffer
		restore: false,
	});

	book.on("renderer:chapterDisplayed", () => {
		TOC.side.visible = readerStore.sideToc;
		TOC.side.bookMarkFlag = true;
		TOC.side.anchorFlag = true;

		// 通知发生了 renderer:chapterDisplayed
		readerStore.force_chapterDisplayed();

		setTimeout(() => {
			// 在tocSide.visible已经设置为用户定义的状态之后再允许动画效果，避免出现toc栏闪动动画
			document.getElementsByTagName("main")[0].classList.add("with-animation");
		}, 500);
	});

	renderBook(book);
}

async function bootstrapReader() {
	const ctx = createAppContext();

	Toolbar.init();
	TOC.init();
	Pagination.init();
	QiuPen.init();
	QiuModal.init();
	EPubHooks.init();

	await loadUiMutators(ctx);
}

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

await init();
