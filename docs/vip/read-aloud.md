# Read aloud

Every heading in the members area has a speaker button. The page title reads the whole page; any other heading reads its section, up to the next heading at the same level. Code blocks and tables are summarised in one sentence rather than read out.

## Voices

- The open [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) speech model (82 million parameters, Apache 2.0 licence) runs in a worker inside the reader's browser (`src/components/vip/voice.worker.ts`). British voices Emma, George, Fable and Isabella, and American voices Heart and Bella.
  - The model (about 92 MB) is downloaded from Hugging Face the first time and then cached by the browser.
  - The text being read never leaves the browser. There is no key and no cost, and it does not use the assistant's daily allowance.
  - The speech runtime (ONNX Runtime Web) is copied from `node_modules` into `public/vip-tts/` before every build by `scripts/copy-voice-runtime.mjs`, so no script is loaded from a third party. The script fails the build if the runtime does not match the version the library expects.
- The browser's own system voices (Web Speech API) are not used: they sound robotic. If the model cannot load, the player says so and offers nothing else.

## What the site allows for it

Only on `/vip` pages and script chunks (`next.config.mjs`):

- `script-src` adds `'wasm-unsafe-eval'` so WebAssembly can run.
- `connect-src` adds `https://huggingface.co` and `https://*.hf.co` for the model download.
- `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` make the page cross-origin isolated, so the model can use several processor threads.

Public pages keep the strict policy.

## If the voice does not start

The speech runtime uses several processor threads, and on some machines that
never finishes starting and reports nothing. If the worker is silent for 40
seconds it is replaced by one that uses a single thread (slower, but it
starts), and the browser remembers this once it has worked
(`bls-voice-one-thread` in local storage). If that stalls too, the player says
which step stopped. The model stays stored in the browser between visits.

## What can be read

- A section, from the speaker beside its heading.
- The whole page, from the button above it.
- Only the highlighted text, with "Read" in the bar that appears.

## Code blocks

Code is not read symbol by symbol. A page's explanations are written ahead of
time in the content repo, in `explain/<page path>.json`, as
`{"<key>": "explanation"}` where the key is `codeKey()` of the block
(`src/components/vip/codeKey.ts`). No model is called while reading. A block
with no explanation, or one edited since it was written, falls back to the
comments inside it.

The value can also walk through the block, as a list of
`[first line, last line, what to say]`. Those lines are highlighted while the
words are spoken. "Walk me through this page" reads the page from the top,
scrolling as it goes.

## Order of work

Sentences are made one at a time and the page chooses the order: the one being
waited for first, then up to 30 ahead. A change of voice or speed waits only
for the sentence already being made. When the model is already stored, opening
a page makes its first 8 sentences in the background, so play starts at once.
