import { reactive } from "@vue/petite-vue";
import { createModal } from "../modal/scope.js";

export async function createBookMarkEditModal({ onSaveMeta } = {}) {
	const formState = reactive({
		name: "",
		id: 0,
	});

	const modal = await createModal(
		"modules/book-mark-edit-modal/template.html",
		{
			title: "Book Mark",
			contentTemplate: "#book-mark-edit-template",
			contentState: formState,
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
		},
	);

	return modal;
}
