import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import Debouncer from "@/app/utils/debouncer.js";

describe("Debouncer", () => {
	it("reduce invocation to the last one fire call", async (t) => {
		const run = new Promise((resolve, reject) => {
			let count = 0;
			const debouncer = Debouncer((i) => {
				assert.strictEqual(i, 0); // last fire call's arg
				count++;
				resolve(count);
			});

			for (let i = 100; i >= 0; i--) {
				debouncer.fire(i);
			}
		});

		const callCount = await run;

		assert.strictEqual(callCount, 1);
	});
});
