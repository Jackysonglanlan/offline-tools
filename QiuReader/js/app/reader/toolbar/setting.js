// QiuSettings对象保存设置信息，以JSON字符串存储在localStorage（键为settings）

import utils from "@/app/reader/utils.js";

// 因为要 serialize 为 json，所以不能声明为 function
const QiuSettings = {};

QiuSettings.DefaultVWidth = 95; // vertical 模式下的页面宽度 %
QiuSettings.DefaultFontSize = 16; // px
QiuSettings.DefaultLineHeight = 1.0; // em
QiuSettings.DefaultLetterSpacing = 0.0; // px
QiuSettings.DefaultWordSpacing = 0.0; // px

function _initQiuSettings() {
	const json = localStorage.getItem("settings");

	if (json) {
		const o = JSON.parse(json);
		QiuSettings.pageMode = o.pageMode;
		QiuSettings.fontSize = o.fontSize;
		QiuSettings.sideToc = o.sideToc;
		QiuSettings.lineHeight = o.lineHeight;
		QiuSettings.letterSpacing = o.letterSpacing;
		QiuSettings.wordSpacing = o.wordSpacing;
		QiuSettings.popup = o.popup;
		QiuSettings.hLRMargin = o.hLRMargin || "80px"; // horizontal 模式下的左右边距
		QiuSettings.hTBMargin = o.hTBMargin || "60px"; // horizontal 模式下的上下边距
		QiuSettings.vWidth = o.vWidth1 || QiuSettings.DefaultVWidth;
		QiuSettings.forceSingle = !!o.forceSingle; // 是否启用强制单页
		return;
	}

	QiuSettings.pageMode = false;
	QiuSettings.fontSize = QiuSettings.DefaultFontSize;
	QiuSettings.sideToc = true;
	QiuSettings.lineHeight = QiuSettings.DefaultLineHeight;
	QiuSettings.letterSpacing = QiuSettings.DefaultLetterSpacing;
	QiuSettings.wordSpacing = QiuSettings.DefaultWordSpacing;
	QiuSettings.popup = true;
	QiuSettings.hLRMargin = "80px";
	QiuSettings.hTBMargin = "60px";
	QiuSettings.vWidth = QiuSettings.DefaultVWidth;
	QiuSettings.forceSingle = true;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
}

function _initPage(window, document) {
	// 设置为水平翻页——单页模式
	document.getElementById("horizontal").addEventListener("click", (ev) => {
		QiuSettings.setHorizontalMode(true);
		window.location.reload();
	});

	// 设置为水平翻页——双页模式
	document.getElementById("double-page").addEventListener("click", (ev) => {
		QiuSettings.setHorizontalMode(false);
		window.location.reload();
	});

	// 设置为垂直滚动翻页
	document
		.getElementById("vertical")
		.addEventListener("click", QiuSettings.setVerticalMode);
}

