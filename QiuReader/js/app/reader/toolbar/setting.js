// QiuSettings对象保存设置信息，以JSON字符串存储在localStorage（键为settings）

// TODO: remove after merged to js/app/state/reader-store.js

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
		QiuSettings.fontSize = o.fontSize;
		QiuSettings.sideToc = o.sideToc;
		QiuSettings.lineHeight = o.lineHeight;
		QiuSettings.letterSpacing = o.letterSpacing;
		QiuSettings.wordSpacing = o.wordSpacing;
		QiuSettings.hLRMargin = o.hLRMargin || "80px"; // horizontal 模式下的左右边距
		QiuSettings.hTBMargin = o.hTBMargin || "60px"; // horizontal 模式下的上下边距
		QiuSettings.vWidth = o.vWidth1 || QiuSettings.DefaultVWidth;
		QiuSettings.forceSingle = !!o.forceSingle; // 是否启用强制单页
		return;
	}

	QiuSettings.fontSize = QiuSettings.DefaultFontSize;
	QiuSettings.sideToc = true;
	QiuSettings.lineHeight = QiuSettings.DefaultLineHeight;
	QiuSettings.letterSpacing = QiuSettings.DefaultLetterSpacing;
	QiuSettings.wordSpacing = QiuSettings.DefaultWordSpacing;
	QiuSettings.hLRMargin = "80px";
	QiuSettings.hTBMargin = "60px";
	QiuSettings.vWidth = QiuSettings.DefaultVWidth;
	QiuSettings.forceSingle = true;
	localStorage.setItem("settings", JSON.stringify(QiuSettings));
}

QiuSettings.init = () => {
	_initQiuSettings();
};

export default QiuSettings;
