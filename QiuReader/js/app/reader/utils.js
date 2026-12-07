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

// 锚点定位
utils.pageYScrollTo = (targetId) => {
	var iframe = document.getElementById("full-page-iframe");
	var target = iframe.contentDocument.getElementById(targetId);
	iframe.contentWindow.document.getElementsByTagName("body")[0].scrollTop =
		utils.getElementTop(target);
};

// 获取垂直滚动模式下滚动条距顶部的距离
utils.getYScroll = (isPageMode) => {
	if (isPageMode) {
		return 0;
	}
	var iframe = document.getElementById("full-page-iframe");
	return iframe.contentWindow.document.getElementsByTagName("body")[0]
		.scrollTop;
};

// 设置垂直滚动模式下滚动条距顶部的距离
utils.setYScroll = (posY) => {
	var iframe = document.getElementById("full-page-iframe");
	iframe.contentWindow.document.getElementsByTagName("body")[0].scrollTop =
		posY;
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
