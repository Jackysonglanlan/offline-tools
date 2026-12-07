import QiuPen from "@/app/reader/highlight.js";
import QiuColorPicker from "@/app/reader/toolbar/colorpicker.js";
import PageModifier from "@/app/reader/toolbar/pageModifier.js";
import utils from "@/app/reader/utils.js";
import { activeBook, readerStore } from "@/app/state/reader-store.js";
import { watch } from "@/app/state/watch.js";

function ColorPanel() {}

watch(
	() => [activeBook.value],
	([book]) => {
		renderBookPage(book);
	},
);

function renderBookPage(book) {
	// tool-bar 调色板（模态框）的事件处理程序
	document.getElementById("color-panel").addEventListener("click", (e) => {
		const target = e.target;

		if (target.classList.contains("color-item")) {
			const lis = $(".color-item");
			lis.forEach((value) => {
				value.classList.remove("selected");
			});
			target.classList.add("selected");
		}

		if (target.classList.contains("color-save")) {
			const element = $$(".color-item.selected");
			if (!element) return;

			const classList = element.parentNode.classList;
			const color = utils.getStyle(element, "background-color");

			if (classList.contains("background"))
				PageModifier.setColor(color, "background");

			if (classList.contains("font")) setColor(color, "font");

			if (classList.contains("highlight")) {
				colors = Array.from($(".highlight .color-item"));
				colors.forEach((c, i, arr) => {
					arr[i] = utils.getStyle(c, "background-color");
				});
				PageModifier.setColor(colors.join("$"), "highlight");
			}

			PageModifier.setStyle();
		}
	});

	// 为 select menu 绑定事件 TODO: 保留原始代码，尚未重写
	document
		.getElementById("select-menu")
		.addEventListener("click", function (e) {
			var target = e.target,
				classArr,
				iframe,
				result;

			if (readerStore.isPageMode())
				iframe = $$("#epub-page").getElementsByTagName("iframe")[0];
			else iframe = document.getElementById("full-page-iframe");

			if (target.className.indexOf("ann-color") !== -1) {
				classArr = target.className.split(" ");
				classArr.forEach((item) => {
					if (item.indexOf("hl-") !== -1) {
						QiuPen.highlighter.highlightSelection(item);
						QiuPen.save(book);
					}
				});
			}
			if (target.className.indexOf("delete-hl") !== -1) {
				QiuPen.highlighter.unhighlightSelection();
				QiuPen.save(book);
			}
			if (target.className.indexOf("copy-text") !== -1) {
				result = iframe.contentWindow.document.execCommand("copy", false, null);
				!result ? console.log("failed to copy text to clipboard") : "";
			}
			if (target.className.indexOf("translate-text") !== -1) {
				result = iframe.contentDocument.getSelection().toString();
				// TODO
			}

			this.style.visibility = "hidden";
		});
}

ColorPanel.init = () => {
	QiuColorPicker.init("color-picker", (color) => {
		const colorBox = $(".color-item.custom-color-item.selected")[0];
		if (colorBox) colorBox.style.backgroundColor = color;
	});
};

export default ColorPanel;
