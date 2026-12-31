import { createApp, reactive } from "@vue/petite-vue";
import { State as TOCState } from "@/app/biz/reader/toc.js";
import utils from "@/app/biz/reader/utils.js";
import { createBookMarkEditModal } from "@/app/ui/modules/book-mark-edit-modal/scope.js";

export async function mountBookMark(
	toobarOpenPanelBtnEl,
	toobarAddBookMarkBtnEl,
	bookMarkPanelEl,
	modalEl,
	deps,
	ctx,
) {
	const panelApp = createPanelApp(deps, ctx);
	panelApp.mount(toobarOpenPanelBtnEl);
	panelApp.mount(toobarAddBookMarkBtnEl);
	panelApp.mount(bookMarkPanelEl);

	const modalApp = await createEditModalApp(deps, ctx);
	modalApp.mount(modalEl);

	ctx?.onDispose(() => {
		panelApp.unmount();
		modalApp.unmount();
	});

	return { panelApp, modalApp };
}

let bookMarkList;
function createPanelApp({ book }, ctx) {
	const state = reactive({
		marks: getBookMarks(),
	});

	const disposedRef = { value: false };
	ctx?.onDispose(() => {
		disposedRef.value = true;
	});

	const refresh = () => {
		const list = getBookMarks();
		const next = Array.isArray(list) ? list : [];
		state.marks.splice(0, state.marks.length, ...next);
	};

	const handleDelete = (mark) => {
		removeBookMark(mark.id);
		const idx = state.marks.findIndex((m) => m.id === mark.id);
		if (idx !== -1) state.marks.splice(idx, 1);
	};

	const handleEdit = (mark) => {
		bookMarkEditModal?.open({
			id: mark.id,
			name: mark.name,
			onSave(newName) {
				mark.name = newName;
			},
		});
	};

	async function waitForBookMarkFlag(maxWaitMs = 2000) {
		return new Promise((resolve) => {
			const start = Date.now();

			const check = () => {
				if (disposedRef.value) {
					resolve(false);
					return;
				}
				if (TOCState?.bookMarkFlag) {
					resolve(true);
					return;
				}
				if (Date.now() - start >= maxWaitMs) {
					resolve(false);
					return;
				}
				setTimeout(check, 10);
			};

			check();
		});
	}

	const handleJump = async (mark) => {
		if (!book?.gotoCfi || !mark?.cfi) return;
		const prevCfi = book.renderer?.currentChapterCfiBase ?? "";

		await book.gotoCfi(mark.cfi);
		if (disposedRef.value) return;

		if (prevCfi && mark.cfi.indexOf(prevCfi) !== -1) {
			utils?.setYScroll?.(mark.posY);
			return;
		}

		// 在页面切换后定位
		const ready = await waitForBookMarkFlag();
		if (ready && !disposedRef.value) {
			utils?.setYScroll?.(mark.posY);
			TOCState.bookMarkFlag = false;
		}
	};

	function bookmarkPanelScope() {
		return {
			marks: state.marks,
			BookmarkRow: (mark) => {
				return {
					$template: "#bookmark-item-template",
					onJump: handleJump,
					onDelete: handleDelete,
					onEdit: handleEdit,
				};
			},
		};
	}

	bookMarkList = {
		state,
		refresh,
		handleDelete,
		handleEdit,
		handleJump,
		bookmarkPanelScope,
	};

	const store = reactive({
		// add bookmark button
		addBookMark: () => {
			addBookMark(book);
			refresh();
		},

		// open panel button
		isPanelOpen: false,
		togglePanel: () => {
			store.isPanelOpen = !store.isPanelOpen;
			if (store.isPanelOpen) {
				refresh();
			}
		},

		bookmarkPanelScope,
	});

	const app = createApp(store);

	return app;
}

let bookMarkEditModal;
async function createEditModalApp({ book }, ctx) {
	bookMarkEditModal = await createBookMarkEditModal({
		onSaveMeta: (meta) => {
			modifyBookMark(meta.id, meta.name);
			bookMarkList.refresh();
		},
	});

	const app = createApp({
		bookMarkEditModal,
	});

	return app;
}

// 记录书签信息
// 以 book-marks 为键存储在 localStorage，值得 JSON 字符串
// 序列化之前的对象以书籍的bookKey为属性，属性的值为MarkItem对象数组

function MarkItem(cfi, posY) {
	this.id = Date.now();
	this.cfi = cfi;
	this.name = cfi;
	this.posY = posY;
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

	const mark = marks[key].find((item) => {
		return item.id === markId;
	});
	mark.name = name;

	localStorage.setItem("book-marks", JSON.stringify(marks));
}

// 删除某本书的书签
export function removeBookMarks(bookKey) {
	const markJSON = localStorage.getItem("book-marks");

	if (markJSON) {
		const marks = JSON.parse(markJSON);
		if (marks?.[bookKey]) {
			delete marks[bookKey]; // 删除此属性
			localStorage.setItem("book-marks", JSON.stringify(marks));
		}
	}
}
