// QiuSettings对象保存设置信息，以JSON字符串存储在localStorage（键为settings）
((win) => {
	const QiuSettings = {};

	QiuSettings.DefaultVWidth = 95; // vertical 模式下的页面宽度 %
	QiuSettings.DefaultFontSize = 16; // px
	QiuSettings.DefaultLineHeight = 1.0; // em
	QiuSettings.DefaultLetterSpacing = 0.0; // px
	QiuSettings.DefaultWordSpacing = 0.0; // px

	QiuSettings.init = () => {
		const json = localStorage.getItem("settings");

		if (json && JSON.parse(json)) {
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
		} else {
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

	win.QiuSettings = QiuSettings;
})(window);
