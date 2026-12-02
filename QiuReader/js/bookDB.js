((log, win) => {
  const indexedDB = window.indexedDB || window.mozIndexedDB || window.webkitIndexedDB || window.msIndexedDB;

  let db;

  const bookDB = {};
  win.bookDB = bookDB;

  bookDB.isOpened = false;

  const request = indexedDB.open('books');

  request.onupgradeneeded = (e) => {
    db = e.target.result;
    bookDB.isOpened = true;
    db.createObjectStore('books', {
      keyPath: 'key',
    });
    db.close();
  };

  bookDB.open = (success, error) => {
    const request = indexedDB.open('books');

    request.onsuccess = (e) => {
      db = e.target.result;
      bookDB.isOpened = true;
      success();
    };

    request.onerror =
      error ||
      (() => {
        log("Can't open database");
      });
  };

  // book: function Book(), defined in index.js
  bookDB.addBook = (book, success, error) => {
    const t = db.transaction('books', 'readwrite');
    const store = t.objectStore('books');
    const req = store.put(book);

    req.onsuccess = success || null;
    req.onerror = error || null;
  };

  bookDB.deleteBook = (key, success, error) => {
    const t = db.transaction('books', 'readwrite');
    const store = t.objectStore('books');
    const req = store.delete(key);

    req.onsuccess = success || null;
    req.onerror = error || null;
  };

  bookDB.getBook = (key, success, error) => {
    const t = db.transaction('books', 'readonly');
    const store = t.objectStore('books');
    const req = store.get(key);

    if (success) {
      req.onsuccess = (e) => {
        success(e.target.result);
      };
    }

    req.onerror = error || null;
  };

  bookDB.getBooks = (success, error) => {
    const t = db.transaction('books', 'readonly');
    const store = t.objectStore('books');
    const req = store.openCursor();
    const result = [];

    req.onsuccess = (e) => {
      const cursor = e.target.result;

      if (cursor) {
        result.push(cursor.value);
        cursor.continue();
      } else {
        success(result);
      }
    };

    req.onerror = error || null;
  };

  bookDB.updateBook = (book, success, error) => {
    bookDB.addBook(book, success, error);
  };
})(window.console.log, window);
