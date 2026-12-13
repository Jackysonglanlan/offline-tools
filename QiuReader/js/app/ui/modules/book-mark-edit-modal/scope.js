import { reactive } from "@vue/petite-vue";
import { createModal } from "../modal/scope.js";
import { ensureTemplateMounted } from "../template-loader.js";

const CONTENT_HTML_URL = new URL("./template.html", import.meta.url);
const SHELL_HTML_URL = new URL("../modal/template.html", import.meta.url);

export async function createBookMarkEditModal({ onSaveMeta } = {}) {
	await Promise.all([
		ensureTemplateMounted(SHELL_HTML_URL, "modal-template"),
		ensureTemplateMounted(CONTENT_HTML_URL, "book-info-content-template"),
	]);

	const formState = reactive({
		name: "",
		id: 0,
	});

	const modal = createModal({
		id: "book-mark-edit-template",
		title: "Book Mark",
		contentTemplate: "#book-mark-edit-template",
		contentState: formState,
		dismissible: false,
		onOpen({ name, id }) {
			formState.name = name ?? "";
			formState.id = id ?? 0;
		},
		actions: [
			{
				label: "Save",
				className: "book-mark-save",
				onClick() {
					onSaveMeta?.(formState);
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
