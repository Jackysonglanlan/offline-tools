import { markRaw, reactive, shallowRef } from "@vue/reactivity";

// Non-proxied reference to the active epub.js Book instance
export const activeBook = shallowRef(null); // 不用 Ref: epub 对象太大，里面的 key，会占用很多资源且没有任何边际收益

// Reactive reading state
// TODO: use this to replace QiuSettings, read from db
export const readerStore = reactive({
	title: "No book open",
	vWidth: 95, // vertical 模式下的页面宽度 %
	chapterDisplayed: false, // set true when epub.js trigger renderer:chapterDisplayed
	applyTick: 0,
	popup: true,
	sideToc: false,
});

// 传递到动态添加到 epub 页面的 js 文件，即 js/epub 中的文件
window.readerStore = readerStore;
window.activeBook = activeBook;

readerStore.notifyChapterDisplayed = () => {
	readerStore.chapterDisplayed = true;
	readerStore.applyTick++; // force trigger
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
