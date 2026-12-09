import { createApp, reactive } from "@vue/petite-vue";
import utils from "@/app/reader/utils.js";
import { readerStore } from "@/app/state/reader-store.js";
import UI from "@/app/utils/ui.js";

export const State = {
	bookMarkFlag: false, // 标记：是否可以开始书签跳转了
	anchorFlag: false, // 标记：是否可以开始判断锚点位置以定位
};

export function mountTOC(ctx, tocEl, deps) {
	const tocSideBar = createApp(tocSidebarScope(ctx, deps));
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

function tocSidebarScope(ctx, { book }) {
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

	const handleSelectChapter = (item) => {
		if (item.href) {
			const href = item.href;
			displayChapter(book, href);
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

	if (book?.getToc) {
		book.getToc().then((toc) => {
			state.chapters = collectToc(toc);
		});
	}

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

function displayChapter(book, tocHref) {
	// console.log(`${href} ${Location.getCurrentLocation()}`);

	const href = tocHref;
	const previousHref = book.renderer.currentChapter.href;

	// 是否是页面内跳转，比如在左侧 TOC 菜单点击同一个 chapter 下面的 sub chapter
	const isInPageJump =
		href.includes("#") && previousHref.startsWith(href.split("#")[0]);

	// 页面内跳转，直接用锚点定位
	if (isInPageJump) {
		utils.pageYScrollTo(href.split("#")[1]); // 定位到锚点位置
		return;
	}

	// ebook 的另一个 html 页，比如在左侧 TOC 菜单点击新的一个 chapter
	book.goto(href).then(async () => {
		if (!href.includes("#")) {
			return;
		}

		const waitAfterFrames = async (minFrames, maxFrames, signal) => {
			for (let frame = 0; frame < maxFrames; frame++) {
				signal?.throwIfAborted();

				// Always let at least `minFrames` paint before acting
				await UI.nextAnimationFrame(signal);
				signal?.throwIfAborted();

				if (frame + 1 >= minFrames) {
					return true;
				}
			}

			return false;
		};

		const anchorId = href.split("#")[1];
		if (anchorId) {
			await waitAfterFrames(3, 60); // maxFrames 60: ~1s at 60fps
			utils.pageYScrollTo(anchorId);
			State.anchorFlag = false;
		}
	});
}
