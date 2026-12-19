// 把某个时间窗口内连续多次的回调降为 1 次 onFinish 回调
export default function Debouncer(onFinish, quietMs = 120) {
	let timer = null;
	let disposed = false;

	function fire(args) {
		if (disposed) return;

		clearTimeout(timer);
		timer = setTimeout(() => {
			timer = null;
			if (!disposed) {
				onFinish?.(args);
			}
		}, quietMs);
	}

	function cancel() {
		clearTimeout(timer);
		timer = null;
	}

	function dispose() {
		disposed = true;
		cancel();
	}

	return {
		fire, // 传递每次回调
		cancel, //
		dispose, //
	};
}
