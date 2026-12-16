// 参考：http://blog.csdn.net/d9hfdl73/article/details/55210228

const BAR_WIDTH = 15;
const PANEL_WIDTH = 256;
const MARGIN = 5;
const BOX_WIDTH = 15;

export function injectColorPicker(rootEl, deps, ctx) {
	buildColorCanvasTo(rootEl, deps);
	ctx.onDispose(() => {});
}

function buildColorCanvasTo(ele, { colorSetter }) {
	const element = typeof ele === "object" ? ele : document.getElementById(ele);
	element.dataset.color = "rgba(255,255,255,1)";

	const canvas = document.createElement("canvas");
	canvas.width = BAR_WIDTH + MARGIN + PANEL_WIDTH + MARGIN + BOX_WIDTH;
	canvas.height = PANEL_WIDTH;
	element.appendChild(canvas);

	paintBar(canvas, 0, 0, 0, PANEL_WIDTH);
	paintPanel(canvas, "rgba(255,0,0,1)", BAR_WIDTH + MARGIN, 0);
	paintBox(canvas, "rgba(230,111,111,1)", canvas.width - BOX_WIDTH, 0);

	canvas.addEventListener("click", (e) => canvasClickHandler(e, colorSetter));
}

function canvasClickHandler(event, colorSetter) {
	const pos = {
		x: event.offsetX || event.layerX,
		y: event.offsetY || event.layerY,
	};

	const canvas = event.target;
	if (pos.x >= 0 && pos.x <= BAR_WIDTH && pos.y >= 0 && pos.y <= PANEL_WIDTH) {
		canvas.dataset.color = getColorAtPoint(canvas, pos, "bar");
		paintPanel(canvas, canvas.dataset.color, BAR_WIDTH + MARGIN, 0);
	} else if (
		pos.x >= BAR_WIDTH + MARGIN &&
		pos.x <= BAR_WIDTH + MARGIN + PANEL_WIDTH &&
		pos.y >= 0 &&
		pos.y <= PANEL_WIDTH
	) {
		canvas.dataset.color = getColorAtPoint(canvas, pos, "panel");
	} else {
		return;
	}
	// console.log("color: ", canvas.dataset.color);

	paintBox(canvas, canvas.dataset.color, canvas.width - BOX_WIDTH, 0);
	// typeof QiuColorPicker.onChange === "function" &&
	// 	QiuColorPicker.onChange(canvas.dataset.color);

	colorSetter(canvas.dataset.color);
}

// 默认为 15 * 256 的矩形
function paintBar(canvas, x1, y1, x2, y2) {
	var context = canvas.getContext("2d");
	var gradient = context.createLinearGradient(x1, y1, x2, y2);

	gradient.addColorStop(0, "rgb(255,0,0)");
	gradient.addColorStop(1 / 7, "rgb(255,128,0)");
	gradient.addColorStop(2 / 7, "rgb(255,255,0)");
	gradient.addColorStop(3 / 7, "rgb(0,255,0)");
	gradient.addColorStop(4 / 7, "rgb(0,255,255)");
	gradient.addColorStop(5 / 7, "rgb(0,0,255)");
	gradient.addColorStop(6 / 7, "rgb(128,0,255)");
	gradient.addColorStop(1, "rgb(255,0,0)");

	context.fillStyle = gradient;
	context.fillRect(x1, y1, BAR_WIDTH, y2 - y1);
}

// 默认为 256 * 256 的矩形
function paintPanel(canvas, color, x, y) {
	var context = canvas.getContext("2d");
	var gradient = context.createLinearGradient(x, y, x + PANEL_WIDTH, y);

	gradient.addColorStop(0, "rgba(255,255,255,1)");
	gradient.addColorStop(1, color);

	context.fillStyle = gradient;
	context.fillRect(x, y, PANEL_WIDTH, PANEL_WIDTH);

	gradient = context.createLinearGradient(x, y, x, y + PANEL_WIDTH);
	gradient.addColorStop(0, "rgba(0,0,0,0)");
	gradient.addColorStop(1, "rgba(0,0,0,1)");

	context.fillStyle = gradient;
	context.fillRect(x, y, PANEL_WIDTH, PANEL_WIDTH);
}

// 已经选择的颜色
function paintBox(canvas, color, x, y) {
	var context = canvas.getContext("2d");
	context.fillStyle = color;
	context.fillRect(x, y, BOX_WIDTH, PANEL_WIDTH);
}

function getColorAtPoint(canvas, pos, area) {
	var context = canvas.getContext("2d");
	var imgData;
	if (area === "bar") {
		imgData = context.getImageData(0, 0, BAR_WIDTH, PANEL_WIDTH);
	}
	if (area === "panel") {
		imgData = context.getImageData(
			BAR_WIDTH + MARGIN,
			0,
			PANEL_WIDTH,
			PANEL_WIDTH,
		);
		pos.x = pos.x - BAR_WIDTH - MARGIN;
	}
	var data = imgData.data;
	var dataIndex = (pos.y * imgData.width + pos.x) * 4;
	return (
		"rgba(" +
		data[dataIndex] +
		"," +
		data[dataIndex + 1] +
		"," +
		data[dataIndex + 2] +
		"," +
		(data[dataIndex + 3] / 255).toFixed(2) +
		")"
	);
}
