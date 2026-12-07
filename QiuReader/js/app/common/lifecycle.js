// Lightweight startup & teardown coordinator: top-level composition root
export function createAppContext() {
  const controller = new AbortController();
  const disposers = [];

  return {
    signal: controller.signal,
    onDispose(fn) {
      disposers.push(fn);
    },
    destroy() {
      controller.abort();
      while (disposers.length) {
        const dispose = disposers.pop();
        dispose();
      }
    },
  };
}
