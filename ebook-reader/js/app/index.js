import { createApp, reactive } from "@vue/petite-vue";
import bookDB from "@/app/common/bookDB.js";
import QiuPen from "@/app/common/highlight.js";
import Location from "@/app/common/location.js";
import { createAppContext } from "@/app/context.js";
import { createAddBookApp } from "@/app/index/add-book.js";
import { createBookListScope } from "@/app/index/book-list.js";
import { removeBookMarks } from "@/app/reader/toolbar/book-mark.js";
import { createBookEditModal } from "@/app/ui/modules/book-edit-modal/scope.js";

function _initAddBookBtn(ctx) {
	const app = createAddBookApp(ctx, {
		onBookAdded: (book) => bookList.addBook(book),
	});

	app.mount("#add-book");

	ctx.onDispose(() => {
		app.unmount();
	});
}

let bookEditModal;
async function _initBookInfoModal(ctx) {
	bookEditModal = await createBookEditModal(ctx, {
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
		bookEditModal,
	});

	app.mount("#book-edit-modal");

	ctx.onDispose(() => {
		app.unmount();
	});
}

let bookList;
async function _initBookList(ctx) {
	bookList = createBookListScope(ctx, {
		onOpenBook(book) {
			localStorage.setItem("reading", book.key); // 更改阅读信息的存储位置
			location.href = "reader.html";
		},
		onEditBook(book) {
			bookEditModal.open(book);
		},
		async onDeleteBook(book, isEmpty) {
			welcomeScope.isVisible = isEmpty;

			// delete book from storage
			await bookDB.open();

			try {
				const key = book.key;
				await bookDB.deleteBook(key);

				removeBookMarks(key);
				Location.clear(key); // 删除阅读进度信息
				QiuPen.clear(key);

				console.log("书籍已删除:", book);
			} catch (e) {
				alert("删除书籍失败，请刷新重试");
				console.error(e);
			}
		},
	});

	const app = createApp(bookList.state);

	app.mount("#book-list");

	ctx.onDispose(() => {
		app.unmount();
	});
}

// 欢迎面板
let welcomeScope;
function _initWelcomePanel(ctx) {
	welcomeScope = reactive({
		isVisible: false,
	});

	const app = createApp(welcomeScope);

	app.mount("#welcome");

	ctx.onDispose(() => {
		app.unmount();
	});
}

async function loadAllBooksFromDB(bookDB) {
	const ctx = createAppContext();
	_initAddBookBtn(ctx);

	await _initBookInfoModal(ctx);
	await _initBookList(ctx);
	_initWelcomePanel(ctx);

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
