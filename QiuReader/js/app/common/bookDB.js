import { promisifyRequest, runTransaction } from "@/app/utils/idb.js";

const indexedDB =
	window.indexedDB ||
	window.mozIndexedDB ||
	window.webkitIndexedDB ||
	window.msIndexedDB;

// const log = window.console.log;

const DB_NAME = "books";
const DB_VERSION = 1;
const STORE_NAME = "books";

const BookDB = {
	db: null,
	isOpened: false,
	_openPromise: null,
};

BookDB.resetConnection = () => {
	if (BookDB.db) {
		try {
			BookDB.db.close();
		} catch {
			// Ignore if already closed
		}
	}
	BookDB.db = null;
	BookDB.isOpened = false;

	// Make sure BookDB._openPromise is also reset to null inside onversionchange so a future BookDB.open() doesn't
	// return an already-resolved Promise holding the closed database reference
	BookDB._openPromise = null;
};

BookDB.open = () => {
	if (BookDB.db && BookDB.isOpened) {
		return Promise.resolve(BookDB.db);
	}

	if (BookDB._openPromise) {
		return BookDB._openPromise;
	}

	BookDB._openPromise = new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);

		request.onupgradeneeded = (e) => {
			const upgradeDb = e.target.result;
			if (!upgradeDb.objectStoreNames.contains(STORE_NAME)) {
				upgradeDb.createObjectStore(STORE_NAME, { keyPath: "key" });
			}
		};

		request.onsuccess = (e) => {
			const database = e.target.result;

			// In IndexedDB, if Tab B opens 'books' at a higher version while Tab A still holds an open IDBDatabase
			// connection, Tab B's indexedDB.open('books', nextVersion) fires versionchange on Tab A's IDBDatabase.
			//
			//   - If Tab A does not call database.close(), Tab B stays stuck in onblocked.
			//
			//   - Once Tab A closes its stale connection and clears BookDB.db = null / BookDB.isOpened = false, any
			//     subsequent operation in Tab A simply awaits BookDB.open() to get a fresh IDBDatabase handle at the
			// 	   new version.
			database.onversionchange = () => {
				// Another tab/connection requested a version change or deletion:
				// close our stale handle and clear cached state so the next call re-opens cleanly.
				BookDB.resetConnection();
			};

			database.onclose = () => {
				// Covers unexpected browser/storage teardown as well
				BookDB.db = null;
				BookDB.isOpened = false;
				BookDB._openPromise = null;
			};

			BookDB.db = database;
			BookDB.isOpened = true;
			resolve(BookDB.db);
		};

		request.onerror = () => {
			BookDB._openPromise = null;
			reject(request.error ?? new Error("Failed to open books database"));
		};
	});

	return BookDB._openPromise;
};

// Always call this inside data helpers instead of reading `BookDB.db` raw
BookDB.getDb = async () => {
	if (!BookDB.db || !BookDB.isOpened) {
		return BookDB.open();
	}
	return BookDB.db;
};

BookDB.addBook = async (book) => {
	const db = await BookDB.getDb();
	return runTransaction(db, "books", "readwrite", (store) => {
		store.put(book);
	});
};

BookDB.deleteBook = async (key) => {
	const db = await BookDB.getDb();

	return runTransaction(db, "books", "readwrite", (store) => {
		store.delete(key);
	});
};

BookDB.getBook = async (key) => {
	const db = await BookDB.getDb();
	return runTransaction(db, "books", "readonly", async (store) => {
		const req = store.get(key);
		return await promisifyRequest(req);
	});
};

BookDB.getBooks = async () => {
	const db = await BookDB.getDb();
	return runTransaction(db, "books", "readonly", (store) => {
		const req = store.openCursor();
		const result = [];

		req.onsuccess = (e) => {
			const cursor = e.target.result;
			if (cursor) {
				result.push(cursor.value);
				cursor.continue();
			}
		};
		return result;
	});
};

BookDB.updateBook = function (book) {
	return this.addBook(book);
};

export default BookDB;
