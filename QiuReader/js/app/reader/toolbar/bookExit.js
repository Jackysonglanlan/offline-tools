// tool-bar 退出按钮的事件处理程序

function BookExit() {}

BookExit.init = (document) => {
	document.getElementById("exit").addEventListener("click", (e) => {
		window.location = "index.html";
	});
};

export default BookExit;
