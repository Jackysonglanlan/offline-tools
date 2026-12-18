import utils from "@/app/reader/utils.js";
import { getDefaultSettings } from "@/app/state/reader-store.js";

// TODO: change to EBookUIMutator

// WARNING: 因为要修改 ebook 中的 style，所以使用直接 dom 修改，无法使用 reactive
function UIUtils() {
	// body...
}

// 调整文档边距
//
// 因为 ebook 内容是直接通过 innerHTML 写到 iframe 中的，所以无法 reactive，只能直接修改
//
// WARNING:
//   由于每本书的 layout 不一样，所以如果书里面有其他地方对 width 的限制(比如内层还有个 div 装 content，且 width=500px)，则
//   最终的 width 会被书中 layout 约束
UIUtils.setMargins = (margin) => {
	const body = utils.ebookDoc().getElementsByTagName("body")[0];
	body.style.setProperty("margin", `${margin}%`, "important");
};

// TODO: refactory to reactive
UIUtils.setColor = (color, type) => {
	if (type === "background") {
		$$("body").style.backgroundColor = color;
		// $$(
		// 	".color-list.background .color-item.custom-color-item",
		// ).style.backgroundColor = color;
		localStorage.setItem("bg-color", color);
	}
	if (type === "font") {
		// $$(".color-list.font .color-item.custom-color-item").style.backgroundColor =
		// 	color;
		localStorage.setItem("font-color", color);
	}
};

UIUtils.resetStyle = () => {
	const defaultSettings = getDefaultSettings();
	UIUtils.setStyle({
		lineHeight: defaultSettings.LineHeight,
		letterSpacing: defaultSettings.LetterSpacing,
		wordSpacing: defaultSettings.WordSpacing,
		fontSize: defaultSettings.FontSize,
	});
};

UIUtils.setStyle = ({ lineHeight, letterSpacing, wordSpacing, fontSize }) => {
	// console.log(lineHeight, letterSpacing, wordSpacing, fontSize);

	const userStyleText = localStorage.getItem("stylesheet");

	const ebookDoc = utils.ebookDoc();
	if (!ebookDoc) {
		console.warn("[WARN] no ebook document to set style");
		return;
	}

	let docStyle;
	if (ebookDoc.getElementById("style-setting")) {
		docStyle = ebookDoc.getElementById("style-setting");
	} else {
		docStyle = ebookDoc.createElement("style");
		docStyle.id = "style-setting";
		ebookDoc.head.appendChild(docStyle);
	}
	const cssText = `
    h1, h2, h3, h4, h5, h6, a, article, cite, code, div, li, p, pre, span, table {
      font-size: ${fontSize}px !important;
      line-height: ${lineHeight}em !important;
      letter-spacing: ${letterSpacing} !important;
      word-spacing: ${wordSpacing} !important;
      color: ${localStorage.getItem("font-color")} !important;
    },
    img {
      max-width: 100% !important;
    },
  `;
	docStyle.innerHTML = cssText;

	let userStyle;
	if (ebookDoc.getElementById("user-style")) {
		userStyle = ebookDoc.getElementById("user-style");
	} else {
		userStyle = ebookDoc.createElement("style");
		userStyle.id = "user-style";
		ebookDoc.head.appendChild(userStyle);
	}
	userStyle.innerHTML = userStyleText;
};

export default UIUtils;