function _initFontAndSpacing(document, onSetPageStyle) {
	function _handleSettingsBtn(
		increaseBtnClass,
		decreaseBtnClass,
		onIncrease,
		onDecrease,
	) {
		return (e) => {
			const target = e.target;

			const addIcon =
				document.getElementsByClassName(increaseBtnClass)[0].firstElementChild;

			// 避免点击在icon上不能改变大小
			if (target.classList?.contains(increaseBtnClass) || target === addIcon) {
				onIncrease(addIcon);
			}

			const reduceIcon =
				document.getElementsByClassName(decreaseBtnClass)[0].firstElementChild;

			if (
				target.classList?.contains(decreaseBtnClass) ||
				target === reduceIcon
			) {
				onDecrease(reduceIcon);
			}

			onSetPageStyle();
		};
	}

	// 调整 font-size
	document.getElementsByClassName("font-size-control")[0].addEventListener(
		"click",
		_handleSettingsBtn(
			"font-size-add",
			"font-size-reduce",
			(incBtn) => {
				QiuSettings.setFontSize(Math.min(30, QiuSettings.fontSize + 1));
			},
			(decBtn) => {
				QiuSettings.setFontSize(Math.max(12, QiuSettings.fontSize - 1));
			},
		),
	);

	// 调整 line-height
	document.getElementsByClassName("line-height-box")[0].addEventListener(
		"click",
		_handleSettingsBtn(
			"line-height-add",
			"line-height-reduce",
			(incBtn) => {
				QiuSettings.setLineHeight(Math.min(5, QiuSettings.lineHeight + 0.1));
			},
			(decBtn) => {
				QiuSettings.setLineHeight(Math.max(0, QiuSettings.lineHeight - 0.1));
			},
		),
	);

	// 调整 letter-spacing
	document.getElementsByClassName("letter-spacing-box")[0].addEventListener(
		"click",
		_handleSettingsBtn(
			"letter-spacing-add",
			"letter-spacing-reduce",
			(incBtn) => {
				QiuSettings.setLetterSpacing(
					Math.min(10, QiuSettings.letterSpacing + 0.1),
				);
			},
			(decBtn) => {
				QiuSettings.setLetterSpacing(
					Math.max(-10, QiuSettings.letterSpacing - 0.1),
				);
			},
		),
	);

	// 调整 word-spacing
	document.getElementsByClassName("word-spacing-box")[0].addEventListener(
		"click",
		_handleSettingsBtn(
			"word-spacing-add",
			"word-spacing-reduce",
			(incBtn) => {
				QiuSettings.setWordSpacing(Math.min(10, QiuSettings.wordSpacing + 0.1));
			},
			(decBtn) => {
				QiuSettings.setWordSpacing(
					Math.max(-10, QiuSettings.wordSpacing - 0.1),
				);
			},
		),
	);
}

function _initStyle(document, onSetPageStyle, onSetPageMargins) {
	// 重置样式
	document.getElementById("restore-style").addEventListener("click", () => {
		QiuSettings.resetStyle();
		localStorage.setItem("stylesheet", "");
		onSetPageStyle();
		onSetPageMargins();
	});

	// 用户自定义样式表
	document
		.getElementById("import-stylesheet")
		.addEventListener("change", (e) => {
			const files = e.target.files;
			const reader = new FileReader();
			const type = "text";

			if (files[0].type.indexOf(type) === -1) {
				alert("Invalid file");
				return;
			}
			reader.readAsText(files[0]);
			files.length = 0;

			reader.onerror = () => {
				alert(
					`There is a error. Please try again. Error code: ${reader.error.code}.`,
				);
			};

			reader.onload = () => {
				alert("The stylesheet has been imported.");
				localStorage.setItem("stylesheet", reader.result);
				onSetPageStyle();
			};
		});

	// 对是否显示 popup 的设置
	document.getElementById("toggle-popup").addEventListener("click", () => {
		QiuSettings.setPopup(!QiuSettings.popup);
		const button = document.getElementById("toggle-popup");
		button.textContent = QiuSettings.popup ? "enabled" : "disabled";
	});
}

