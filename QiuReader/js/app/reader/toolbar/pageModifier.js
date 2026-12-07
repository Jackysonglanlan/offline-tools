import QiuPen from "@/app/reader/highlight.js";
import Location from "@/app/reader/location.js";
import QiuSettings from "@/app/reader/toolbar/setting.js";
import utils from "@/app/reader/utils.js";
import { activeBook, readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

function PageModifier() {}

watch(
	() => [readerStore.title, activeBook.value],
	([title, book]) => {
		$$("head title").textContent = `Qiu: ${title}`;

		// 设置背景色
		const bgColor = localStorage.getItem("bg-color") && "#1f1f1f";
		setColor(bgColor, "background");

		// 设置字体色
		const fontColor = localStorage.getItem("font-color") && "#8b8b8b";
		setColor(fontColor, "font");

		// 设置高亮色
		const hlColor = localStorage.getItem("hl-color");
		hlColor && setColor(hlColor, "highlight");

		setMargins(
			readerStore.hLRMargin,
			readerStore.hTBMargin,
			readerStore.vWidth,
		);
	},
);

watch(
	() => [readerStore.hLRMargin, readerStore.hTBMargin, readerStore.vWidth],
	([hLRMargin, hTBMargin, vWidth]) => {
		setMargins(hLRMargin, hTBMargin, vWidth);
	},
);

function setColor(color, type) {
	if (type === "background") {
		$$("body").style.backgroundColor = color;
		$$(
			".color-list.background .color-item.custom-color-item",
		).style.backgroundColor = color;
		localStorage.setItem("bg-color", color);
	}
	if (type === "font") {
		$$(".color-list.font .color-item.custom-color-item").style.backgroundColor =
			color;
		localStorage.setItem("font-color", color);
	}
	if (type === "highlight") {
		const colors = color.split("$");
		const highlights = Array.from($(".select-menu .ann-color"));
		const hlColorItems = Array.from($(".highlight .color-item"));
		highlights.forEach((hl, i) => {
			hl.style.backgroundColor = colors[i];
			hlColorItems[i].style.backgroundColor = colors[i];
		});
		localStorage.setItem("hl-color", color);
	}
}

function setMargins(hLRMargin, hTBMargin, vWidth) {
	if (readerStore.isPageMode()) {
		const page = $$("#epub-page");
		page.style.left = page.style.right = hLRMargin;
		page.style.top = page.style.bottom = hTBMargin;
		return;
	}

	const bookHtml =
		$$("#full-page-iframe").contentDocument.getElementsByTagName("html")[0];
	bookHtml.style.width = `${vWidth}%`;
}

watch(
	() => [readerStore.pageMode, readerStore.applyTick],
	([pageMode]) => {
		if (readerStore.isPageMode()) {
			setHorizontalMode(readerStore.forceSinglePage);
			window.location.reload();
			return;
		}
		setVerticalMode();
	},
);

function setHorizontalMode() {
	const pageHorizontal = $$("#epub-page"),
		pageVertical = $$("#epub-page-vertical"),
		iframe = pageHorizontal.getElementsByTagName("iframe")[0];

	pageVertical.classList.add("hide");
	pageHorizontal.classList.remove("hide");

	activeBook.value.renderer.forceSingle(readerStore.forceSinglePage);
	PageModifier.setStyle();
	setMargins(readerStore.hLRMargin, readerStore.hTBMargin, readerStore.vWidth);

	QiuPen.create(iframe.contentWindow.document);
	QiuPen.load(activeBook.value);
}

// 由水平翻页切换到垂直滚动
function setVerticalMode() {
	const pageSingle = $$("#epub-page"),
		pageFull = $$("#epub-page-vertical"),
		iframe = document.getElementById("full-page-iframe"),
		indexNum = window.location.href.lastIndexOf("/"),
		pageUri = window.location.href.substring(0, indexNum);

	pageSingle.classList.add("hide");
	pageFull.classList.add("hide");

	iframe.contentDocument.head.innerHTML = activeBook.value.renderer.render
		.getDocumentElement()
		.getElementsByTagName("head")[0].innerHTML;
	iframe.contentDocument.body.innerHTML = activeBook.value.renderer.render
		.getDocumentElement()
		.getElementsByTagName("body")[0].innerHTML;

	const style = activeBook.value.renderer.render
		.getDocumentElement()
		.getElementsByTagName("body")[0].style.cssText;
	iframe.contentDocument.body.setAttribute("style", style);

	let link = utils.createLink(`${pageUri}/css/epub/single-page.css`);
	iframe.contentDocument.head.appendChild(link);
	link = utils.createLink(`${pageUri}/css/epub/common.css`);
	iframe.contentDocument.head.appendChild(link);
	pageFull.classList.remove("hide");

	PageModifier.setStyle();
	setMargins(readerStore.hLRMargin, readerStore.hTBMargin, readerStore.vWidth);

	// 为页面添加动态脚本
	let script = utils.createScript(`${pageUri}/js/epub/locate.js`);
	iframe.contentDocument.body.appendChild(script);
	script = utils.createScript(`${pageUri}/js/epub/selection.js`);
	iframe.contentDocument.body.appendChild(script);

	// 定位到上次阅读的地方
	const lastReadPosY = Location.getCurrentLocation().posY;
	if (lastReadPosY !== 0) {
		utils.setYScroll(lastReadPosY);
	}

	// 监听进度变化，记录进度信息
	iframe.contentWindow.onscroll = () => {
		Location.recordCurrentLocation(activeBook.value, false);
	};

	QiuPen.create(iframe.contentWindow.document);
	QiuPen.load(activeBook.value);
}

PageModifier.createPageModifier = (store, ctx) => {
	return {
		setMargins: setMargins,
		setStyle: PageModifier.setStyle,
	};
};

/// --------------- refactory end -------

// 由垂直滚动切换到水平翻页
PageModifier.setHorizontalMode = (isSinglePage) => {
	const pageHorizontal = $$("#epub-page"),
		pageVertical = $$("#epub-page-vertical"),
		iframe = pageHorizontal.getElementsByTagName("iframe")[0];

	pageVertical.classList.add("hide");
	pageHorizontal.classList.remove("hide");

	QiuSettings.setPageMode(true);
	QiuSettings.setForceSingle(isSinglePage);
	activeBook.value.renderer.forceSingle(isSinglePage);
	PageModifier.setStyle();
	PageModifier.setMargins();

	QiuPen.create(iframe.contentWindow.document);
	QiuPen.load(activeBook.value);
};

// 读取设置的边距配置信息来调整文档边距
PageModifier.setMargins = () => {
	if (readerStore.isPageMode()) {
		const page = $$("#epub-page");
		page.style.left = page.style.right = readerStore.hLRMargin;
		page.style.top = page.style.bottom = readerStore.hTBMargin;
		return;
	}

	const bookHtml =
		$$("#full-page-iframe").contentDocument.getElementsByTagName("html")[0];
	bookHtml.style.width = `${readerStore.vWidth}%`;
};

// 从 setting 读取样式并设置
PageModifier.setStyle = () => {
	const userStyleText = localStorage.getItem("stylesheet");
	let iframe, style, userStyle;

	if (readerStore.isPageMode()) {
		iframe = $$("#epub-page").firstElementChild.firstElementChild;
	} else {
		iframe = $$("#epub-page-vertical").firstElementChild;
	}

	if (iframe.contentDocument.getElementById("style-setting")) {
		style = iframe.contentDocument.getElementById("style-setting");
	} else {
		style = iframe.contentDocument.createElement("style");
		style.id = "style-setting";
		iframe.contentDocument.head.appendChild(style);
	}

	if (iframe.contentDocument.getElementById("user-style")) {
		userStyle = iframe.contentDocument.getElementById("user-style");
	} else {
		userStyle = iframe.contentDocument.createElement("style");
		userStyle.id = "user-style";
		iframe.contentDocument.head.appendChild(userStyle);
	}
	userStyle.innerHTML = userStyleText;

	let cssText = `
    h1, h2, h3, h4, h5, h6, a, article, cite, code, div, li, p, pre, span, table {
      font-size: ${QiuSettings.fontSize}px !important;
      line-height: ${QiuSettings.lineHeight}em !important;
      letter-spacing: ${QiuSettings.letterSpacing} !important;
      word-spacing: ${QiuSettings.wordSpacing} !important;
      color: ${localStorage.getItem("font-color")} !important;
    },
    img {
      max-width: 100% !important;
    },
  `;

	// 从设置面板来更换高亮颜色
	const colors = localStorage.getItem("hl-color");
	if (colors) {
		const classes = [
			".hl-red",
			".hl-yellow",
			".hl-green",
			".hl-blue",
			".hl-orange",
		];

		const colorStyle = colors
			?.split("$")
			.map((color, i) => {
				return `${classes[i]} {\n\tbackground-color: ${color} !important;\n}\n`;
			})
			.join("");

		cssText += colorStyle;
	}

	style.innerHTML = cssText;

	const fontSize = document.getElementsByClassName("font-size")[0];
	fontSize.textContent = `${QiuSettings.fontSize}px`;

	const lineHeight = document.getElementsByClassName("line-height")[0];
	lineHeight.textContent = `${Number.parseFloat(QiuSettings.lineHeight).toFixed(1)}em`;

	const letterSpacing = document.getElementsByClassName("letter-spacing")[0];
	letterSpacing.textContent = `${Number.parseFloat(QiuSettings.letterSpacing).toFixed(1)}px`;

	const wordSpacing = document.getElementsByClassName("word-spacing")[0];
	wordSpacing.textContent = `${Number.parseFloat(QiuSettings.wordSpacing).toFixed(1)}px`;
};

PageModifier.setColor = (color, type) => {
	if (type === "background") {
		$$("body").style.backgroundColor = color;
		$$(
			".color-list.background .color-item.custom-color-item",
		).style.backgroundColor = color;
		localStorage.setItem("bg-color", color);
	}
	if (type === "font") {
		$$(".color-list.font .color-item.custom-color-item").style.backgroundColor =
			color;
		localStorage.setItem("font-color", color);
	}
	if (type === "highlight") {
		const colors = color.split("$");
		const highlights = Array.from($(".select-menu .ann-color"));
		const hlColorItems = Array.from($(".highlight .color-item"));
		highlights.forEach((hl, i) => {
			hl.style.backgroundColor = colors[i];
			hlColorItems[i].style.backgroundColor = colors[i];
		});
		localStorage.setItem("hl-color", color);
	}
};

export default PageModifier;
