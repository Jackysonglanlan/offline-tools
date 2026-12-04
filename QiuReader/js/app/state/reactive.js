let activeEffect = null;

export function reactive(target) {
	const deps = new Map(); // property -> Set<effectFn>

	// A Proxy intercepts property reads (get) to record which function is currently running, and intercepts property writes (set) to
	// re-run only the functions that read that specific property
	return new Proxy(target, {
		get(obj, key) {
			if (activeEffect) {
				if (!deps.has(key)) deps.set(key, new Set());
				deps.get(key).add(activeEffect);
			}
			return Reflect.get(obj, key);
		},
		set(obj, key, value) {
			if (Object.is(obj[key], value)) return true;
			const ok = Reflect.set(obj, key, value);
			deps.get(key)?.forEach((fn) => fn());
			return ok;
		},
	});
}

export function effect(fn) {
	activeEffect = fn;
	fn(); // Run once immediately to discover which properties `fn` reads
	activeEffect = null;
}

/*
// usage:

export const state = reactive({
    book: null,
    theme: 'dark'
});

// Subscriber 1: reads BOTH `state.book` and `state.theme` -> re-runs when EITHER changes
effect(() => {
    if (!state.book) return;
    const isDark = state.theme === 'dark';
    state.book.setStyle('background', isDark ? '#121212' : '#ffffff');
    state.book.setStyle('color', isDark ? '#e0e0e0' : '#1a1a1a');
});

// Subscriber 2: reads ONLY `state.book` -> ignores `state.theme` changes completely
effect(() => {
    titleEl.textContent = state.book
        ? state.book.package.metadata.title
        : 'No book open';
});

// Updating state is just normal property assignment:
state.theme = 'light'; // Triggers Subscriber 1 only
state.book = newBook;  // Triggers Subscriber 1 and Subscriber 2

 */
