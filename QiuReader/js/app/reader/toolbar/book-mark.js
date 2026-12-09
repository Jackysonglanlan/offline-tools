import { createApp, reactive } from "@vue/petite-vue";
import { State as TOCState } from "@/app/reader/toc.js";
import utils from "@/app/reader/utils.js";
import { activeBook } from "@/app/state/reader-store.js";

// 记录书签信息
// 以 book-marks 为键存储在 localStorage，值得 JSON 字符串
// 序列化之前的对象以书籍的bookKey为属性，属性的值为MarkItem对象数组
// MarkItem使用id为当前时间作为id

export function mountBookMarkBtn(btnEl, panelEl, deps, ctx) {
	const store = reactive({
		isPanelOpen: false,
	});

	const btnApp = createApp(btnScope(store, deps, ctx));
	btnApp.mount(btnEl);

	const panelApp = createApp(panelScope(store, deps, ctx));
	panelApp.mount(panelEl);

	ctx.onDispose(() => {
		btnApp.unmount();
		panelApp.unmount();
	});

	return { btnApp, panelApp };
}

function MarkItem(cfi, posY) {
	this.id = Date.now();
	this.cfi = cfi;
	this.name = cfi;
	this.posY = posY;
}

function btnScope(store, { book }, ctx) {
	return {
		togglePanel: () => {
			store.isPanelOpen = !store.isPanelOpen;
		},
	};
}

function panelScope(store, { book }, ctx) {
	return {
		get isPanelOpen() {
			return store.isPanelOpen;
		},

		togglePanel: () => {
			store.isPanelOpen = !store.isPanelOpen;
		},

		refreshMarkPanel: () => {
			console.log("TODO");
		},
	};
}

export function BookMark() {}

// watch(
// 	() => [activeBook.value],
// 	([book]) => {
// 		handleEvents(book);
// 	},
// );

BookMark.init = () => {
	refreshMarkPanel();
};

// 更新书签面板内容
function refreshMarkPanel() {
	const ul = document.getElementsByClassName("book-mark-content")[0];
	const marList = getBookMarks();
	const itemStr =
		'<li class="book-mark-item clear" data-id="{id}" data-cfi="{cfi}" data-pos-y="{posY}"><div class="book-mark-cfi left"><a href="#!">{name}</a></div><div class="book-mark-control right"><i class="material-icons book-mark-panel-delete" title="delete">delete</i><i class="material-icons book-mark-panel-edit" title="edit">assignment</i></div></li>';
	const resultStr = marList.map((e) => {
		return itemStr
			.replace("{cfi}", e.cfi)
			.replace("{name}", e.name)
			.replace("{posY}", e.posY)
			.replace("{id}", e.id);
	});

	ul.innerHTML = resultStr.join("");
}

