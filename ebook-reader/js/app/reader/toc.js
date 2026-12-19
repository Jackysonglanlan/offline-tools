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

		chapters: [],
		// Track expanded sub-branch keys, default matches `collapse = true` on subitems
		expandedMap: {},
	});

	State.bookMarkFlag = true;
	State.anchorFlag = true;

	state.isTOCOpen = true;

	const getKey = (item) =>
		item?.id || `${item?.href ?? ""}::${item?.label ?? ""}`;

	const isExpanded = (item) => Boolean(item && state.expandedMap[getKey(item)]);

	const isCollapsed = (parentItem) => !isExpanded(parentItem);

	const toggleSubitems = (item) => {
		const key = getKey(item);
		state.expandedMap[key] = !state.expandedMap[key];
	};

	const handleSelectChapter = async (item) => {
		await displayChapter(book, item);
	};

	// Recursive component factory for Petite-Vue sub-scopes
	function TocBranch(items, isRoot, parentItem) {
		return {
			$template: "#toc-branch-template", // $template is a special key on a scope object to reuse the template
			items,
			isRoot,
			parentItem,
			isExpanded,
			isCollapsed,
			toggleSubitems,
			handleSelectChapter,
			TocBranch,
		};
	}

	const toc = await book.loaded.navigation;
	state.chapters = collectToc(toc);

	return {
		// toc-button
		get isTOCOpen() {
			return state.isTOCOpen;
		},
		toggleTOC: () => {
			state.isTOCOpen = !state.isTOCOpen;
			readerStore.sideToc = state.isTOCOpen;
		},

		// toc-side
		get chapters() {
			return state.chapters;
		},
		TocBranch,
	};
}

function collectToc(toc) {
	if (!toc) return [];
	if (Array.isArray(toc)) return toc;
	if (Array.isArray(toc.toc)) return toc.toc;
	return [];
}

async function displayChapter(book, tocItem) {
	const tocHref = tocItem.bind;

	// 跳转到上一次阅读的 chapter
	const loc = Location.getCurrentLocation(tocHref, localStorage);

	const target = Location.normalizeLocation(tocHref, loc);

	await book.rendition.display(target);

	State.anchorFlag = false;
}
