import QiuDrag from "@/app/reader/toolbar/drag.js";
import QiuTab from "@/app/reader/toolbar/tab.js";

// tool-bar itself

function MainBody() {}

MainBody.init = () => {
	new QiuTab("setting-tab");

	// 启动拖拽
	new QiuDrag("tool-bar", window.innerWidth, window.innerHeight);

	// 鼠标移入 tool-bar 则显示
	document.getElementById("tool-bar").addEventListener("mouseover", (e) => {
		const bar = document.getElementById("tool-bar"),
			left = parseFloat(document.defaultView.getComputedStyle(bar, null).left),
			maxLeft =
				window.innerWidth -
				parseFloat(document.defaultView.getComputedStyle(bar, null).width);

		//console.log(e.target.nodeName.toLocaleLowerCase() + "触发了mouseover");

		if (bar.getAttribute("data-hide") === "true") {
			bar.style.opacity = "1";
			bar.style.transform = "";
			bar.setAttribute("data-hide", "false");
		}
	});

	// 鼠标移出 tool-bar 则隐藏
	document.getElementById("tool-bar").addEventListener("mouseout", (e) => {
		const bar = document.getElementById("tool-bar");
		let left = parseFloat(
			document.defaultView.getComputedStyle(bar, null).left,
		);
		const maxLeft =
			window.innerWidth -
			parseFloat(document.defaultView.getComputedStyle(bar, null).width);

		//console.log(e.target.nodeName.toLocaleLowerCase() + "触发了mouseout");

		// 只处理 .tool-bar 触发的 mouseout 事件
		if (bar.getAttribute("data-hide") !== "true") {
			if (left >= maxLeft) {
				setTimeout(() => {
					if (bar.getAttribute("data-hide") === "true") {
						left = parseFloat(
							document.defaultView.getComputedStyle(bar, null).left,
						);
						if (left >= maxLeft)
							// 解决拖太快的bug（鼠标移出两秒后，若元素仍然在需要用transform隐藏的范围内，则使用transform隐藏）
							bar.style.transform = "translateX(250px)"; // todo 自动计算宽度
						bar.style.opacity = ".2";
					}
				}, 2000); // 鼠标移出两秒后，若tool-bar的data-hide属性仍然为true，则隐藏
			} else {
				setTimeout(() => {
					if (bar.getAttribute("data-hide") === "true")
						bar.style.opacity = ".2";
				}, 2000);
			}
			bar.setAttribute("data-hide", "true");
		}
	});

	// tool-bar 设置按钮的事件处理程序
	document.getElementById("setting").addEventListener("click", (e) => {
		// todo 后期用于添加setting的可配置内容
	});

	// 初始化的最后，自动触发一次上面定义的 tool-bar mouseout event
	// 效果: 页面加载完成后，tool-bar 显示一段时间，然后自动隐藏
	var evt = document.createEvent("MouseEvents");
	evt.initEvent("mouseout", true, true);
	document.getElementById("tool-bar").dispatchEvent(evt);
};

export default MainBody;
