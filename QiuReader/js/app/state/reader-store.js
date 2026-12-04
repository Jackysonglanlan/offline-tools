class ReaderStore extends EventTarget {
	#state = {
		book: null,
	};

	getState() {
		return this.#state;
	}

	setBook(newBook) {
		if (this.#state.book && typeof this.#state.book.destroy === "function") {
			this.#state.book.destroy();
		}

		const prevBook = this.#state.book;
		this.#state = { ...this.#state, book: newBook };

		this.dispatchEvent(
			new CustomEvent("bookchange", {
				detail: { book: newBook, prevBook, state: this.#state },
			}),
		);
		this.dispatchEvent(
			new CustomEvent("change", {
				detail: this.#state,
			}),
		);
	}

	// setTheme(theme) {
	// 	if (this.#state.theme === theme) return;

	// 	this.#state = { ...this.#state, theme };

	// 	this.dispatchEvent(
	// 		new CustomEvent("themechange", {
	// 			detail: { theme, state: this.#state },
	// 		}),
	// 	);
	// 	this.dispatchEvent(
	// 		new CustomEvent("change", {
	// 			detail: this.#state,
	// 		}),
	// 	);
	// }
}

export const readerStore = new ReaderStore();
