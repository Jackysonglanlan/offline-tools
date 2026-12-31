import { reactive } from "@vue/petite-vue";

export function createBookListScope(
	ctx,
	{ onOpenBook, onEditBook, onDeleteBookConfirm, onDeleteBook } = {},
) {
	const state = reactive({
		books: [],
		BookCard,
	});

	const normalizeBook = (bookObj) => {
		// TODO: use book image as background image
		return {
			key: bookObj.key,
			name: bookObj.name ?? "",
			author: bookObj.author ?? "",
			cover: bookObj.cover ?? "",
			raw: bookObj,
		};
	};

	const insertBook = (bookObj) => {
		state.books.push(normalizeBook(bookObj));
	};

	const setBooks = (bookList = []) => {
		state.books.splice(0, state.books.length, ...bookList.map(normalizeBook));
	};

	const updateBook = (key, patch = {}) => {
		const target = state.books.find((b) => b.key === key);
		if (!target) return;
		if (patch.name !== undefined) target.name = patch.name;
		if (patch.author !== undefined) target.author = patch.author;
		// console.log(state.books);
	};

	const removeBook = (key) => {
		const idx = state.books.findIndex((b) => b.key === key);
		if (idx !== -1) state.books.splice(idx, 1);
	};

	function BookCard(book) {
		return {
			$template: "#book-card-template",
			book,
			onOpen: (item) => onOpenBook?.(item),
			onEdit: (item) => onEditBook?.(item),
			onDeleteBookConfirm: (item) => onDeleteBookConfirm?.(item),
			onDelete: (item) => {
				onDeleteBook?.(item);
			},
		};
	}

	return {
		state,
		insertBook,
		setBooks,
		updateBook,
		removeBook,
	};
}
