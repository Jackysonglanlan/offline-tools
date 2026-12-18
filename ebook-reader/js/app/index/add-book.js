import { createApp } from "@vue/petite-vue";
import bookDB from "@/app/common/bookDB.js";

// epub file as a book object, will be saved to indexedDB
//
// content, ArrayBuffer, ePub file binary content
function _Book(key, name, author, content) {
	this.key = key;
	this.name = name;
	this.author = author;
	this.content = content;
}

export function createAddBookApp(ctx, { onBookAdded }) {
	return createApp({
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

			reader.onload = async (e) => {
				const epubBook = await window.ePub(e.target.result).opened;

				const metadata = epubBook.packaging.metadata;

				const key = `${Date.now()}`,
					name = metadata.get("title") || "Untitled Book",
					author = metadata.get("creator"),
					book = new _Book(key, name, author, e.target.result);

				onBookAdded(book);

				await bookDB.open();
				try {
					bookDB.addBook(book);
					console.log("add book successfully!");
				} catch (e) {
					console.error(`some error occured:${e}`);
				}
			};

			reader.onerror = () => {
				alert("Σ(っ °Д °;)っ Some error occured, please try again!");
			};
		},
	});
}
