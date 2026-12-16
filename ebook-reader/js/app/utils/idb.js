export function promisifyRequest(request) {
	return new Promise((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () =>
			reject(request.error ?? new Error("IndexedDB request failed"));
	});
}

/**
 * Runs one or more operations inside a single IndexedDB transaction and waits
 * until the transaction finishes (`oncomplete`) before resolving.
 */
export function runTransaction(db, storeName, mode, callback) {
	return new Promise((resolve, reject) => {
		const tx = db.transaction(storeName, mode);
		const store = tx.objectStore(storeName);

		let result;
		let settled = false;

		const fail = (err) => {
			if (settled) return;
			settled = true;
			reject(err ?? tx.error ?? new Error("IndexedDB transaction failed"));
		};

		tx.oncomplete = () => {
			if (settled) return;
			settled = true;
			resolve(result);
		};

		tx.onerror = () => fail(tx.error);
		tx.onabort = () =>
			fail(tx.error ?? new Error("IndexedDB transaction aborted"));

		try {
			result = callback(store, tx);
		} catch (err) {
			// If synchronous setup throws before transaction finishes, abort cleanly
			try {
				tx.abort();
			} catch {
				// Ignore if transaction already finished
			}
			fail(err);
		}
	});
}
