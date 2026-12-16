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
	document.getElementsByClassName("main")[0].addEventListener("click", (e) => {
		const target = e.target,
			spineLen = book.spine.length,
			currentChapterPos = book.renderer.currentChapter.spinePos;

		if (target.classList?.contains("prev-page")) {
			if (currentChapterPos - 1 < 0) {
				alert("没有上一章了~");
				return;
			} else {
				book.displayChapter(currentChapterPos - 1);
			}
		}

		if (target.classList?.contains("next-page")) {
			if (currentChapterPos + 1 >= spineLen) {
				alert("没有下一章了~");
			} else {
				book.displayChapter(currentChapterPos + 1);
			}
		}
	});
}

Pagination.init = () => {
	//
};

export default Pagination;
