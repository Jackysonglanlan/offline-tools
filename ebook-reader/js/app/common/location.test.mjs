import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
// Adjust path to your build-free ESM module (must have .js extension for Node)
import { Location } from "./location.js";

describe("Location", () => {
	// let env;
	// let cacheBust = 0;

	// beforeEach(async () => {
	// 	env = installBrowserPolyfills({ frameMs: 5 });
	// 	// Evaluated AFTER globalThis.window and globalThis.document exist
	// 	await import(`../js/app/reader/utils.js?test=${++cacheBust}`);
	// });

	// afterEach(() => {
	// 	env.restore();
	// });

	const localStorageMock = () => {
		let store = {};
		return {
			getItem(key) {
				return store[key] ?? null;
			},
			setItem(key, value) {
				store[key] = String(value);
			},
			removeItem(key) {
				delete store[key];
			},
			clear() {
				store = {};
			},
			get length() {
				return Object.keys(store).length;
			},
			key(index) {
				return Object.keys(store)[index] ?? null;
			},
		};
	};

	it("recordCurrentLocation save new json when no key exist", async (t) => {
		const mockStorage = localStorageMock();
		const key = "notExistKey";
		mockStorage.setItem("reading", key);

		Location.recordCurrentLocation(
			{ start: { cfi: "xxx", href: "xxx.html" } },
			mockStorage,
		);

		const bookKey = `currentLocationCfi${key}`;
		assert.strictEqual(
			mockStorage.getItem(bookKey),
			'{"xxx.html":"xxx","lastTime":"xxx"}',
		);
	});

	it("recordCurrentLocation update lastTime key to last record", async (t) => {
		const mockStorage = localStorageMock();
		const key = "notExistKey";
		mockStorage.setItem("reading", key);

		Location.recordCurrentLocation(
			{ start: { cfi: "xxx", href: "xxx.html" } },
			mockStorage,
		);
		Location.recordCurrentLocation(
			{ start: { cfi: "yyy", href: "yyy.html" } },
			mockStorage,
		);
		Location.recordCurrentLocation(
			{ start: { cfi: "zzz", href: "zzz.html" } },
			mockStorage,
		);

		const bookKey = `currentLocationCfi${key}`;
		assert.ok(mockStorage.getItem(bookKey).includes('"lastTime":"zzz"'));
	});

	it("recordCurrentLocation update json when key exist", async (t) => {
		const mockStorage = localStorageMock();
		const key = "existKey";
		mockStorage.setItem("reading", key);
		const bookKey = `currentLocationCfi${key}`;
		mockStorage.setItem(bookKey, '{"foo.html": "foo"}');

		Location.recordCurrentLocation(
			{ start: { cfi: "xxx", href: "xxx.html" } },
			mockStorage,
		);

		assert.strictEqual(
			mockStorage.getItem(bookKey),
			'{"foo.html":"foo","xxx.html":"xxx","lastTime":"xxx"}',
		);
	});

	it("getCurrentLocation get null when key NOT exist", async (t) => {
		const mockStorage = localStorageMock();

		// no book
		let loc = Location.getCurrentLocation("non-exit", mockStorage);
		assert.ok(!loc);

		// has book, no chapter
		const key = "noExistKey";
		mockStorage.setItem("reading", key);
		loc = Location.getCurrentLocation("non-exit", mockStorage);
		assert.ok(!loc);
	});

	it("getCurrentLocation get loc value when key exist", async (t) => {
		const mockStorage = localStorageMock();
		const key = "existKey";
		mockStorage.setItem("reading", key);
		const bookKey = `currentLocationCfi${key}`;
		mockStorage.setItem(bookKey, '{"foo.html": "foo"}');

		const loc = Location.getCurrentLocation("foo.html", mockStorage);
		assert.strictEqual(loc, "foo");
	});
});
