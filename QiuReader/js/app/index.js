import QiuPen from "@/app/common/highlight.js";
import Location from "@/app/common/location.js";
import { BookMark } from "@/app/reader/toolbar/book-mark.js";
import "@/app/reader/utils.js";
import { createApp, reactive } from "@vue/petite-vue";
import { mountBookList } from "@/app/index/book-list.js";
import { createBookInfoModal } from "@/app/ui/modules/book-edit-modal/scope.js";
import { createOverlayScope } from "@/app/ui/modules/modal/scope.js";
import { ensureTemplateMounted } from "@/app/ui/modules/template-loader.js";
import bookDB from "./common/bookDB.js";

// epub file as a book object, will be saved to indexedDB
//
// content, ArrayBuffer, ePub file binary content
function Book(key, name, author, content) {
	this.key = key;
	this.name = name;
	this.author = author;
	this.content = content;
}

// TODO: extract to index/add-book-btn.js
function _initAddBookBtn(ctx) {
	const app = createApp({
		addBook: (file) => {
			if (!window.FileReader) {
				alert(
					`Your browser does not support the required features.
    Please use a modern browser such as Google Chrome, or Mozilla Firefox`,
				);
				return;
			}

			const reader = new FileReader();
			reader.readAsArrayBuffer(file);

			reader.onload = (e) => {
				const epubBook = ePub({
					bookPath: e.target.result,
				});

				epubBook.getMetadata().then(async (metadata) => {
					const key = `${Date.now()}`,
						name = metadata.bookTitle,
						author = metadata.creator,
						book = new Book(key, name, author, e.target.result);
					console.log(`book metadata:`);
					console.log(metadata);

					bookList.addBook(book);

					await bookDB.open();
					try {
						bookDB.addBook(book);
						console.log("add book successfully!");
					} catch (e) {
						console.error(`some error occured:${e}`);
					}
				});
			};

			reader.onerror = () => {
				alert("Σ(っ °Д °;)っ Some error occured, please try again!");
			};
		},
	});

	app.mount($$("#add-book"));
	ctx?.onDispose(() => {
		app.unmount();
	});
}

// // 添加书籍按钮的事件处理程序
// $$("#add-book").addEventListener("change", (e) => {});

let bookInfoModal;
async function _initBookInfoModal() {
	await ensureTemplateMounted(
		new URL("./ui/modules/modal/template.html", import.meta.url),
		"modal-template",
	);

	bookInfoModal = await createBookInfoModal({
		onSaveMeta: async ({ name, author, bookKey }) => {
			await bookDB.open();

			try {
				// book 为 indexedDB 中的 Book 对象
				const book = await bookDB.getBook(bookKey);
				book.name = name;
				book.author = author;

				// 更新 db
				await bookDB.updateBook(book);

				// ui model
				bookList.updateBook(bookKey, book);

				console.log("更新书籍信息成功");
			} catch (e) {
				alert("保存信息失败，请刷新重试= =");
				console.error(e);
			}
		},
	});

	const app = createApp({
		bookInfoModal,
		overlayScope: createOverlayScope(),
	});

	app.mount("#modals-root");
}

let bookList;
async function _initBookList() {
	bookList = mountBookList($$(".book-list"), {
		onOpenBook(book) {
			localStorage.setItem("reading", book.key); // 更改阅读信息的存储位置
			location.href = "reader.html";
		},
		onEditBook(book) {
			bookInfoModal.open(book);
		},
		async onDeleteBook(book, isEmpty) {
			welcomeScope.isVisible = isEmpty;

			// delete book from storage
			await bookDB.open();

			try {
				const key = book.key;
				await bookDB.deleteBook(key);

				BookMark.removeBookMarks(key);
				Location.clear(key); // 删除阅读进度信息
				QiuPen.clear(key);
			} catch (e) {
				alert("删除书籍失败，请刷新重试");
				console.error(e);
			}
		},
	});
}

// 欢迎面板
let welcomeScope;
function _initWelcomePanel(ctx) {
	welcomeScope = reactive({
		isVisible: false,
	});

	const app = createApp(welcomeScope);

	app.mount($$("welcome"));
	ctx?.onDispose(() => {
		app.unmount();
	});
}

async function loadAllBooksFromDB(bookDB) {
	_initAddBookBtn();

	await _initBookInfoModal();
	await _initBookList();
	_initWelcomePanel();

	await bookDB.open();

	const books = await bookDB.getBooks();
	welcomeScope.isVisible = books.length === 0;

	try {
		// book.key 是添加时的 timestamp，按 key 排序
		books.sort((a, b) => {
			const keyA = parseInt(a.key, 10),
				keyB = parseInt(b.key, 10);
			return keyA - keyB;
		});

		books.forEach(bookList.addBook);
	} catch (e) {
		alert("获取书籍信息失败，请尝试刷新页面");
		console.error(e);
	}
}

await loadAllBooksFromDB(bookDB);
