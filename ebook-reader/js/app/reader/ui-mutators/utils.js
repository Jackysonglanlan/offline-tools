import utils from "@/app/reader/utils.js";

// TODO: change to EBookUIMutator

// WARNING: 因为要修改 ebook 中的 style，所以使用直接 dom 修改，无法使用 reactive
function UIUtils() {
	// body...
}

// 调整文档边距
UIUtils.setMargins = (vWidth) => {
	const bookHtml = $$("#epub-page")
		.getElementsByTagName("iframe")[0]
		.contentDocument.getElementsByTagName("html")[0];

	const body = bookHtml.getElementsByTagName("body")[0];
	console.log(body.style);
	body.style.width = `${vWidth}%;`;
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
	if (type === "highlight") {
		const colors = color.split("$");
		const highlights = Array.from($(".select-menu .ann-color"));
		// const hlColorItems = Array.from($(".highlight .color-item"));
		highlights.forEach((hl, i) => {
			hl.style.backgroundColor = colors[i];
			// hlColorItems[i].style.backgroundColor = colors[i];
		});
		localStorage.setItem("hl-color", color);
	}
};

UIUtils.setStyle = (lineHeight, letterSpacing, wordSpacing, fontSize) => {
	const userStyleText = localStorage.getItem("stylesheet");

	const eBookVerticalPage = $$("#epub-page");
	if (!eBookVerticalPage) {
		return;
	}

	const iframe = $$("#epub-page").getElementsByTagName("iframe")[0];

	let style, userStyle;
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
};

export default UIUtils;
