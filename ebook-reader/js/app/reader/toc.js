import { createApp, reactive } from "@vue/petite-vue";
import { Location } from "@/app/common/location.js";
import { readerStore } from "@/app/state/reader-store.js";

export const State = {
	bookMarkFlag: false, // 标记：是否可以开始书签跳转了
	anchorFlag: false, // 标记：是否可以开始判断锚点位置以定位
};

export async function createTOCScope(ctx, { book }) {
	const state = reactive({
		isTOCOpen: true,
	});

	State.bookMarkFlag = true;
	State.anchorFlag = true;

	const handleSelectChapter = async (item) => {
		await displayChapter(book, item);
	};

	// Build <wa-tree-item> nodes recursively in plain DOM, then let Petite-Vue bind
	// only leaf/click handlers
	function createTocItem(item) {
		const el = document.createElement("wa-tree-item");
		if (item._expanded) el.expanded = true;
		el.id = item.href;

		const chapterTitleEl = document.createElement("span");
		chapterTitleEl.className = "chapter-url";
		chapterTitleEl.textContent = item.label;
		el.appendChild(chapterTitleEl);

		if (Array.isArray(item.subitems) && item.subitems.length > 0) {
			for (const child of item.subitems) {
				el.appendChild(createTocItem(child));
			}
		}
		return el;
	}

	const toc = await book.loaded.navigation;
	const chapters = collectToc(toc);

	function mountTocTree(treeEl) {
		treeEl.addEventListener("wa-selection-change", (e) => {
			const tocHref = e.detail.selection.at(0)?.id;
			handleSelectChapter(tocHref);
		});

		const nodes = chapters.map(createTocItem);
		treeEl.replaceChildren(...nodes);
	}

	return {
		// toc-button
		get isTOCOpen() {
			return state.isTOCOpen;
		},
		toggleTOC: () => {
			state.isTOCOpen = !state.isTOCOpen;
			readerStore.sideToc = state.isTOCOpen;

			// 隐藏 TOC 边栏: ebook page size 改变 -> epub.js 重新计算 page size 并设置 width/padding
			// 所以等价于整个 page 重新显示
			setTimeout(() => {
				readerStore.force_chapterFullyDisplayed();
			}, 50);
		},

		// toc-tree
		get chapters() {
			return chapters;
		},
		mountTocTree,
	};
}

function collectToc(toc) {
	if (!toc) return [];
	if (Array.isArray(toc)) return toc;
	if (Array.isArray(toc.toc)) return toc.toc;
	return [];
}

async function displayChapter(book, tocHref) {
	// 跳转到上一次阅读的 chapter
	const loc = Location.getCurrentLocation(tocHref, localStorage);

	const target = Location.normalizeLocation(tocHref, loc);

	await book.rendition.display(target);

	State.anchorFlag = false;
}
