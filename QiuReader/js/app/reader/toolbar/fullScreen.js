// tool-bar 退出按钮的事件处理程序

function FullScreen() {}

// 进入全屏模式
function launchFullscreen(element) {
	Array.of(
		element.requestFullscreen,
		element.mozRequestFullScreen,
		element.webkitRequestFullscreen,
		element.msRequestFullscreen,
	)
		.filter((fun) => {
			return !!fun;
		})
		.pop()
		.bind(element)();
}

// 退出全屏模式
function exitFullscreen(doc, fullScreenFunList) {
	fullScreenFunList
		.filter((fun) => {
			return !!fun;
		})
		.pop()
		.bind(doc)();
}

FullScreen.init = (document) => {
	// tool-bar 全屏按钮的事件处理程序
	document
		.getElementById("full-screen")
		.addEventListener("click", function (e) {
			const fullScreen = this.getAttribute("data-full-screen");
			const fullIcon = this.firstElementChild;
			const exitIcon = fullIcon.nextElementSibling;

			fullIcon.classList.remove("hidden");
			exitIcon.classList.remove("hidden");

			if (fullScreen === "true") {
				exitFullscreen(
					document,
					Array.of(
						document.exitFullscreen,
						document.msExitFullscreen,
						document.mozCancelFullScreen,
						document.webkitExitFullscreen,
					),
				);
				this.setAttribute("data-full-screen", "false");
				exitIcon.classList.add("hidden");
				return;
			}

			// exit full screen
			launchFullscreen(document.documentElement);
			this.setAttribute("data-full-screen", "true");
			fullIcon.classList.add("hidden");

			// todo 恢复进度
		});
};

export default FullScreen;
