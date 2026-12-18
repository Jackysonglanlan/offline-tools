import Location from "@/app/common/location.js";
import UIUtils from "@/app/reader/ui-mutators/utils.js";
import utils from "@/app/reader/utils.js";
import { activeBook, readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

export function register(ctx) {
	const stop = watch(readerStore.chapterFullyDisplayedSource, async ([_]) => {
		await initRender(activeBook.value);
	});

	ctx.onDispose(stop);
}

async function initRender(book) {
	const doc = utils.ebookDoc();
	if (!doc) return;

	initSetPageStyle(doc);

	await syncScrolledChapterHeights(book.rendition);
}

function measureChapterContentHeight(doc, iframe, view) {
	const html = doc?.documentElement;
	const body = doc?.body;
	if (!html || !body) return 0;

	const prevViewH = view?.style.height ?? "";
	const prevIframeH = iframe?.style.height ?? "";
	const prevHtmlH = html.style.height;
	const prevBodyH = body.style.height;

	// Collapse outer boxes briefly to avoid self-referential height inflation
	if (view) view.style.height = "0px";
	if (iframe) iframe.style.height = "0px";
	html.style.height = "auto";
	body.style.height = "auto";

	const bodyScrollH = body.scrollHeight;
	const bodyOffsetH = body.offsetHeight;
	const htmlOffsetH = html.offsetHeight;
	const htmlScrollH = html.scrollHeight;

	// Measure actual text/node extent inside <body>
	let rangeBottom = 0;
	try {
		const range = doc.createRange();
		range.selectNodeContents(body);
		const rect = range.getBoundingClientRect();
		const bodyRect = body.getBoundingClientRect();
		if (rect && rect.height > 0) {
			rangeBottom = Math.ceil(rect.bottom - bodyRect.top);
		}
	} catch {
		// Fallback if Range measurement fails on unusual nodes
	}

	// Restore inline heights
	if (view) view.style.height = prevViewH;
	if (iframe) iframe.style.height = prevIframeH;
	html.style.height = prevHtmlH;
	body.style.height = prevBodyH;

	const baseline = Math.max(bodyScrollH, bodyOffsetH, htmlOffsetH, rangeBottom);

	// Guard against runaway html.scrollHeight (e.g., book CSS/iframe quirk)
	if (htmlScrollH > baseline * 1.5 && htmlScrollH - baseline > 400) {
		return baseline || htmlScrollH;
	}

	return Math.max(baseline, htmlScrollH);
}

// 当调整了 font-size/line-height 之类的 style 以后，整个 doc 的高度会发生变化
// 这时需要重新计算 viewport 高度，否则会导致最底下的内容被遮挡或产生留白
async function syncScrolledChapterHeights(
	rendition,
	{ preserveScroll = true, padPx = 2 } = {},
) {
	const container = rendition?.viewport?.container;
	const scroller = container?.querySelector(".views-container") || container;
	const views = container?.querySelectorAll(".view-container") ?? [];
	if (!views.length) return;

	const prevScrollTop = scroller?.scrollTop ?? 0;
	const prevScrollHeight = scroller?.scrollHeight ?? 0;

	const measureAndApply = () => {
		Array.from(views)
			.map((view) => {
				const iframe = view.querySelector("iframe");
				const doc = iframe?.contentDocument;
				if (!iframe || !doc?.documentElement || !doc?.body) return null;

				const docHeight = measureChapterContentHeight(doc, iframe, view);
				return { view, iframe, docHeight: docHeight + padPx };
			})
			.forEach((item) => {
				if (!item || item.docHeight <= 0) return;

				const px = `${item.docHeight}px`;
				item.iframe.style.height = px;
				item.view.style.height = px;
			});
	};

	// Pass 1: flush after current style changes
	await new Promise((r) =>
		requestAnimationFrame(() => requestAnimationFrame(r)),
	);
	measureAndApply();

	rendition.updateLayout({});

	// Pass 2: re-measure after web fonts settle
	const firstDoc = views[0]?.querySelector("iframe")?.contentDocument;
	if (firstDoc?.fonts?.ready) {
		await firstDoc.fonts.ready;
		await new Promise((r) => requestAnimationFrame(r));
		measureAndApply();
	}

	if (preserveScroll && scroller && prevScrollHeight > 0) {
		const ratio = prevScrollTop / prevScrollHeight;
		const nextMax = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
		scroller.scrollTop = Math.min(
			nextMax,
			Math.round(ratio * scroller.scrollHeight),
		);
	}
}

function initSetPageStyle(doc) {
	const body = doc?.body;
	if (!body) return;

	// 有些 ebook 会设置它的 width 或 padding，导致 ebook 无法像 宽屏网页 那样浏览，这里把它们全部删除，这样即可实现 宽屏网页 效果
	if (body.style.getPropertyValue("width")) {
		body.style.removeProperty("width");
	}
	if (body.style.getPropertyValue("padding")) {
		body.style.removeProperty("padding");
	}

	if (body.style.getPropertyValue("background-color")) {
		const bgColor = localStorage.getItem("bg-color") || "#1f1f1f"; // background-color, dark theme
		body.style.setProperty("background-color", bgColor, "important");
	}

	UIUtils.setMargins(readerStore.margin);

	const fontColor = localStorage.getItem("font-color") || "#8b8b8b"; // font-color, dark theme
	UIUtils.setColor(fontColor, "font");

	// let styleEl = doc.getElementById("body-override");
	// if (!styleEl) {
	//  styleEl = doc.createElement("style");
	//  styleEl.id = "body-override";
	//  doc.head.appendChild(styleEl);
	// }
	// styleEl.textContent = `
	//   body {
	//     padding: 0 !important;
	//   }
	// `;

	// inject single page css to the ebook page
	const indexNum = window.location.href.lastIndexOf("/");
	const pageUri = window.location.href.substring(0, indexNum);
	doc.head.appendChild(utils.createLink(`${pageUri}/css/epub/single-page.css`));
	doc.head.appendChild(utils.createLink(`${pageUri}/css/epub/common.css`));

	// 监听进度变化，记录进度信息 TODO: 无效
	// iframe.contentWindow.onscroll = () => {
	// 	Location.recordCurrentLocation(book, false);
	// };

	// 滚动到上次阅读的地方
	const lastReadPosY = Location.getCurrentLocation().posY;
	if (lastReadPosY !== 0) {
		utils.setYScroll(lastReadPosY);
	}
	UIUtils.resetStyle();
}
