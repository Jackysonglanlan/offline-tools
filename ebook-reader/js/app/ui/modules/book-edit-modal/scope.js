import { reactive } from "@vue/petite-vue";
import { createModal } from "../modal/scope.js";

export async function createBookEditModal(ctx, { onSaveMeta } = {}) {
	const formState = reactive({
		name: "",
		author: "",
		bookKey: 0,
	});

	const modal = await createModal("modules/book-edit-modal/template.html", {
		id: "edit-book-info",
		title: "Information",
		contentTemplate: "#book-edit-content-template",
		contentState: formState,
		// onOpen 的参数就是 modal.open() 的参数
		onOpen({ name, author, key }) {
			formState.name = name;
			formState.author = author;
			formState.bookKey = key;
		},
		actions: [
			{
				label: "Save",
				className: "",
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
