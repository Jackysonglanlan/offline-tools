// To keep the UI responsive at 60fps, break the work into time-sliced chunks using a time-budget loop
// (typically 8ms–12ms per chunk, leaving breathing room inside a 16.6ms frame) and yield back to the
// Event Loop between chunks.
export function yieldToMain() {
  // scheduler.yield() (Modern Standard):
  //
  // Tells the browser to yield so pending user clicks and frame paints can run, then resumes your continuation at
  // high priority ahead of unrelated background tasks.

  if (globalThis.scheduler?.yield) {
    return scheduler.yield();
  }

  // setTimeout(resolve, 0) (Universal Fallback):
  //
  // Pushes the remainder of your loop into the Macrotask Queue, letting the browser drain microtasks, paint the
  // screen, and process clicks first.
  return new Promise((resolve) => setTimeout(resolve, 0));
}
