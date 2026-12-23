# Read aloud

Every heading in the members area has a speaker button. The page title reads the whole page; any other heading reads its section, up to the next heading at the same level. Code blocks and tables are summarised in one sentence rather than read out.

## Voices

- **Natural (default).** The open [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) speech model (82 million parameters, Apache 2.0 licence) runs in a worker inside the reader's browser (`src/components/vip/voice.worker.ts`). British voices Emma, George, Fable and Isabella, and American voices Heart and Bella.
  - The model (about 92 MB) is downloaded from Hugging Face the first time and then cached by the browser.
  - The text being read never leaves the browser. There is no key and no cost, and it does not use the assistant's daily allowance.
  - The speech runtime (ONNX Runtime Web) is copied from `node_modules` into `public/vip-tts/` before every build by `scripts/copy-voice-runtime.mjs`, so no script is loaded from a third party. The script fails the build if the runtime does not match the version the library expects.
- **Browser voices (fallback).** The system voices behind the Web Speech API. Used when the natural voice cannot start, or when chosen in the player.

## What the site allows for it

Only on `/vip` pages and script chunks (`next.config.mjs`):

- `script-src` adds `'wasm-unsafe-eval'` so WebAssembly can run.
- `connect-src` adds `https://huggingface.co` and `https://*.hf.co` for the model download.
- `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` make the page cross-origin isolated, so the model can use several processor threads.

Public pages keep the strict policy.
