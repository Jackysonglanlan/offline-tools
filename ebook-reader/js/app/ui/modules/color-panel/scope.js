import { createApp, reactive } from "@vue/petite-vue";
import UIUtils from "@/app/reader/ui-mutators/utils.js";
import utils from "@/app/reader/utils.js";
import { createModal } from "../modal/scope.js";
import { injectColorPicker } from "./colorpicker.js";

export async function mountColorPanel(
	toolBarColorPanelBtnEl,
	modalEl,
	ctx,
	deps,
) {
	const colorPanelModal = await modal(ctx, deps);
	const modalApp = createApp({
		colorPanelModal,
	});
	modalApp.mount(modalEl);

	const toolBarColorPanelBtnApp = createApp({
		setColor: () => colorPanelModal.open(),
	});
	toolBarColorPanelBtnApp.mount(toolBarColorPanelBtnEl);

	// 第三方实现(直接修改 dom)，和 reactive 不兼容，所以直接 inject
	injectColorPicker(
		"color-picker",
		{
			colorSetter: (color) => {
				panelScope.setCustomColor(color);
			},
		},
		ctx,
	);

	ctx?.onDispose(() => {
		toolBarColorPanelBtnApp.unmount();
		modalApp.unmount();
	});
}

let panelScope;
async function modal(ctx, deps) {
	panelScope = colorPanelScope(ctx, deps);

	const modal = await createModal("modules/color-panel/template.html", {
		id: "color-panel-modal",
		title: "Color",
		contentTemplate: "#color-panel-template",
		contentState: panelScope,
		// onOpen 的参数就是 modal.open() 的参数
		onOpen() {
			//
		},
		actions: [
			{
				label: "Save",
				className: "",
				onClick() {
					panelScope.saveColor();
					modal.close("save");
				},
			},
			{
				label: "Cancel",
				onClick: () => modal.close("cancel"),
			},
		],
	});

	return modal;
}

function colorPanelScope(ctx, deps) {
	const state = reactive({
		selectedKind: null, // 'background' | 'font' | 'highlight' | null
		selectedSlot: null, // number | 'custom' | null
		selectedEl: null,
		customColors: {
			background: "#3a4",
			font: "#3a4",
		},
	});

	return {
		presetColors: {
			background: ["#f6ebd0", "#f1f3f4", "#f7f6f2", "#666"],
			font: ["#000", "#444", "#d3d3d3", "#e5e5e5"],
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

		customStyle(kind) {
			const color = state.customColors[kind];
			return color ? { backgroundColor: color } : null;
		},

		setCustomColor(color, kind = state.selectedKind) {
			if (!kind || state.selectedSlot !== "custom") return;
			state.customColors[kind] = color;
		},

		selectItem(kind, slot, event) {
			state.selectedKind = kind;
			state.selectedSlot = slot;
			state.selectedEl = event.currentTarget;
			state.selectedColor = this.presetColors[kind][slot];
		},

		saveColor() {
			const element = state.selectedEl;
			if (!element || !state.selectedKind) return;

			const color = state.selectedColor;

			if (state.selectedKind === "background") {
				UIUtils.setColor(color, "background");
			}

			if (state.selectedKind === "font") {
				UIUtils.setColor(color, "font");
			}

			// TODO: 以前的代码(见 https://github.com/qixiaoo/QiuReader)，待重构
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
			state.selectedKind = null;
			state.selectedSlot = null;
			state.selectedEl = null;
		},
	};
}