function handleEvents(book) {
	// tool-bar 书签按钮的事件处理程序
	document.getElementById("book-mark").addEventListener("click", (e) => {
		addBookMark(book);
		refreshMarkPanel();
	});

	// 书签面板的事件处理程序
	document.getElementById("book-mark-panel").addEventListener("click", (e) => {
		const panel = document.getElementById("book-mark-panel"),
			modal = document.getElementById("book-mark-modal"),
			target = e.target,
			ul = document.getElementsByClassName("book-mark-content")[0];

		// 删除书签
		if (target.className?.indexOf("book-mark-panel-delete") !== -1) {
			const li = target.parentNode.parentNode;
			const id = parseInt(li.getAttribute("data-id"), 10);
			removeBookMark(id);
			ul.removeChild(li);
		}

		// 编辑书签内容
		if (target.className?.indexOf("book-mark-panel-edit") !== -1) {
			const li = target.parentNode.parentNode;
			const cfi = li.getAttribute("data-cfi");
			id = li.getAttribute("data-id");
			modal.setAttribute("data-cfi", cfi);
			modal.setAttribute("data-id", id);
			document.getElementById("book-mark-name").value = "";
			QiuModal.open("book-mark-modal"); // 打开编辑模态框
		}

		// 跳转
		if (target.nodeName.toLocaleLowerCase() === "a") {
			const cfi = target.parentNode.parentNode.getAttribute("data-cfi");
			const prevCfi = book.renderer.currentChapterCfiBase;

			book.gotoCfi(cfi).then(() => {
				// 当跳转前与跳转后是相同页面时由于不能触发修改bookMarkFlag的值，因此需要单独处理
				if (cfi.indexOf(prevCfi) !== -1) {
					// 为真则说明目标页面与当前页面相同
					const posY = target.parentNode.parentNode.getAttribute("data-pos-y");
					utils.setYScroll(posY);
					return;
				}

				// 在页面切换后定位 todo 更好的处理方式,观察者模式？
				setTimeout(function () {
					if (TOCState.bookMarkFlag) {
						const posY =
							target.parentNode.parentNode.getAttribute("data-pos-y");
						utils.setYScroll(posY);
						TOCState.bookMarkFlag = false;
					} else {
						setTimeout(arguments.callee, 10);
					}
				}, 10);
			});
		}

		e.preventDefault();
	});

	// 书签模态框save按钮的事件处理程序
	document
		.getElementById("book-mark-modal")
		.addEventListener("click", function (e) {
			const target = e.target,
				lis = document.getElementsByClassName("book-mark-item");

			if (
				target.className &&
				target.className.indexOf("book-mark-save") !== -1
			) {
				const id = this.getAttribute("data-id");
				const markName = document.getElementById("book-mark-name").value;
				modifyBookMark(parseInt(id, 10), markName);

				const element = Array.from(lis).filter((ele) => {
					return ele.getAttribute("data-id") === id;
				})[0];

				element.getElementsByClassName(
					"book-mark-cfi",
				)[0].firstElementChild.textContent = markName;
			}
		});
}

// 添加书签
function addBookMark(book) {
	const key = localStorage.getItem("reading");
	const markJSON = localStorage.getItem("book-marks");
	const currentCfi = book.getCurrentLocationCfi();
	const currentPosY = utils.getYScroll();
	const item = new MarkItem(currentCfi, currentPosY);

	let marks = null;
	if (markJSON) {
		marks = JSON.parse(markJSON);
		if (marks[key]) {
			marks[key].push(item);
		} else {
			marks[key] = [];
			marks[key].push(item);
		}
	} else {
		marks = {};
		marks[key] = [];
		marks[key].push(item);
	}

	localStorage.setItem("book-marks", JSON.stringify(marks));
}

// 获取书签列表
function getBookMarks() {
	const key = localStorage.getItem("reading");
	const markJSON = localStorage.getItem("book-marks");

	const marks = markJSON ? JSON.parse(markJSON) : {};
	marks[key] = marks[key] ? marks[key] : [];

	return marks[key];
}

// 删除某项书签
function removeBookMark(markId) {
	const key = localStorage.getItem("reading");
	const markJSON = localStorage.getItem("book-marks");

	let marks = null;
	if (markJSON) {
		marks = JSON.parse(markJSON);
		marks = marks ? marks : {};
		if (marks[key]) {
			const markList = marks[key].filter((elem) => elem.id !== markId);
			marks[key] = markList;
		} else marks[key] = [];
	} else {
		marks = {};
		marks[key] = [];
	}

	localStorage.setItem("book-marks", JSON.stringify(marks));
}

// 修改书签内容
function modifyBookMark(markId, name) {
	const key = localStorage.getItem("reading");
	const markJSON = localStorage.getItem("book-marks");
	const marks = JSON.parse(markJSON);

	marks[key].forEach((e, i, arr) => {
		arr[i].name = e.id === markId ? name : arr[i].name;
	});

	localStorage.setItem("book-marks", JSON.stringify(marks));
}

// 删除某本书的书签
BookMark.removeBookMarks = (bookKey) => {
	const markJSON = localStorage.getItem("book-marks");

	if (markJSON) {
		const marks = JSON.parse(markJSON);
		if (marks?.[bookKey]) {
			delete marks[bookKey]; // 删除此属性
			localStorage.setItem("book-marks", JSON.stringify(marks));
		}
	}
};
