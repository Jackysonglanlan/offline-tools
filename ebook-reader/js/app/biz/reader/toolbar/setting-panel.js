import { createApp, reactive } from "@vue/petite-vue";
import QiuTab from "@/app/biz/reader/toolbar/tab.js";
import { getDefaultSettings, readerStore } from "@/app/state/reader-store.js";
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
		let margin = readerStore.margin;
		if (!isIncrease) margin = Math.max(0, margin - 1);
		else margin = Math.min(10, margin + 1);

		readerStore.margin = margin;
	};

	return {
		modifyLRMargins,
	};
}
