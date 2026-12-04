import QiuSettings from "@/app/reader/toolbar/setting.js";
import utils from "@/app/reader/utils.js";

function TOC() {}

TOC.side = {
	isVisible: false,
	bookMarkFlag: false, // 标记：是否可以开始书签跳转了
	anchorFlag: false, // 标记：是否可以开始判断锚点位置以定位
};

Object.defineProperty(TOC.side, "visible", {
	set: function (val) {
		this.isVisible = val;
		const main = document.getElementsByTagName("main")[0];
		val ? main.classList.add("toc-on") : main.classList.remove("toc-on");
	},
});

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

TOC.init = (document, book) => {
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
			const href = target.getAttribute("href");
			const previousHref = book.renderer.currentChapter.href;

			if (
				href.indexOf("#") !== -1 &&
				previousHref.indexOf(href.split("#")[0]) !== -1
			) {
				// 说明页面未切换，直接用锚点定位
				QiuSettings.pageMode
					? book.goto(href)
					: utils.pageYScrollTo(href.split("#")[1]); // 垂直滚动模式下需要定位到锚点位置
			} else {
				book.goto(href).then(() => {
					if (href.indexOf("#") !== -1 && QiuSettings.pageMode === false) {
						setTimeout(function () {
							// todo 让样式表生效后计算正确高度，能否优化？
							if (TOC.side.anchorFlag) {
								utils.pageYScrollTo(href.split("#")[1]);
								TOC.side.anchorFlag = false;
							} else {
								setTimeout(arguments.callee, 10);
							}
						}, 10);
					}
				});
			}

			e.preventDefault();
			// console.log(`${href} ${Location.getCurrentLocation()}`);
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
				TOC.setCollapseStyle(); // 设置折叠样式
			}
		}
	});
};

// 生成目录
TOC.generateToc = (chapters, collapse) => {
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
			li.appendChild(TOC.generateToc(item.subitems, true));
		}
	});

	return ul;
};

// 检查目录列表，根据其是否折叠来添加折叠样式
TOC.setCollapseStyle = () => {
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
};

export default TOC;
