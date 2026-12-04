import { markRaw, reactive, shallowRef } from "@vue/reactivity";

// Non-proxied reference to the active epub.js Book instance
export const activeBook = shallowRef(null); // 不用 Ref: epub 对象太大，里面的 key，会占用很多资源且没有任何边际收益

// Reactive reading state
export const readerSession = reactive({
	title: "No book open",
});

export async function openBook(epubOption) {
	// 1. Clean up any previously open book in one centralized place
	if (activeBook.value) {
		activeBook.value.destroy();
		activeBook.value = null;
	}

	// 2. Wrap instance with markRaw so Vue never proxies internal iframes/ZIP buffers
	const book = markRaw(window.ePub(epubOption));

	const metadata = await book.getMetadata();

	readerSession.title = metadata.bookTitle || "Untitled Book";
	activeBook.value = book; // Triggers all reactive subscribers atomically

	return book;
}
