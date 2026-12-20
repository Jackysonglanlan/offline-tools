const S = globalThis.sanctuary ?? window.sanctuary;

if (!S) {
  throw new Error(
    "Sanctuary global not found. Ensure sanctuary@3.1.0.js loads before ESM imports."
  );
}

export default S;
