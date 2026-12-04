// 翻页按钮
function Pagination() {}

Pagination.init = (document, book) => {
	document.getElementsByClassName("main")[0].addEventListener("click", (e) => {
		const target = e.target,
			spineLen = book.spine.length,
			currentChapterPos = book.renderer.currentChapter.spinePos;

		if (target.classList?.contains("prev-page")) {
			if (QiuSettings.pageMode) {
				book.prevPage();
			} else {
				if (currentChapterPos - 1 < 0) {
					alert("没有上一章了~");
					return;
				} else {
					book.displayChapter(currentChapterPos - 1);
				}
			}
		}

		if (target.classList?.contains("next-page")) {
			if (QiuSettings.pageMode) {
				book.nextPage();
			} else {
				if (currentChapterPos + 1 >= spineLen) {
					alert("没有下一章了~");
				} else {
					book.displayChapter(currentChapterPos + 1);
				}
			}
		}
	});
};

export default Pagination;
