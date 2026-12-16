import { createApp, reactive } from "@vue/petite-vue";
import QiuTab from "@/app/reader/toolbar/tab.js";
import utils from "@/app/reader/utils.js";
import { defaultSettings, readerStore } from "@/app/state/reader-store.js";
import { createSettingsModal } from "@/app/ui/modules/settings-modal/scope.js";

export async function mountSettingsPanel(
	toobarOpenPanelBtnEl,
	modalEl,
	ctx,
	deps,
) {
	const settingsScope = await createPanelScope(ctx, deps);
	const modalApp = createApp(settingsScope);
	modalApp.mount(modalEl);

	const btnApp = createApp({
		toggleSettingsPanel: () => settingsScope.settingsModal.open(),
	});
	btnApp.mount(toobarOpenPanelBtnEl);

	new QiuTab("setting-tab");

	ctx?.onDispose(() => {
		btnApp.unmount();
		modalApp.unmount();
	});

	return { btnApp, modalApp };
}

async function createPanelScope(ctx, deps) {
	const { modal, state } = await createSettingsModal(ctx, deps);

	return {
		settingsModal: modal,
		...fontAndSpacingScope(state),
		...styleScope(state),
		...otherScope(state),
	};
}

function fix1Float(num) {
	return Number.parseFloat(num).toFixed(1);
}

function fontAndSpacingScope(state) {
	return {
		fontSizeUp: () => {
			readerStore.setFontSizeUp();
			state.fontSize = readerStore.fontSize;
		},
		fontSizeDown: () => {
			readerStore.setFontSizeDown();
			state.fontSize = readerStore.fontSize;
		},

		lineHeightUp: () => {
			readerStore.setLineHeightUp();
			state.lineHeight = fix1Float(readerStore.lineHeight);
		},
		lineHeightDown: () => {
			readerStore.setLineHeightDown();
			state.lineHeight = fix1Float(readerStore.lineHeight);
		},

		letterSpacingUp: () => {
			readerStore.setLetterSpacingUp();
			state.letterSpacing = fix1Float(readerStore.letterSpacing);
		},
		letterSpacingDown: () => {
			readerStore.setLetterSpacingDown();
			state.letterSpacing = fix1Float(readerStore.letterSpacing);
		},

		wordSpacingUp: () => {
			readerStore.setWordSpacingUp();
			state.wordSpacing = fix1Float(readerStore.wordSpacing);
		},
		wordSpacingDown: () => {
			readerStore.setWordSpacingDown();
			state.wordSpacing = fix1Float(readerStore.wordSpacing);
		},
	};
}

function styleScope(state) {
	return {
		restoreStyle: () => {
			localStorage.setItem("stylesheet", "");
			readerStore.reset_style();
		},
		importStylesheet: (file) => {
			const reader = new FileReader();
			const type = "text";

			if (file.type.indexOf(type) === -1) {
				alert("Invalid file");
				return;
			}
			reader.readAsText(file);

			reader.onerror = () => {
				alert(
					`There is a error. Please try again. Error code: ${reader.error.code}.`,
				);
			};

			reader.onload = () => {
				alert("The stylesheet has been imported.");
				localStorage.setItem("stylesheet", reader.result);
				onSetPageStyle();
			};
		},
	};
}

function otherScope(state) {
	// 调整页面左右边距
	const modifyLRMargins = (isIncrease) => {
		// 原理: 通过修改 ebook 的 html width 值，来实现宽度调整
		//
		// 因为 ebook 内容是直接通过 innerHTML 写到 iframe 中的，所以无法 reactive，只能直接修改
		//
		// WARNING:
		//   由于每本书的 layout 不一样，所以如果书里面有其他地方对 width 的限制(比如内层还有个 div 装 content，且 width=500px)，则
		//   最终的 width 会被书中 layout 约束

		// bookHtml 是 ebook 自己的 html 标签，嵌在 reader.html 的 full-page-iframe 中
		const bookHtml =
			$$("#full-page-iframe").contentDocument.getElementsByTagName("html")[0];
		let width = bookHtml.style.width
			? parseInt(bookHtml.style.width.replace("%", ""), 10)
			: defaultSettings.VWidth;

		// 因为设置的是 margin width，所以内容是 100 - margin
		if (isIncrease)
			width = Math.max(100 - defaultSettings.VWidth, width - 1); // margin 最多到 10%，即 90% 内容宽度
		else width = Math.min(defaultSettings.VWidth, width + 1);

		bookHtml.style.width = `${width}%`;
		readerStore.vWidth = width;
	};

	return {
		toggleHighlight: () => {
			readerStore.enableHighlight = !readerStore.enableHighlight;
			state.enableHighlight = readerStore.enableHighlight;
		},

		modifyLRMargins,
	};
}