function _initOther(document) {
	// 调整页面左右边距
	function _modifyLRMargins(increase) {
		const pages = document.getElementsByClassName("page");

		if (QiuSettings.pageMode) {
			let left = parseInt(utils.getStyle(pages[0], "left"), 10);
			if (!increase) left = left > 80 ? left - 10 : left;
			else left += 10;
			pages[0].style.right = pages[0].style.left = `${left}px`;
			QiuSettings.setHLRMargin(`${left}px`);
			return;
		}

		// none page mode

		// 原理: 通过修改 ebook 的 html width 值，来实现宽度调整
		//
		// WARNING:
		//   由于每本书的 layout 不一样，所以如果书里面有其他地方对 width 的限制(比如内层还有个 div 装 content，且 width=500px)，则
		//   最终的 width 会被书中 layout 约束

		// bookHtml 是 ebook 自己的 html 标签，嵌在 reader.html 的 full-page-iframe 中
		const bookHtml = pages[1]
			.getElementsByTagName("iframe")[0]
			.contentDocument.getElementsByTagName("html")[0];
		let width = bookHtml.style.width
			? parseInt(bookHtml.style.width.replace("%", ""), 10)
			: QiuSettings.DefaultVWidth;

		// 因为设置的是 margin width，所以内容是 100 - margin
		if (increase)
			width = Math.max(100 - QiuSettings.DefaultVWidth, width - 1); // margin 最多到 10%，即 90% 内容宽度
		else width = Math.min(QiuSettings.DefaultVWidth, width + 1);

		bookHtml.style.width = `${width}%`;
		QiuSettings.setVWidth(width);
	}

	document
		.getElementById("reduce-lr-margin")
		.addEventListener("click", (ev) => {
			_modifyLRMargins(false);
		});

	document.getElementById("add-lr-margin").addEventListener("click", (ev) => {
		_modifyLRMargins(true);
	});

	// 调整页面上下边距
	function _modifyTBMargins(increase) {
		if (QiuSettings.pageMode) {
			const page = document.getElementsByClassName("page")[0];
			let top = parseInt(utils.getStyle(page, "top"), 10);
			if (!increase) top = top >= 10 ? top - 10 : top;
			else top += 10;
			page.style.top = page.style.bottom = `${top}px`;
			QiuSettings.setHTBMargin(`${top}px`);
		} else {
			alert("Not allowed to adjust the top and bottom margins in scroll mode.");
		}
	}

	document
		.getElementById("reduce-tb-margin")
		.addEventListener("click", (ev) => {
			_modifyTBMargins(false);
		});

	document.getElementById("add-tb-margin").addEventListener("click", (ev) => {
		_modifyTBMargins(true);
	});
}

function _initSettingPanel(window, document, onSetPageStyle, onSetPageMargins) {
	_initFontAndSpacing(document, onSetPageStyle);

	_initStyle(document, onSetPageStyle, onSetPageMargins);

	_initPage(window, document);

	_initOther(document);
}

let _book;
QiuSettings.init = (
	window,
	document,
	book,
	onSetPageStyle,
	onSetPageMargins,
) => {
	_book = book;
	_initQiuSettings();
	_initSettingPanel(window, document, onSetPageStyle, onSetPageMargins);
};

QiuSettings.setFontSize = (size) => {
	QiuSettings.fontSize = size;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setPageMode = (mode) => {
	QiuSettings.pageMode = mode;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setSideToc = (visiable) => {
	QiuSettings.sideToc = visiable;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setLineHeight = (lineHeight) => {
	QiuSettings.lineHeight = lineHeight;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setLetterSpacing = (letterSpacing) => {
	QiuSettings.letterSpacing = letterSpacing;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setWordSpacing = (wordSpacing) => {
	QiuSettings.wordSpacing = wordSpacing;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setPopup = (popup) => {
	QiuSettings.popup = popup;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setHLRMargin = (margin) => {
	QiuSettings.hLRMargin = margin;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setHTBMargin = (margin) => {
	QiuSettings.hTBMargin = margin;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setVWidth = (margin) => {
	QiuSettings.vWidth = margin;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.setForceSingle = (forceSingle) => {
	QiuSettings.forceSingle = forceSingle;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

QiuSettings.resetStyle = () => {
	QiuSettings.fontSize = QiuSettings.DefaultFontSize;
	QiuSettings.lineHeight = QiuSettings.DefaultLineHeight;
	QiuSettings.letterSpacing = QiuSettings.DefaultLetterSpacing;
	QiuSettings.wordSpacing = QiuSettings.DefaultWordSpacing;
	QiuSettings.hLRMargin = "80px";
	QiuSettings.hTBMargin = "60px";
	QiuSettings.vWidth = QiuSettings.DefaultVWidth;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
};

export default QiuSettings;
