import { createApp, reactive } from "@vue/petite-vue";
import { createAddBookApp } from "@/app/biz/index/add-book.js";
import { createBookListScope } from "@/app/biz/index/book-list.js";
import { removeBookMarks } from "@/app/biz/reader/toolbar/book-mark.js";
import bookDB from "@/app/common/bookDB.js";
import { Location } from "@/app/common/location.js";
import { createAppContext } from "@/app/context.js";

function mountAddBookBtn(ctx) {
	const app = createAddBookApp(ctx, {
		onBookAdded: (book) => bookListScope.insertBook(book),
	});

	app.mount("#add-book");

	ctx.onDispose(() => {
		app.unmount();
	});
}

let bookEditScope;
async function mountBookEditModal(ctx) {
	bookEditScope = reactive({
		book: {},
		onSaveMeta: async (book) => {
			await bookDB.open();

			const { name, author, key } = book;

			try {
				// book 为 indexedDB 中的 Book 对象
				const bookInDB = await bookDB.getBook(key);
				bookInDB.name = name;
				bookInDB.author = author;

				// 更新 db
				await bookDB.updateBook(bookInDB);

				// ui model
				bookListScope.updateBook(key, bookInDB);

				console.log("更新书籍信息成功");
			} catch (e) {
				alert("保存信息失败，请刷新重试= =");
				console.error(e);
			}
		},
	});

	const app = createApp(bookEditScope);

	app.mount("#book-edit");

	ctx.onDispose(() => {
		app.unmount();
	});
}

let bookListScope;
async function mountBookCardList(ctx) {
	const bookDeleteScope = reactive({
		book: null,
		async onDeleteBook(book) {
			welcomeScope.isVisible = bookListScope.state.books.length === 0;

			// delete book from storage
			await bookDB.open();

			try {
				const key = book.key;
				await bookDB.deleteBook(key);

				removeBookMarks(key);
				Location.clear(key); // 删除阅读进度信息

				bookListScope.removeBook(book.key);
				console.log("书籍已删除:", book);
			} catch (e) {
				alert("删除书籍失败，请刷新重试");
				console.error(e);
			}
		},
	});

	bookListScope = createBookListScope(ctx, {
		onOpenBook(book) {
			localStorage.setItem("reading", book.key); // 更改阅读信息的存储位置
			location.href = "reader.html";
		},
		onEditBook(book) {
			bookEditScope.book = book;
			$$("#book-edit").open = true;
		},
		onDeleteBookConfirm(book) {
			bookDeleteScope.book = book;
			$$("#book-delete").open = true;
		},
	});

	const bookListApp = createApp(bookListScope.state);
	bookListApp.mount("#book-list");

	const deleteBookApp = createApp(bookDeleteScope);
	deleteBookApp.mount("#book-delete");

	ctx.onDispose(() => {
		bookListApp.unmount();
		deleteBookApp.unmount();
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
	mountAddBookBtn(ctx);

	await mountBookEditModal(ctx);
	await mountBookCardList(ctx);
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

		books.forEach(bookListScope.insertBook);
	} catch (e) {
		alert("获取书籍信息失败，请尝试刷新页面");
		console.error(e);
	}
}

await loadAllBooksFromDB(bookDB);
