import { createApp, reactive } from "@vue/petite-vue";
import { createTOCScope } from "@/app/biz/reader/toc.js";
import Toolbar from "@/app/biz/reader/toolbar/index.js";
import utils from "@/app/biz/reader/utils.js";
import BookDB from "@/app/common/BookDB.js";
import { Location } from "@/app/common/location.js";
import { createAppContext } from "@/app/context.js";
import { activeBook, openBook, readerStore } from "@/app/state/reader-store.js";
import Debouncer from "@/app/utils/debouncer.js";
import EPubHooks from "@/epub/hooks.js";

// WARNING: 原作者代码，作用不明
//
// let copyText = ""; // 复制的文本内容
//
// 解决复制粘贴问题的 hack
// function fixCopyPaste(document) {
// 	document.addEventListener("keydown", (e) => {
// 		var key = e.keyCode || e.which;
// 		if (key === 67 && e.ctrlKey) {
// 			document.execCommand("copy", false, null);
// 		}
// 	});
//
// 	// 解决复制粘贴问题的 hack
// 	document.addEventListener("copy", (e) => {
// 		const iframe = $$(".view-container").getElementsByTagName("iframe")[0];
//
// 		copyText =
// 			iframe.contentDocument.getSelection().toString() ||
// 			document.getSelection().toString();
// 		e.clipboardData.setData("text/plain", copyText);
// 		e.preventDefault(); // We want our data, not data from any selection, to be written to the clipboard
// 	});
// }
// fixCopyPaste(document);

async function mountMain(ctx, book) {
	const tocScope = await createTOCScope(ctx, { book });
	const tocApp = createApp(tocScope);
	tocApp.mount("#main");

	const pScope = await paginationScope(ctx, book);
	const pApp = createApp(pScope);
	pApp.mount("#main");

	ctx.onDispose(() => {
		tocApp.unmount();
		pApp.unmount();
	});
}

function paginationScope(ctx, book) {
	return {
		async prevPage() {
			const ret = await book.rendition.prev();
			if (!ret) {
				alert("没有上一章了~");
				return;
			}
		},
		async nextPage() {
			const ret = await book.rendition.next();
			if (!ret) {
				alert("没有下一章了~");
			}
		},
	};
}

async function beforeBookOpened(ctx) {
	EPubHooks.init();
}

async function afterBookOpened(ctx, book) {
	await mountMain(ctx, book);
	await Toolbar.init(ctx, book);

	const meta = book.packaging.metadata;
	const title = meta.get("title") || "Untitled Book";
	$$("head title").textContent += ` - ${title}`;
}

async function afterBookDisplayed(ctx, book) {}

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

async function displayBook(ctx, book) {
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

	// WARNING: 一定要先读取 lastTime，再注册 "relocated"，以免 lastTime 被覆盖(relocated 在 chapter 渲染时也会回调)
	const loc = Location.getCurrentLocation("lastTime", localStorage);
	const target = Location.normalizeLocation("", loc);
	await rendition.display(target === "" ? undefined : target); // undefined 会跳到第一页，而 "" 会出错

	const debouncer = Debouncer((loc) => {
		// 监听进度变化，记录进度信息
		Location.recordCurrentLocation(loc, localStorage);
	});

	// relocated 在滚动时不断回调，包括在 chapter 渲染时(在短时间内调用几十次)，所以需要 Debouncer
	rendition.on("relocated", debouncer.fire);

	return rendition;
}

async function init() {
	const ctx = createAppContext();
	await beforeBookOpened(ctx);

	await BookDB.open();

	const bookKey = localStorage.getItem("reading"); // 获取存储在 localStorage 中的当前阅读书籍的 key
	// console.log(bookKey);

	const result = await BookDB.getBook(bookKey);
	const book = await openBook(result.content); // ebook file as ArrayBuffer

	await afterBookOpened(ctx, book);

	await displayBook(ctx, book);

	await afterBookDisplayed(ctx, book);
}

await init();
