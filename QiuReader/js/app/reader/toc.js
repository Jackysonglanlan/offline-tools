import QiuSettings from "@/app/reader/toolbar/setting.js";
import utils from "@/app/reader/utils.js";
import { activeBook, readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";
import UI from "@/app/utils/ui.js";

function TOC() {}

TOC.side = {
	isVisible: false,
	bookMarkFlag: false, // 标记：是否可以开始书签跳转了
	anchorFlag: false, // 标记：是否可以开始判断锚点位置以定位
};

TOC.init = () => {};

watch(
	() => [activeBook.value],
	([book]) => {
		book.getToc().then((toc) => {
			const ul = generateToc(toc, false);
			ul.classList.add("root-list"); // 'root-list' 用于标记根列表
			document.getElementsByClassName("toc")[0].appendChild(ul);

			render(document, book);
			handleUserDefinedSetting(book);
			setCollapseStyle(); // 设置折叠的样式
		});
	},
);

Object.defineProperty(TOC.side, "visible", {
	set: function (val) {
		this.isVisible = val;
		const main = document.getElementsByTagName("main")[0];
		val ? main.classList.add("toc-on") : main.classList.remove("toc-on");
	},
});

function handleUserDefinedSetting(book) {
	// 用户自定义设置
	book.on("renderer:chapterDisplayed", () => {
		TOC.side.visible = QiuSettings.sideToc;
		TOC.side.bookMarkFlag = true;
		TOC.side.anchorFlag = true;

		readerStore.changePageMode(
			readerStore.pageMode,
			true, // 强制 trigger 以通知发生了 renderer:chapterDisplayed，否则依赖此事件的页面不会刷新
		);

		setTimeout(() => {
			// 在tocSide.visible已经设置为用户定义的状态之后再允许动画效果，避免出现toc栏闪动动画
			document.getElementsByTagName("main")[0].classList.add("with-animation");
		}, 500);

		// const indexNum = window.location.href.lastIndexOf("/");
		// const pageUri = window.location.href.substring(0, indexNum);
		// const link = utils.createLink(`${pageUri}/css/epub/common.css`);
		// const script = utils.createScript(`${pageUri}/js/epub/selection.js`);
		// const iframe = $$("#epub-page").getElementsByTagName("iframe")[0];
		// iframe.contentDocument.head.appendChild(link);
		// iframe.contentDocument.body.appendChild(script);
	});
}

// 目录列表展开或折叠时改变其高度
//
// collapse: true则折叠，false则展开
function changeHeight(element, collapse) {
	element.style.height = collapse ? "0" : `${utils.getListHeight(element)}px`;

	// 下面的代码是为了解决由于transition造成的bug
	const li = element.parentNode;
	let liHeight = li.offsetHeight;
	liHeight = collapse
		? liHeight - utils.getListHeight(element)
		: liHeight + utils.getListHeight(element);
	li.setAttribute("data-height", `${liHeight}`); // 记录当前包含element的li元素应有的高度，以便element的父ul计算自己的高度

	let parentList = element.parentNode.parentNode;
	while (
		parentList.classList.contains("chapter-list") &&
		!parentList.classList.contains("root-list")
	) {
		parentList.style.height = `${utils.getListHeight(parentList)}px`;
		parentList = parentList.parentNode.parentNode;
	}
}

function render(document, book) {
	// toc-button
	document
		.getElementsByClassName("toc-button")[0]
		.addEventListener("click", (e) => {
			TOC.side.visible = !document
				.getElementsByTagName("main")[0]
				.classList.contains("toc-on");
			QiuSettings.setSideToc(TOC.side.isVisible);
		});

	// 点击目录列表项
	document.getElementsByClassName("toc")[0].addEventListener("click", (e) => {
		const target = e.target;
		if (
			target &&
			target.nodeName.toLocaleLowerCase() === "a" &&
			target.className.indexOf("chapter-url") !== -1
		) {
			e.preventDefault();
			// console.log(`${href} ${Location.getCurrentLocation()}`);

			const href = target.getAttribute("href");
			const previousHref = book.renderer.currentChapter.href;

			// 是否是页面内跳转，比如在左侧 TOC 菜单点击同一个 chapter 下面的 sub chapter
			const isInPageJump =
				href.includes("#") && previousHref.startsWith(href.split("#")[0]);

			// 页面内跳转，直接用锚点定位
			if (isInPageJump) {
				readerStore.isPageMode()
					? book.goto(href)
					: utils.pageYScrollTo(href.split("#")[1]); // 垂直滚动模式下需要定位到锚点位置

				return;
			}

			// ebook 的另一个 html 页，比如在左侧 TOC 菜单点击新的一个 chapter
			book.goto(href).then(async () => {
				if (href.indexOf("#") !== -1 && !readerStore.isPageMode()) {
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
						TOC.side.anchorFlag = false;
					}
				}
			});
		}
	});

	// 目录列表项折叠
	document.getElementsByClassName("toc")[0].addEventListener("click", (e) => {
		const target = e.target;
		if (target && target.className.indexOf("item-mark") !== -1) {
			const subChapList = target.parentNode.nextElementSibling;
			if (subChapList && subChapList.className.indexOf("chapter-list") !== -1) {
				// IE 不支持classList
				if (subChapList.classList.contains("collapse")) {
					subChapList.classList.remove("collapse");
					subChapList.classList.add("expand");
					changeHeight(subChapList, false);
				} else {
					subChapList.classList.remove("expand");
					subChapList.classList.add("collapse");
					changeHeight(subChapList, true);
				}
				e.preventDefault();
				setCollapseStyle(); // 设置折叠样式
			}
		}
	});
}

// 生成目录
function generateToc(chapters, collapse) {
	const str =
		'<div class="item-content"><i class="item-mark"></i><a class="chapter-url" href="{url}">{label}</a></div>';
	const ul = document.createElement("ul");

	ul.className = collapse ? "chapter-list collapse" : "chapter-list expand";
	ul.style.height = collapse ? "0" : "";

	chapters.forEach((item) => {
		const li = document.createElement("li");
		li.className = "chapter-list-item";

		const itemContent = str
			.replace("{url}", item.href)
			.replace("{label}", item.label);
		li.innerHTML = itemContent;
		ul.appendChild(li);

		// 若章节还有子章节，递归生成目录（默认目录折叠）
		if (item.subitems?.length) {
			li.appendChild(generateToc(item.subitems, true));
		}
	});

	return ul;
}

// 检查目录列表，根据其是否折叠来添加折叠样式
function setCollapseStyle() {
	const doc = document.getElementsByClassName("toc")[0],
		uls = document.getElementsByClassName("chapter-list");

	for (let i = 0; i < uls.length; i++) {
		if (uls[i].className.indexOf("root-list") !== -1) continue;
		const itemMark = uls[i].parentNode.firstElementChild.firstElementChild;
		if (uls[i].classList.contains("collapse")) {
			itemMark.classList.remove("expand");
			itemMark.classList.add("collapse");
		} else {
			itemMark.classList.remove("collapse");
			itemMark.classList.add("expand");
		}
	}
}

export default TOC;
