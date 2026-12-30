/**
 * Extracts a displayable cover image URL (or Blob) from an epub.js Book instance.
 * Remember to pass the returned revoke() callback when closing/destroying the book
 * so object URLs do not leak memory across library views.
 */
export async function extractCoverUrl(book, { asDataUrl = false } = {}) {
	if (!book) return null;

	await book.ready;
	await (book.loaded?.cover ?? Promise.resolve());

	let url = null;

	// 1. Standard epub.js API
	if (typeof book.coverUrl === "function") {
		url = await book.coverUrl();
	}

	// 2. Fallback for archived EPUBs where coverUrl() returns null/undefined
	if (
		!url &&
		book.cover &&
		book.archived &&
		typeof book.archive?.createUrl === "function"
	) {
		url = await book.archive.createUrl(book.cover);
	}

	// 3. Unarchived fallback
	if (!url && book.cover) {
		url =
			typeof book.resolve === "function"
				? book.resolve(book.cover, true)
				: book.cover;
	}

	if (!url) return null;

	if (!asDataUrl) return url;

	// Optional: convert Blob/URL to a base64 data URL (handy for caching/IndexedDB)
	const blob = await extractCoverBlob(book);
	if (!blob) return url;
	return blobToDataUrl(blob);
}

async function extractCoverBlob(book) {
	if (!book) return null;
	await book.ready;
	await (book.loaded?.cover ?? Promise.resolve());

	if (!book.cover) return null;

	// In archived EPUBs, archive.request() can return a Blob directly depending on version
	if (book.archived && typeof book.archive?.request === "function") {
		const data = await book.archive.request(book.cover, "blob");
		if (data instanceof Blob) return data;
	}

	if (typeof book.load === "function") {
		const loaded = await book.load(book.cover);
		if (loaded instanceof Blob) return loaded;
	}

	return null;
}

function blobToDataUrl(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}

// Blob lifecycle: If you build a bookshelf gallery of 50 EPUBs, prefer revokeCoverUrl(url) when unmounting cards —
// or convert to a data URL/thumbnail once if you want to persist covers in storage.
export function revokeCoverUrl(url) {
	if (
		typeof url === "string" &&
		url.startsWith("blob:") &&
		typeof URL?.revokeObjectURL === "function"
	) {
		URL.revokeObjectURL(url);
	}
}
