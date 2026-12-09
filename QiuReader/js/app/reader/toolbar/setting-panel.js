import { defaultSettings, readerStore } from "@/app/state/reader-store.js";

function SettingPanel() {
	// body...
}

SettingPanel.init = () => {
	_initFontAndSpacing(document);

	_initStyle(document);

	_initOther(document);
};

function _initFontAndSpacing(document) {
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
		};
	}

	// 调整 font-size
	document
		.getElementsByClassName("font-size-control")[0]
		.addEventListener(
			"click",
			_handleSettingsBtn(
				"font-size-add",
				"font-size-reduce",
				readerStore.setFontSizeUp,
				readerStore.setFontSizeDown,
			),
		);

	// 调整 line-height
	document
		.getElementsByClassName("line-height-box")[0]
		.addEventListener(
			"click",
			_handleSettingsBtn(
				"line-height-add",
				"line-height-reduce",
				readerStore.setLineHeightUp,
				readerStore.setLineHeightDown,
			),
		);

	// 调整 letter-spacing
	document
		.getElementsByClassName("letter-spacing-box")[0]
		.addEventListener(
			"click",
			_handleSettingsBtn(
				"letter-spacing-add",
				"letter-spacing-reduce",
				readerStore.setLetterSpacingUp,
				readerStore.setLetterSpacingDown,
			),
		);

	// 调整 word-spacing
	document
		.getElementsByClassName("word-spacing-box")[0]
		.addEventListener(
			"click",
			_handleSettingsBtn(
				"word-spacing-add",
				"word-spacing-reduce",
				readerStore.setWordSpacingUp,
				readerStore.setWordSpacingDown,
			),
		);
}

function _initStyle(document) {
	// 重置样式
	$$("#restore-style").addEventListener("click", () => {
		localStorage.setItem("stylesheet", "");
		readerStore.reset_style();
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

	document.getElementById("toggle-popup").textContent = readerStore.popup
		? "enabled"
		: "disabled";

	// 对是否显示 popup 的设置
	document.getElementById("toggle-popup").addEventListener("click", () => {
		readerStore.popup = !readerStore.popup;
		const button = document.getElementById("toggle-popup");
		button.textContent = readerStore.popup ? "enabled" : "disabled";
	});
}

function _initOther(document) {
	// 调整页面左右边距
	function _modifyLRMargins(increase) {
		// none page mode

		// 原理: 通过修改 ebook 的 html width 值，来实现宽度调整
		//
		// WARNING:
		//   由于每本书的 layout 不一样，所以如果书里面有其他地方对 width 的限制(比如内层还有个 div 装 content，且 width=500px)，则
		//   最终的 width 会被书中 layout 约束

		// bookHtml 是 ebook 自己的 html 标签，嵌在 reader.html 的 full-page-iframe 中
		const bookHtml =
			$$("#full-page-iframe").contentDocument.getElementsByTagName("html")[0];
		let width = bookHtml.style.width
			? parseInt(bookHtml.style.width.replace("%", ""), 10)
			: defaultSettings.VWidth;

		// 因为设置的是 margin width，所以内容是 100 - margin
		if (increase)
			width = Math.max(100 - defaultSettings.VWidth, width - 1); // margin 最多到 10%，即 90% 内容宽度
		else width = Math.min(defaultSettings.VWidth, width + 1);

		bookHtml.style.width = `${width}%`;
		readerStore.vWidth = width;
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
		alert("Not allowed to adjust the top and bottom margins in scroll mode.");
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

export default SettingPanel;
