// Shared by the inspector and engine without loading the generated WASM module.
export const sha256 = async (bytes) => Array.from(new Uint8Array(
  await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
