import { createApp, reactive } from "@vue/petite-vue";
import { Location } from "@/app/common/location.js";
import { readerStore } from "@/app/state/reader-store.js";

export const State = {
	bookMarkFlag: false, // 标记：是否可以开始书签跳转了
	anchorFlag: false, // 标记：是否可以开始判断锚点位置以定位
};

export async function mountTOC(ctx, tocEl, deps) {
	const scope = await tocSidebarScope(ctx, deps);
	const tocSideBar = createApp(scope);
	tocSideBar.mount(tocEl);

	ctx.onDispose(() => {
		tocSideBar.unmount();
	});

	return { tocSideBar };
}

function collectToc(toc) {
	if (!toc) return [];
	if (Array.isArray(toc)) return toc;
	if (Array.isArray(toc.toc)) return toc.toc;
	return [];
}

async function tocSidebarScope(ctx, { book }) {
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
		if (item.href) {
			const href = item.href;
			await displayChapter(book, href);
		}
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

async function displayChapter(book, tocHref) {
	// 跳转到上一次阅读的 chapter
	const loc = Location.getCurrentLocation(tocHref, localStorage);

	if (loc) {
		await restoreLocationExact(book.rendition, { cfi: loc, href: tocHref });
	} else {
		await book.rendition.display(tocHref);
	}

	State.anchorFlag = false;
}

async function restoreLocationExact(rendition, saved) {
	if (!rendition || !saved) return;

	// 去除 [p11] 这种非标准格式，epub.js 不支持，会导致直接跳回第一页
	const strippedCfi = saved.cfi ? saved.cfi.replace(/\[[^\]]+\]/g, "") : null;
	const target = strippedCfi || saved.href;

	if (target) {
		await rendition.display(target);
	}

	// Let chapter mount & typography/height sync finish before fine-tuning
	await new Promise((r) =>
		requestAnimationFrame(() => requestAnimationFrame(r)),
	);

	const container = rendition.viewport?.container;
	const scroller = container?.querySelector(".views-container") || container;
	const view =
		(saved.index != null &&
			container?.querySelector(`[data-index="${saved.index}"]`)) ||
		container?.querySelector(".view-container");

	if (!scroller || !view || typeof saved.chapterRatio !== "number") return;

	const viewTopInScroller =
		view.getBoundingClientRect().top -
		scroller.getBoundingClientRect().top +
		scroller.scrollTop;
	const viewHeight = view.getBoundingClientRect().height;

	console.log(viewHeight);

	if (viewHeight > 0) {
		const desiredTop = viewTopInScroller + viewHeight * saved.chapterRatio;
		const maxScroll = Math.max(
			0,
			scroller.scrollHeight - scroller.clientHeight,
		);
		scroller.scrollTop = Math.min(maxScroll, Math.max(0, desiredTop));
	}
}
