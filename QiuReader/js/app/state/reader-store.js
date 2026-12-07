import { markRaw, reactive, shallowRef } from "@vue/reactivity";

// Non-proxied reference to the active epub.js Book instance
export const activeBook = shallowRef(null); // 不用 Ref: epub 对象太大，里面的 key，会占用很多资源且没有任何边际收益

// Reactive reading state
// TODO: use this to replace QiuSettings, read from db
export const readerStore = reactive({
	title: "No book open",
	hLRMargin: "80px",
	hTBMargin: "60px",
	vWidth: 95, // vertical 模式下的页面宽度 %
	forceSinglePage: true,
	chapterDisplayed: false, // set true when epub.js trigger renderer:chapterDisplayed
	pageMode: 3, // 1: single  2: double  3: vertical TODO: 只保留 vertical，不需要其他的
	applyTick: 0,
	popup: true,
	sideToc: true,
});

// 传递到动态添加到 epub 页面的 js 文件，即 js/epub 中的文件
window.readerStore = readerStore;
window.activeBook = activeBook;

readerStore.isPageMode = () => {
	return readerStore.pageMode === 1 || readerStore.pageMode === 2;
};

readerStore.changePageMode = (pageMode, forceTrigger) => {
	if (pageMode !== 1 && pageMode !== 2 && pageMode !== 3) {
		console.error(
			"[invalid parameter] must be 1: single  2: double  3: vertical",
		);
		return;
	}
	readerStore.pageMode = pageMode;
	if (forceTrigger) {
		readerStore.applyTick++;
	}
};

export async function openBook(epubOption) {
	// 1. Clean up any previously open book in one centralized place
	if (activeBook?.value) {
		activeBook.value.destroy();
		activeBook.value = null;
	}

	// 2. Wrap instance with markRaw so Vue never proxies internal iframes/ZIP buffers
	const book = markRaw(window.ePub(epubOption));

	const metadata = await book.getMetadata();

	readerStore.title = metadata.bookTitle || "Untitled Book";
	activeBook.value = book; // Triggers all reactive subscribers atomically

	return book;
}
