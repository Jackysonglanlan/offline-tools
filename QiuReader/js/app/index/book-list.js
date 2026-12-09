import { createApp, reactive } from "@vue/petite-vue";

// TODO: use book image as background image
const nextBG = (() => {
	let number = 0;

	return () => {
		number += 1;
		number = number % 5 ? number : 1;
		return number;
	};
})();

function createBookListController({
	onOpenBook,
	onEditBook,
	onDeleteBook,
} = {}) {
	const state = reactive({
		books: [],
		BookCard,
	});

	const normalizeBook = (bookObj) => {
		const bgName = bookObj.bgClass || `bg-${nextBG() ?? 1}`;
		return {
			key: bookObj.key,
			name: bookObj.name ?? "",
			author: bookObj.author ?? "",
			bgClass: bgName,
			raw: bookObj,
		};
	};

	const addBook = (bookObj) => {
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

		console.log(state.books);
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
			onDelete: (item) => {
				removeBook(item.key);
				onDeleteBook?.(item, state.books.length === 0);
			},
		};
	}

	return {
		state,
		addBook,
		setBooks,
		updateBook,
		removeBook,
	};
}

export function mountBookList(rootEl, deps = {}) {
	const controller = createBookListController(deps);
	const app = createApp(controller.state);

	app.mount(rootEl);
	deps.ctx?.onDispose(() => {
		app.unmount();
	});

	return controller;
}
