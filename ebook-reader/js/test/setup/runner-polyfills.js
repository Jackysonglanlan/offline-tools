import assert from "node:assert/strict";

/**
 * Minimal, per-test browser polyfills for build-free ESM unit tests in Node.
 * Install inside a test / beforeEach and call restore() in afterEach.
 */
export function installBrowserPolyfills({
	globalVars = {},
	frameMs = 16,
	document: customDocument = null,
	resizeObserverImpl = null,
	mutationObserverImpl = null,
} = {}) {
	const previous = new Map();
	const rafQueue = new Map();
	let nextRafId = 1;
	let rafTimer = null;

	function setGlobal(key, value) {
		previous.set(key, {
			existed: Object.hasOwn(globalThis, key),
			value: globalThis[key],
		});
		globalThis[key] = value;
	}

	function flushRafQueue() {
		rafTimer = null;
		const entries = Array.from(rafQueue.entries());
		rafQueue.clear();
		const now = performance.now();
		for (const [, cb] of entries) {
			cb(now);
		}
	}

	function requestAnimationFrame(cb) {
		const id = nextRafId++;
		rafQueue.set(id, cb);
		if (rafTimer === null) {
			rafTimer = setTimeout(flushRafQueue, frameMs);
		}
		return id;
	}

	function cancelAnimationFrame(id) {
		rafQueue.delete(id);
		if (rafQueue.size === 0 && rafTimer !== null) {
			clearTimeout(rafTimer);
			rafTimer = null;
		}
	}

	class FakeStyle {
		constructor() {
			this._props = new Map();
		}
		setProperty(name, value, priority = "") {
			this._props.set(name.toLowerCase(), { value: String(value), priority });
		}
		removeProperty(name) {
			const key = name.toLowerCase();
			const prev = this._props.get(key)?.value ?? "";
			this._props.delete(key);
			return prev;
		}
		getPropertyValue(name) {
			return this._props.get(name.toLowerCase())?.value ?? "";
		}
	}

	class FakeElement {
		constructor(tagName = "div", ownerDocument = null) {
			this.tagName = tagName.toUpperCase();
			this.ownerDocument = ownerDocument;
			this.style = new FakeStyle();
			this.children = [];
			this.attributes = new Map();
			this._listeners = new Map();
		}
		setAttribute(k, v) {
			this.attributes.set(k, String(v));
		}
		getAttribute(k) {
			return this.attributes.get(k) ?? null;
		}
		addEventListener(type, fn) {
			const list = this._listeners.get(type) ?? new Set();
			list.add(fn);
			this._listeners.set(type, list);
		}
		removeEventListener(type, fn) {
			this._listeners.get(type)?.delete(fn);
		}
		querySelector() {
			return null;
		}
		querySelectorAll() {
			return [];
		}
	}

	class FakeDocument {
		constructor() {
			this.body = new FakeElement("body", this);
			this.documentElement = new FakeElement("html", this);
			this.head = new FakeElement("head", this);
			this.visibilityState = "visible";
			this.fonts = { ready: Promise.resolve() };
			this.images = [];
			this._listeners = new Map();
		}
		createElement(tag) {
			return new FakeElement(tag, this);
		}
		getElementById() {
			return null;
		}
		addEventListener(type, fn) {
			const list = this._listeners.get(type) ?? new Set();
			list.add(fn);
			this._listeners.set(type, list);
		}
		removeEventListener(type, fn) {
			this._listeners.get(type)?.delete(fn);
		}
	}

	const doc = customDocument ?? new FakeDocument();

	class FakeResizeObserver {
		constructor(cb) {
			this._cb = cb;
			this._targets = new Set();
		}
		observe(target) {
			this._targets.add(target);
		}
		unobserve(target) {
			this._targets.delete(target);
		}
		disconnect() {
			this._targets.clear();
		}
		trigger(entries = []) {
			this._cb(entries, this);
		}
	}

	class FakeMutationObserver {
		constructor(cb) {
			this._cb = cb;
			this._targets = new Set();
		}
		observe(target, opts) {
			this._targets.add({ target, opts });
		}
		disconnect() {
			this._targets.clear();
		}
		trigger(mutations = []) {
			this._cb(mutations, this);
		}
	}

	const RO = resizeObserverImpl ?? FakeResizeObserver;
	const MO = mutationObserverImpl ?? FakeMutationObserver;

	const win = {
		document: doc,
		ResizeObserver: RO,
		MutationObserver: MO,
		requestAnimationFrame,
		cancelAnimationFrame,
		performance: globalThis.performance,
		addEventListener: doc.addEventListener.bind(doc),
		removeEventListener: doc.removeEventListener.bind(doc),
	};
	win.defaultView = win;
	doc.defaultView = win;

	setGlobal("window", win);
	setGlobal("document", doc);
	setGlobal("requestAnimationFrame", requestAnimationFrame);
	setGlobal("cancelAnimationFrame", cancelAnimationFrame);
	setGlobal("ResizeObserver", RO);
	setGlobal("MutationObserver", MO);
	setGlobal("self", globalThis);

	Object.entries(globalVars).forEach(([k, v]) => {
		setGlobal(k, v);
	});

	return {
		doc,
		window: win,
		FakeElement,
		FakeStyle,
		assert,
		restore() {
			if (rafTimer !== null) {
				clearTimeout(rafTimer);
				rafTimer = null;
			}
			rafQueue.clear();
			for (const [key, entry] of previous.entries()) {
				if (entry.existed) {
					globalThis[key] = entry.value;
				} else {
					delete globalThis[key];
				}
			}
			previous.clear();
		},
	};
}
