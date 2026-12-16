export function createAppContext(deps = {}) {
	const controller = new AbortController();
	const disposers = [];
	let isDisposed = false;

	/**
	 * Register a cleanup callback (such as a `watch()` stop function,
	 * event listener removal, or timer clear) to run on `destroy()`.
	 */
	function onDispose(cleanup) {
		if (typeof cleanup !== "function") {
			throw new TypeError("onDispose expects a cleanup function");
		}

		// No silent leaks if disposed late:
		//
		// If an async mutator finishes registering after ctx.destroy() was already called, runs the disposer immediately rather than
		// leaving a dangling watcher behind.
		if (isDisposed) {
			runCleanup(cleanup);
			return;
		}

		disposers.push(cleanup);
	}

	/**
	 * Create a child context bound to the same `deps` (or overrides) that is
	 * automatically destroyed when the parent context is destroyed.
	 */
	function createChildContext(childDeps = {}) {
		const child = createAppContext({ ...deps, ...childDeps });
		onDispose(() => child.destroy());
		return child;
	}

	/**
	 * Tear down in LIFO (reverse registration) order and abort `signal`.
	 */
	function destroy(reason) {
		if (isDisposed) return;
		isDisposed = true;

		if (!controller.signal.aborted) {
			controller.abort(
				reason ?? new DOMException("Context disposed", "AbortError"),
			);
		}

		// Resources registered later (like child UI watchers) tear down before earlier shared resources, mirroring stack unwind order
		while (disposers.length > 0) {
			const cleanup = disposers.pop();
			runCleanup(cleanup);
		}
	}

	return {
		deps,
		get signal() {
			return controller.signal;
		},
		get isDisposed() {
			return isDisposed;
		},
		onDispose,
		createChildContext,
		destroy, // Caller can call destroy() when switching views or unmounting
	};
}

function runCleanup(cleanup) {
	// Wrapping each disposer in try / catch ensures one throwing cleanup callback never skips remaining disposers
	try {
		cleanup();
	} catch (err) {
		console.error("[ctx.destroy] cleanup error:", err);
	}
}
