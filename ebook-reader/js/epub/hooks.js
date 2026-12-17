import { activeBook } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

function EPubHooks() {
	//
}

watch(
	() => [activeBook.value],
	([book]) => {
		console.log(book);
		// addEPubHooks(book);
	},
);

function addEPubHooks(book) {
	// 翻页快捷键的事件处理程序
	EPUBJS.Hooks.register("beforeChapterDisplay").pageTurns = (
		callback,
		renderer,
	) => {
		const isFirefox = navigator.userAgent.indexOf("Firefox") !== -1;
		let lock = false;
		const arrowKeys = (e) => {
			e.preventDefault();
			if (lock) return;

			if (e.keyCode === 37 || e.keyCode === 38) {
				book.prevPage();
				lock = true;
				setTimeout(() => {
					lock = false;
				}, 100);
				return false;
			}

			if (e.keyCode === 39 || e.keyCode === 40) {
				book.nextPage();
				lock = true;
				setTimeout(() => {
					lock = false;
				}, 100);
				return false;
			}
		};

		const mouse = (e) => {
			e.preventDefault();
			if (lock) return;

			if (e.wheelDelta > 0) {
				book.prevPage();
				lock = true;
				setTimeout(() => {
					lock = false;
				}, 100);
				return false;
			}

			if (e.wheelDelta < 0) {
				book.nextPage();
				lock = true;
				setTimeout(() => {
					lock = false;
				}, 100);
				return false;
			}
		};

		const mouseFirefox = (e) => {
			e.preventDefault();
			if (lock) return;

			if (e.detail < 0) {
				book.prevPage();
				lock = true;
				setTimeout(() => {
					lock = false;
				}, 100);
				return false;
			}

			if (e.detail > 0) {
				book.nextPage();
				lock = true;
				setTimeout(() => {
					lock = false;
				}, 100);
				return false;
			}
		};

		renderer.doc.addEventListener("keydown", arrowKeys, false);

		if (isFirefox)
			renderer.doc.addEventListener("DOMMouseScroll", mouseFirefox, false);
		else renderer.doc.addEventListener("mousewheel", mouse, false);

		if (callback) callback();
	};
}

EPubHooks.init = () => {
	//
};

export default EPubHooks;
