function utils() {
	// body...
}

utils.getStyle = (element, property) => {
	return getComputedStyle(element, null).getPropertyValue(property);
};

utils.$ = (selector) => document.querySelectorAll(selector);
window.$ = utils.$;

utils.$$ = (selector) => document.querySelector(selector);
window.$$ = utils.$$;

/**
 * set ebook's <header><style>...</style></header>
 *
 * @param  {string} style css style like "body { padding: 0 !important;}"
 */
utils.setEbookHeaderStyle = (style) => {
	let styleEl = doc.getElementById("body-override");
	if (!styleEl) {
		styleEl = doc.createElement("style");
		styleEl.id = "body-override";
		doc.head.appendChild(styleEl);
	}
	styleEl.textContent = `
		  body {
		    padding: 0 !important;
		  }
		`;
};

utils.ebookFrame = () => {
	return document.querySelector("#epub-page iframe");
};

utils.ebookDoc = () => {
	return utils.ebookFrame()?.contentDocument;
};

// 锚点定位
utils.pageYScrollTo = (targetId) => {
	const target = utils.ebookDoc().getElementById(targetId);
	utils.ebookDoc().getElementsByTagName("body")[0].scrollTop =
		utils.getElementTop(target);
};

// 获取垂直滚动模式下滚动条距顶部的距离
utils.getYScroll = () => {
	console.log(utils.ebookDoc().getElementsByTagName("html")[0]);
	return utils.ebookDoc().getElementsByTagName("html")[0].scrollTop;
};

// 设置垂直滚动模式下滚动条距顶部的距离
utils.setYScroll = (posY) => {
	utils.ebookDoc().getElementsByTagName("body")[0].scrollTop = posY;
};

// 获取元素在页面的纵坐标
utils.getElementTop = (element) => {
	var actualTop = element.offsetTop;
	var current = element.offsetParent;
	while (current !== null) {
		actualTop += current.offsetTop;
		current = current.offsetParent;
	}
	return actualTop;
};

// 创建动态脚本
utils.createScript = (url) => {
	var script = document.createElement("script");
	script.type = "text/javascript";
	script.src = url;

	return script;
};

// 创建动态样式表
utils.createLink = (url) => {
	var link = document.createElement("link");
	link.rel = "stylesheet";
	link.type = "text/css";
	link.href = url;

	return link;
};

// 计算被隐藏的章节列表本来的高度元素的高度
utils.getListHeight = (element) => {
	return Array.from(element.childNodes)
		.filter((n) => {
			return n.nodeType === 1;
		})
		.reduce((acc, n) => {
			const dataHeight = n.getAttribute("data-height");
			const height = dataHeight
				? acc + parseFloat(dataHeight)
				: acc + n.offsetHeight;
			return height;
		}, 0);
};

export default utils;
