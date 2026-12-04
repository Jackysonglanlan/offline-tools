import QiuPen from "@/app/reader/highlight.js";
import Pagination from "@/app/reader/pagination.js";
import TOC from "@/app/reader/toc.js";
import Toolbar from "@/app/reader/toolbar/index.js";
import PageModifier from "@/app/reader/toolbar/pageModifier.js";
import QiuSettings from "@/app/reader/toolbar/setting.js";
import utils from "@/app/reader/utils.js";

let copyText = ""; // 复制的文本内容

// 进入页面后的一系列初始化操作
function renderBookInit(ePub, bookDB, Location, afterBookInit) {
	const key = localStorage.getItem("reading"); // 获取存储在 localStorage 中的当前阅读书籍的 key
	// console.log(key);

	bookDB.open(() => {
		bookDB.getBook(
			key,
			(result) => {
				const page = document.getElementsByClassName("page")[0];
				const option = {
					bookPath: result.content,
					restore: false,
				};
				const book = ePub(option);

				PageModifier.init(book);
				Pagination.init(document, book);
				Toolbar.init(
					window,
					document,
					book,
					PageModifier.setStyle,
					PageModifier.setMargins,
				);
				QiuPen.init();

				book.getMetadata().then((metadata) => {
					utils.$$("head title").textContent = `Qiu: ${metadata.bookTitle}`;
				});

				// 生成目录
				book.getToc().then((toc) => {
					const ul = TOC.generateToc(toc, false);
					ul.classList.add("root-list"); // 'root-list' 用于标记根列表
					document.getElementsByClassName("toc")[0].appendChild(ul);

					TOC.init(document, book);
					TOC.setCollapseStyle(); // 设置折叠的样式
				});

				// 设置样式
				book.setStyle("background-color", "transparent"); // 背景透明

				// 设置背景色
				const bgColor = localStorage.getItem("bg-color") && "#1f1f1f";
				PageModifier.setColor(bgColor, "background");

				// 设置字体色
				const fontColor = localStorage.getItem("font-color") && "#8b8b8b";
				PageModifier.setColor(fontColor, "font");

				// 设置高亮色
				const hlColor = localStorage.getItem("hl-color");
				hlColor && PageModifier.setColor(hlColor, "highlight");

				// 根据设置确定按钮内容
				document.getElementById("toggle-popup").textContent = QiuSettings.popup
					? "enabled"
					: "disabled";

				// 设置单页或者双页
				book.renderer.forceSingle(QiuSettings.forceSingle);

				// 渲染
				book.renderTo(page);

				let initializing = true; // TODO 更好的方式？
				let pos;

				// 跳转到上一次阅读点
				if (Location.getCurrentLocation() != null) {
					pos = Location.getCurrentLocation();
					book.gotoCfi(pos.cfi);
				}

				// 设置边距
				PageModifier.setMargins();

				// 用户自定义设置
				book.on("renderer:chapterDisplayed", () => {
					if (initializing) {
						TOC.side.visible = QiuSettings.sideToc;
						QiuSettings.pageMode
							? PageModifier.setHorizontalMode(QiuSettings.forceSingle)
							: PageModifier.setVerticalMode(book);
						PageModifier.setStyle();
						if (
							!QiuSettings.pageMode &&
							Location.getCurrentLocation()?.posY !== 0
						) {
							utils.setYScroll(Location.getCurrentLocation().posY);
						}
						initializing = false;
					} else {
						QiuSettings.pageMode
							? PageModifier.setHorizontalMode(QiuSettings.forceSingle)
							: PageModifier.setVerticalMode(book);
						PageModifier.setStyle();
						TOC.side.bookMarkFlag = true;
						TOC.side.anchorFlag = true;
					}

					setTimeout(() => {
						// 在tocSide.visible已经设置为用户定义的状态之后再允许动画效果，避免出现toc栏闪动动画
						document
							.getElementsByTagName("main")[0]
							.classList.add("with-animation");
					}, 500);

					const indexNum = window.location.href.lastIndexOf("/");
					const pageUri = window.location.href.substring(0, indexNum);
					const link = utils.createLink(`${pageUri}/css/epub/common.css`);
					const script = utils.createScript(`${pageUri}/js/epub/selection.js`);
					const iframe = document.getElementsByTagName("iframe")[0];
					iframe.contentDocument.head.appendChild(link);
					iframe.contentDocument.body.appendChild(script);
				});

				// 监听进度变化，记录进度信息
				book.on("renderer:locationChanged", (locationCfi) => {
					// 避免初始化时覆盖历史阅览进度
					if (!initializing)
						Location.recordCurrentLocation(book, QiuSettings.pageMode); // 记录当前阅读进度
				});

				afterBookInit(book);
			},
			() => {
				alert("获取书籍信息失败，请返回首页重试！");
			},
		);
	});
}

// 解决复制粘贴问题的 hack
function fixCopyPaste(document) {
	document.addEventListener("keydown", (e) => {
		var key = e.keyCode || e.which;
		if (key === 67 && e.ctrlKey) {
			document.execCommand("copy", false, null);
		}
	});

	// 解决复制粘贴问题的 hack
	document.addEventListener("copy", (e) => {
		var iframe;
		if (QiuSettings.pageMode)
			iframe = document.getElementsByTagName("iframe")[0];
		else iframe = document.getElementsByTagName("iframe")[1];

		copyText =
			iframe.contentDocument.getSelection().toString() ||
			document.getSelection().toString();
		e.clipboardData.setData("text/plain", copyText);
		e.preventDefault(); // We want our data, not data from any selection, to be written to the clipboard
	});
}
fixCopyPaste(document);

import Location from "@/app/reader/location.js";
import epubHooks from "../epub/hooks.js";
import bookDB from "./common/bookDB.js";
import QiuModal from "./common/modal.js";

renderBookInit(ePub, bookDB, Location, epubHooks);

// 初始化模态框
QiuModal.init();
