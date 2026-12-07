import QiuPen from "@/app/reader/highlight.js";
import Location from "@/app/reader/location.js";
import BookMark from "@/app/reader/toolbar/bookMark.js";
import utils from "@/app/reader/utils.js";

const bookStr = `
<div class="book-head {background}">
  <div class="cover">
    <div class="cover-border">
      <div class="book-title">{book-name}</div>
    </div>
  </div>
  <div class="mask-content">
    <div class="mak-top clear">
      <i class="icon-delete right" title="delete"></i>
      <i class="icon-edit right modal-trigger" modal-target="edit-book-info" title="edit title and author"></i>
    </div>
    <div class="mask-bottom">
      <button class="open-book btn-flat">OPEN BOOK</button>
    </div>
  </div>
  <div class="mask"></div>
</div>
<div class="book-body">
  <div class="author-box"><span>Author：</span><span>{author}</span></div>
</div>
<div class="book-control"></div>
`;

// 对应书籍列表页面的欢迎面板
const welcome = {
	isVisible: true,
};

Object.defineProperty(welcome, "visible", {
	set: function (val) {
		this.isVisible = val;
		const welcome = document.getElementsByClassName("welcome")[0];
		welcome.className = val ? "welcome" : "welcome hidden";
	},
});

// 添加书籍按钮的事件处理程序
$$("#add-book").addEventListener("change", (e) => {
	const firstFile = e.target.files[0];

	if (!window.FileReader) {
		alert(
			`Your browser does not support the required features.
    Please use a modern browser such as Google Chrome, or Mozilla Firefox`,
		);
		return;
	}

	const reader = new FileReader();
	reader.readAsArrayBuffer(firstFile);

	reader.onload = (e) => {
		const book = ePub({
			bookPath: e.target.result,
		});

		book.getMetadata().then(async (metadata) => {
			const key = `${Date.now()}`,
				name = metadata.bookTitle,
				author = metadata.creator,
				article = new Book(key, name, author, e.target.result);
			console.log(`book metadata:`);
			console.log(metadata);

			addBookToPage(article);

			await bookDB.open();
			try {
				bookDB.addBook(article);
				console.log("add book successfully!");
			} catch (e) {
				console.error(`some error occured:${e}`);
			}
		});
	};

	reader.onerror = () => {
		alert("Σ(っ °Д °;)っ Some error occured, please try again!");
	};
});

// 打开书籍按钮的事件处理程序（事件委托）
$$(".book-list").addEventListener("click", (e) => {
	const target = e.target;

	if (
		target?.nodeName.toLocaleLowerCase() === "button" &&
		target.className.indexOf("open-book") !== -1
	) {
		const book = target.parentNode.parentNode.parentNode.parentNode;
		localStorage.setItem("reading", book.getAttribute("data-key")); // 更改阅读信息的存储位置
		location.href = "reader.html";
	}
});

// 编辑书籍信息模态框的Save按钮的事件处理程序
$$(".save-book-info").addEventListener("click", async (e) => {
	const saveButton = e.target,
		title = document.getElementById("book-title"), // title 输入框
		author = document.getElementById("book-author"), // author 输入框
		bookList = document.getElementsByClassName("book-list")[0],
		key = saveButton.getAttribute("data-key");

	const book = Array.from(bookList.childNodes).filter((n) => {
		return n.nodeType === 1 && n.getAttribute("data-key") === key;
	})[0];

	await bookDB.open();

	try {
		// result 为 indexedDB 中的 Book 对象
		const result = await bookDB.getBook(key);
		result.name = title.value;
		result.author = author.value;

		// 更新书籍信息
		await bookDB.updateBook(result);

		book.firstElementChild.firstElementChild.firstElementChild.firstElementChild.textContent =
			title.value;
		book.firstElementChild.nextElementSibling.firstElementChild.lastElementChild.textContent =
			author.value;

		console.log("更新书籍信息成功");
	} catch (e) {
		alert("保存信息失败，请刷新重试= =");
		console.error(e);
	}
});

// 打开页面时初始化书籍列表
async function init(bookDB, QiuModal) {
	await bookDB.open();

	const books = await bookDB.getBooks();

	try {
		welcome.visible = books.length === 0;
		books.sort((a, b) => {
			const keyA = parseInt(a.key, 10),
				keyB = parseInt(b.key, 10);
			return keyA - keyB;
		});
		books.forEach((book) => {
			addBookToPage(book);
		});
	} catch (e) {
		alert("获取书籍信息失败，请尝试刷新页面");
		console.error(e);
	}

	// 编辑书籍信息按钮的事件处理程序（事件委托）
	$$(".book-list").addEventListener("click", (e) => {
		const target = e.target,
			title = $$("#book-title"), // title 输入框
			author = $$("#book-author"), // author 输入框
			saveButton = $$(".save-book-info");
		if (
			target &&
			target.nodeName.toLocaleLowerCase() === "i" &&
			target.className.indexOf("edit") !== -1
		) {
			const book = target.parentNode.parentNode.parentNode.parentNode;

			QiuModal.open("edit-book-info");

			title.value =
				book.firstElementChild.firstElementChild.firstElementChild.firstElementChild.innerHTML;
			author.value =
				book.firstElementChild.nextElementSibling.firstElementChild.lastElementChild.innerHTML;
			saveButton.setAttribute("data-key", book.getAttribute("data-key"));
		}
	});
}

// 向页面添加一本书籍
function addBookToPage(bookObj) {
	const list = $$(".book-list"),
		book = document.createElement("div");

	const bg = `bg-${nextBG()}`;

	// TODO: use book image as background image

	welcome.visible = false; // 确保关闭了 welcome 面板
	book.className = "book";
	book.setAttribute("data-key", bookObj.key);
	// 添加书籍名，其他信息
	const str = bookStr
		.replace("{book-name}", bookObj.name)
		.replace("{author}", bookObj.author)
		.replace("{background}", bg);
	book.innerHTML = str;
	list.appendChild(book);
}

// 删除书籍的事件处理程序（事件委托）
$$(".book-list").addEventListener("click", async (e) => {
	const target = e.target;
	if (
		target?.nodeName.toLocaleLowerCase() === "i" &&
		target.className.indexOf("delete") !== -1
	) {
		const book = target.parentNode.parentNode.parentNode.parentNode;

		await bookDB.open();

		const key = book.getAttribute("data-key");

		try {
			await bookDB.deleteBook(key);
			$$(".book-list").removeChild(book);
			// 检查是否书籍列表是否为空，判断是否展示 welcome 面板
			welcome.visible = document.getElementsByClassName("book").length === 0;

			// 删除本地存储的阅读信息（进度、书签等）
			BookMark.removeBookMarks(key); // 删除书签记录
			Location.clear(key); // 删除阅读进度信息
			QiuPen.clear(key);
		} catch (e) {
			alert("删除书籍失败，请刷新重试");
			console.error(e);
		}
	}
});

// epub file as a book object, will be saved to indexedDB
//
// content, ArrayBuffer, ePub file binary content
function Book(key, name, author, content) {
	this.key = key;
	this.name = name;
	this.author = author;
	this.content = content;
}

// 获取下一张背景图序号
const nextBG = (() => {
	let number = 0;

	return () => {
		number += 1;
		number = number % 5 ? number : 1;
		return number;
	};
})();

import bookDB from "./common/bookDB.js";
import QiuModal from "./common/modal.js";

QiuModal.init(); // 初始化模态框

await init(bookDB, QiuModal);
