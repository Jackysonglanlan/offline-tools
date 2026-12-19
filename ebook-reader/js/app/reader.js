import { Location } from "@/app/common/location.js";
import { createAppContext } from "@/app/context.js";
import Pagination from "@/app/reader/pagination.js";
import { mountTOC } from "@/app/reader/toc.js";
import Toolbar from "@/app/reader/toolbar/index.js";
import utils from "@/app/reader/utils.js";
import { activeBook, openBook, readerStore } from "@/app/state/reader-store.js";
import { Debouncer } from "@/app/utils/debouncer.js";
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
	EPubHooks.init();
}

async function afterBookLoad(ctx, book) {}

async function afterBookDisplayed(ctx, book, rendition) {
	await mountTOC(ctx, "#toc", { book });
	await Toolbar.init(ctx, book);

	const meta = book.packaging.metadata;
	const title = meta.get("title") || "Untitled Book";
	$$("head title").textContent += ` - ${title}`;
}

function testRenditionCallback(rendition) {
	rendition.on("started", async (arg) => {
		console.log("started", arg);
	});
	rendition.on("attached", async (arg) => {
		console.log("attached", arg);
	});

	// ebook element 挂载到 dom tree，注意: ebook 内容 element 还没有 render
	rendition.on("displayed", async (obj) => {
		console.log("displayed", obj);
	});

	// ebook 的所有 element 都被 render，注意: ebook 某些 style 还没计算出来，比如 <body> height, width
	rendition.on("rendered", async (obj) => {
		console.log("rendered", obj);
	});

	// 会频繁调用，时机不明
	rendition.on("relocated", (loc) => {
		console.log("relocated", loc.end.displayed);
	});

	// 会频繁调用，时机不明
	rendition.on("layout", (obj) => {
		console.log("layout", obj);
	});
}

// epub.js 的回调接口缺乏一个 "chapter 完全渲染完" 的回调，它只有 rendered 回调。
//
// 在 rendered 后，浏览器还在不断计算整个 chapter body 的 width/height。
//
// 所以专门写了这个 detector: 检测什么时候 body 的 size 不再变化，再触发 onFinish
//
// @param bool oncePerDoc: allow each new chapter Document runs once
function createBodySizeDetector(
	onFinish,
	{ quietMs = 20, oncePerDoc = true } = {},
) {
	// if a single chapter ever gets re-rendered into a new iframe / Document, WeakSet won't block it.
	const firedDocs = new WeakSet();
	let observer = null;
	let observedBody = null;
	let quietTimer = null;
	let applying = false;
	let disposed = false;

	function clearTimer() {
		clearTimeout(quietTimer);
		quietTimer = null;
	}

	function disconnectObserver() {
		observer?.disconnect();
		observer = null;
		observedBody = null;
	}

	function watch(doc) {
		if (disposed || !doc?.body) return;
		if (oncePerDoc && firedDocs.has(doc)) return;

		const body = doc.body;
		if (body !== observedBody) {
			disconnectObserver();
			observedBody = body;

			const RO = doc.defaultView?.ResizeObserver || globalThis.ResizeObserver;
			if (RO) {
				observer = new RO(() => {
					// 每当 body 的 size 变换时这里就会回调
					if (applying || disposed) return;
					scheduleQuiet(doc);
				});
				observer.observe(body);
			}
		}

		// Arm an initial quiet window even if width never changes after attach.
		scheduleQuiet(doc);
	}

	function scheduleQuiet(doc) {
		clearTimer();
		quietTimer = setTimeout(() => {
			quietTimer = null;
			if (disposed || !doc?.body) return;
			if (oncePerDoc && firedDocs.has(doc)) return;

			if (oncePerDoc) {
				firedDocs.add(doc);
			}
			disconnectObserver();

			applying = true;
			try {
				onFinish?.(doc);
			} finally {
				// Keep guard across the immediate layout/paint tick triggered by cleanup.
				requestAnimationFrame(() => {
					applying = false;
				});
			}
		}, quietMs);
	}

	function cancel() {
		clearTimer();
		disconnectObserver();
	}

	function dispose() {
		disposed = true;
		cancel();
	}

	return { watch, cancel, dispose };
}

function extractLocationKey(loc) {
	const startCfi = loc?.start?.cfi ?? "";
	const endCfi = loc?.end?.cfi ?? "";
	const href = loc?.start?.href ?? loc?.href ?? "";
	return `${href}|${startCfi}|${endCfi}`;
}

async function renderBook(ctx, book) {
	// inject ebook 内容到指定位置
	const rendition = book.renderTo("epub-page", {
		flow: "scrolled",
	});

	// testRenditionCallback(rendition);

	const detector = createBodySizeDetector(
		(doc) => {
			readerStore.force_chapterFullyDisplayed();
			activeBook.value = book;
		},
		{ quietMs: 20, oncePerDoc: true },
	);

	rendition.on("rendered", (_) => {
		detector.watch(utils.ebookDoc());
	});

	const debouncer = Debouncer((loc) => {
		console.log(loc);
		Location.recordCurrentLocation(loc, localStorage);
	});

	// 监听进度变化，记录进度信息
	rendition.on("relocated", debouncer.fire);

	await rendition.display();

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

	await afterBookDisplayed(ctx, book, rendition);

	// const detector = pageRenderFinishedDetector(() => {
	// 	readerStore.force_chapterFullyDisplayed();
	// 	activeBook.value = book; // Triggers all reactive subscribers atomically
	// });
	// rendition.on("relocated", (loc) => {
	// 	console.log("xxxx");
	// 	detector.fire();
	// });
}

await init();
