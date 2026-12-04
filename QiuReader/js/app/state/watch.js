import { effect, isReactive, isRef, stop } from "@vue/reactivity";

const jobQueue = new Set();
let isFlushing = false;

function queueJob(job) {
	jobQueue.add(job);
	if (!isFlushing) {
		isFlushing = true;
		queueMicrotask(() => {
			try {
				for (const fn of jobQueue) {
					jobQueue.delete(fn);
					fn();
				}
			} finally {
				isFlushing = false;
				if (jobQueue.size > 0) queueJob(jobQueue.values().next().value);
			}
		});
	}
}

/**
 * Recursively touches every nested property on reactive objects/collections
 * so the active effect subscribes to all deep descendants.
 */
function traverse(value, seen = new Set()) {
	// value.__v_skip check ensures markRaw(bigObject) completely shields your big instance from traverse(),
	// even when mixed inside an array watch alongside a reactive object!

	// Respect markRaw() (`value.__v_skip === true`) so raw library instances aren't walked
	if (
		typeof value !== "object" ||
		value === null ||
		value.__v_skip ||
		seen.has(value)
	) {
		return value;
	}
	seen.add(value);

	// isRef(value) returns true for a Vue ref() or shallowRef()
	// a ref is an object with a .value getter/setter that calls trackRefValue(this) on read
	if (isRef(value)) {
		traverse(value.value, seen); // value.value triggers getter, let the Proxy record the "effect"
	} else if (
		Array.isArray(value) ||
		value instanceof Set ||
		value instanceof Map
	) {
		value.forEach((v) => traverse(v, seen));
	} else {
		for (const key of Object.keys(value)) {
			traverse(value[key], seen);
		}
	}
	return value;
}

// Avoid { deep: true } on huge object trees or big object like epub.js instances:
//
// traverse() visits every enumerable key on every change.
//
// Keep big object inside shallowRef() + markRaw(), and reserve watch(reactiveObj) / { deep: true } for clean,
// plain-data state.
export function watch(
	source,
	callback,
	{ immediate = false, deep = false } = {},
) {
	let cleanupFn = null;
	const onCleanup = (fn) => {
		cleanupFn = fn;
	};

	const runCleanup = () => {
		if (cleanupFn) {
			cleanupFn();
			cleanupFn = null;
		}
	};

	// Normalize ref, reactive object, getter function, or array of sources into a single getter
	const buildGetter = (src) => {
		if (isRef(src)) {
			return () => src.value;
		}
		if (isReactive(src)) {
			// Passing a reactive object directly implies deep tracking by default
			deep = true;
			return () => src;
		}
		if (Array.isArray(src)) {
			const getters = src.map(buildGetter);
			return () => getters.map((g) => g());
		}
		if (typeof src === "function") {
			return src;
		}
		throw new TypeError(
			"watch() source must be a ref, reactive object, getter function, or array.",
		);
	};

	const baseGetter = buildGetter(source);
	const getter = deep ? () => traverse(baseGetter()) : baseGetter;

	let oldValue;

	const job = () => {
		const newValue = runner();
		// When `deep` is true, in-place mutations keep the same object reference (`Object.is` is true)
		if (deep || !Object.is(newValue, oldValue)) {
			runCleanup();
			callback(newValue, oldValue, onCleanup);
			oldValue = newValue;
		}
	};

	const runner = effect(getter, {
		lazy: true,
		scheduler: () => queueJob(job),
	});

	if (immediate) {
		job();
	} else {
		oldValue = runner();
	}

	return () => {
		runCleanup();
		jobQueue.delete(job);
		stop(runner);
	};
}
