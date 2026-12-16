function UI() {
	// body...
}

// 生成可取消的下一帧，用于等待 UI paint
//
// Usage:
//
//   for (let frame = 0; frame < maxFrames; frame++) {
//     signal?.throwIfAborted();
//
//     // wait at least `minFrames` paint before acting
//     await nextAnimationFrame(signal);
//     signal?.throwIfAborted();
//
//     if (frame + 1 >= minFrames ) {
//
//     }
//   }
//
// @signal: AbortController.signal, use this if want to stop waiting
UI.nextAnimationFrame = (signal) => {
	return new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
			return;
		}

		let rafId = 0;

		const onAbort = () => {
			cancelAnimationFrame(rafId);
			reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
		};

		rafId = requestAnimationFrame((now) => {
			signal?.removeEventListener("abort", onAbort);
			resolve(now);
		});

		signal?.addEventListener("abort", onAbort, { once: true });
	});
};

export default UI;
