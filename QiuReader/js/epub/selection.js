// 监听选中文本
document.addEventListener("mouseup", (e) => {
	var sel = window.getSelection();
	if (!sel.isCollapsed && window.parent.readerStore.enableHighlight)
		selected(e);
	else
		window.parent.document.getElementById("select-menu").style.visibility =
			"hidden";
});

// 选中文本后的事件处理程序
function selected(e) {
	const parentWin = window.parent,
		menu = parentWin.document.getElementById("select-menu"),
		tocSide = parentWin.document.getElementsByClassName("toc-side")[0];

	let x = e.clientX,
		y = e.clientY,
		tocSideWidth = parentWin.document.defaultView.getComputedStyle(
			tocSide,
			null,
		).width,
		menuHeight = parentWin.document.defaultView.getComputedStyle(
			menu,
			null,
		).height,
		menuWidth = parentWin.document.defaultView.getComputedStyle(
			menu,
			null,
		).width,
		screenHeight = parentWin.screen.availHeight,
		screenWidth = parentWin.screen.availWidth;

	x = parentWin.readerStore.sideToc ? x + parseInt(tocSideWidth, 10) : x;

	menuHeight = parseInt(menuHeight, 10);
	menuWidth = parseInt(menuWidth, 10);

	if (screenWidth - x < menuWidth) {
		menu.style.left = `${x - menuWidth}px`;
	} else {
		menu.style.left = `${x}px`;
	}
	if (screenHeight - y < menuHeight) {
		menu.style.top = `${y - menuHeight}px`;
	} else {
		menu.style.top = `${y}px`;
	}

	menu.style.visibility = "visible";
}

// 解决复制粘贴问题的 hack
document.addEventListener("keydown", (e) => {
	var key = e.keyCode || e.which;
	if (key === 67 && e.ctrlKey) {
		document.execCommand("copy", false, null);
	}
});
