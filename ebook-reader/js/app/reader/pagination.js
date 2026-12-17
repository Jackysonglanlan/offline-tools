import { activeBook } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

// 翻页按钮
function Pagination() {}

watch(
	() => [activeBook.value],
	([book]) => {
		handleEvent(book);
	},
);

function handleEvent(book) {
	document
		.getElementsByClassName("main")[0]
		.addEventListener("click", async (e) => {
			const target = e.target;

			if (target.classList?.contains("prev-page")) {
				const ret = await book.rendition.prev();
				e.preventDefault();
				if (!ret) {
					alert("没有上一章了~");
					return;
				}
			}

			if (target.classList?.contains("next-page")) {
				const ret = await book.rendition.next();
				e.preventDefault();

				if (!ret) {
					alert("没有下一章了~");
				}
			}
		});
}

Pagination.init = () => {
	//
};

export default Pagination;
