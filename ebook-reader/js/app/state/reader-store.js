import { reactive, shallowRef } from "@vue/reactivity";
import { triggerableField } from "@/app/state/triggerable-field.js";

// Non-proxied reference to the active epub.js Book instance
export const activeBook = shallowRef(null); // 不用 Ref: epub 对象太大，里面的 key，会占用很多资源且没有任何边际收益

const defaultSettings = {
	Margin: 1, // vertical 模式下的 margin 宽度 %
	FontSize: 16, // px
	LineHeight: 1.4, // em
	LetterSpacing: 0.0, // px
	WordSpacing: 0.0, // px
};

export function getDefaultSettings() {
	return Object.assign({}, defaultSettings);
}

// Reactive reading state
// TODO: read from db
export const readerStore = reactive({
	margin: defaultSettings.Margin, // vertical 模式下的页面宽度 %
	fontSize: defaultSettings.FontSize, // pxx
	lineHeight: defaultSettings.LineHeight, // em
	letterSpacing: defaultSettings.LetterSpacing, // px
	wordSpacing: defaultSettings.WordSpacing, // px

	style: false,

	// set when ebook chapter is fully finish rendering
	//
	// WARNING: 在 chapter 内容完全显示在 viewport 后才能触发，这意味着: 这时 chapter 的 style(比如 width/height) 已计算完成
	chapterFullyDisplayed: false,

	sideToc: true,
});

triggerableField(readerStore, "margin", defaultSettings.Margin);
triggerableField(readerStore, "style", false);
triggerableField(readerStore, "chapterFullyDisplayed", false);

// 传递到动态添加到 epub 页面的 js 文件，即 js/epub 中的文件
window.readerStore = readerStore;
window.activeBook = activeBook;

// 下面 fontSize 等属性在 js/app/reader/ui-mutators/change-style.js 中被 watch，用以调整 style

readerStore.setFontSizeUp = () => {
	readerStore.fontSize = Math.min(30, readerStore.fontSize + 1);
};
readerStore.setFontSizeDown = () => {
	readerStore.fontSize = Math.max(12, readerStore.fontSize - 1);
};

readerStore.setLineHeightUp = () => {
	readerStore.lineHeight = Math.min(5, readerStore.lineHeight + 0.1);
};
readerStore.setLineHeightDown = () => {
	readerStore.lineHeight = Math.max(0, readerStore.lineHeight - 0.1);
};

readerStore.setLetterSpacingUp = () => {
	readerStore.letterSpacing = Math.min(10, readerStore.letterSpacing + 0.1);
};
readerStore.setLetterSpacingDown = () => {
	readerStore.letterSpacing = Math.max(-10, readerStore.letterSpacing - 0.1);
};

readerStore.setWordSpacingUp = () => {
	readerStore.wordSpacing = Math.min(10, readerStore.wordSpacing + 0.1);
};
readerStore.setWordSpacingDown = () => {
	readerStore.wordSpacing = Math.max(-10, readerStore.wordSpacing - 0.1);
};

export async function openBook(epubFile) {
	//  Clean up any previously open book in one centralized place
	if (activeBook?.value) {
		activeBook.value.destroy();
		activeBook.value = null;
	}

	const book = window.ePub(epubFile);

	return book;
}
