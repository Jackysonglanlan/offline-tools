import { createApp, reactive } from "@vue/petite-vue";
import { mountColorPicker } from "@/app/reader/toolbar/colorpicker.js";
import UIUtils from "@/app/reader/ui-mutators/utils.js";
import utils from "@/app/reader/utils.js";

export function mountColorPanel(rootEl, deps, ctx) {
	const app = createApp({
		colorPanelScope: () => colorPanelScope(deps),
	});

	app.mount(rootEl);
	ctx.onDispose(() => app.unmount());

	mountColorPicker(
		"color-picker",
		{
			colorSetter: (color) => {
				const colorBox = $(".color-item.custom-color-item.selected")[0];
				if (colorBox) colorBox.style.backgroundColor = color;
			},
		},
		ctx,
	);

	return app;
}

function colorPanelScope(deps) {
	const state = reactive({
		selectedKind: null, // 'background' | 'font' | 'highlight' | null
		selectedSlot: null, // number | 'custom' | null
		selectedEl: null,
	});

	return {
		presetCounts: {
			background: 4,
			font: 4,
		},
		highlightClasses: [
			"bg-red",
			"bg-yellow",
			"bg-green",
			"bg-blue",
			"bg-orange",
		],

		isSelected(kind, slot) {
			return state.selectedKind === kind && state.selectedSlot === slot;
		},

		selectItem(kind, slot, event) {
			state.selectedKind = kind;
			state.selectedSlot = slot;
			state.selectedEl = event.currentTarget;
		},

		saveColor() {
			const element = state.selectedEl;
			if (!element || !state.selectedKind) return;

			const color = utils.getStyle(element, "background-color");

			if (state.selectedKind === "background") {
				UIUtils.setColor(color, "background");
			}

			if (state.selectedKind === "font") {
				UIUtils.setColor(color, "font");
			}

			if (state.selectedKind === "highlight") {
				const panelEl = element.closest("#color-panel");
				const items = Array.from(
					panelEl?.querySelectorAll(".highlight .color-item") ?? [],
				);
				const colors = items.map((c) => utils.getStyle(c, "background-color"));
				UIUtils.setColor(colors.join("$"), "highlight");
			}

			UIUtils.setStyle();
		},

		cancelColor() {
			console.log("obj");
			state.selectedKind = null;
			state.selectedSlot = null;
			state.selectedEl = null;
		},
	};
}

/*
function handleEvents(book) {
	// tool-bar 调色板（模态框）的事件处理程序
	document.getElementById("color-panel").addEventListener("click", (e) => {
		const target = e.target;

		if (target.classList.contains("color-item")) {
			const lis = $(".color-item");
			lis.forEach((value) => {
				value.classList.remove("selected");
			});
			target.classList.add("selected");
		}

		if (target.classList.contains("color-save")) {
			const element = $$(".color-item.selected");
			if (!element) return;

			const classList = element.parentNode.classList;
			const color = utils.getStyle(element, "background-color");

			if (classList.contains("background"))
				UIUtils.setColor(color, "background");

			if (classList.contains("font")) setColor(color, "font");

			if (classList.contains("highlight")) {
				colors = Array.from($(".highlight .color-item"));
				colors.forEach((c, i, arr) => {
					arr[i] = utils.getStyle(c, "background-color");
				});
				UIUtils.setColor(colors.join("$"), "highlight");
			}

			UIUtils.setStyle();
		}
	});

	// 为 select menu 绑定事件 TODO: 保留原始代码，尚未重写
	document
		.getElementById("select-menu")
		.addEventListener("click", function (e) {
			const target = e.target;

			const iframe = document.getElementById("full-page-iframe");

			let classArr, result;
			if (target.className.indexOf("ann-color") !== -1) {
				classArr = target.className.split(" ");
				classArr.forEach((item) => {
					if (item.indexOf("hl-") !== -1) {
						QiuPen.highlighter.highlightSelection(item);
						QiuPen.save(book);
					}
				});
			}
			if (target.className.indexOf("delete-hl") !== -1) {
				QiuPen.highlighter.unhighlightSelection();
				QiuPen.save(book);
			}
			if (target.className.indexOf("copy-text") !== -1) {
				result = iframe.contentWindow.document.execCommand("copy", false, null);
				!result ? console.log("failed to copy text to clipboard") : "";
			}
			if (target.className.indexOf("translate-text") !== -1) {
				result = iframe.contentDocument.getSelection().toString();
				// TODO
			}

			this.style.visibility = "hidden";
		});
}
*/
