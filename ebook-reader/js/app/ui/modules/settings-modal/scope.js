import { reactive } from "@vue/petite-vue";
import { getDefaultSettings } from "@/app/state/reader-store.js";
import { createModal } from "../modal/scope.js";

export async function createSettingsModal(ctx, deps) {
	const defaultSettings = getDefaultSettings();
	const state = reactive({
		fontSize: defaultSettings.FontSize,
		lineHeight: defaultSettings.LineHeight,
		letterSpacing: defaultSettings.LetterSpacing,
		wordSpacing: defaultSettings.WordSpacing,
	});

	const modal = await createModal("modules/settings-modal/template.html", {
		id: "settings",
		title: "Settings",
		contentTemplate: "#settings-template",
		contentState: state,
		// onOpen 的参数就是 modal.open() 的参数
		onOpen() {
			//
		},
		actions: [
			{
				label: "Save",
				className: "",
				onClick() {
					modal.close("save");
				},
			},
			{
				label: "Cancel",
				onClick: () => modal.close("cancel"),
			},
		],
	});

	return { modal, state };
}
