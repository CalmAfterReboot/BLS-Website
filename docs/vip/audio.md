# Lesson audio made ahead of time

Read aloud plays a pre-made clip when one exists for the sentence and the chosen
voice, and makes the sentence in the browser when one does not (other voices,
highlighted text, edited sentences).

- Clips live on the `audio` branch of the private content repository, as
  `clips/<first two characters>/<name>.mp3` (mono, 32 kilobits a second).
- A clip's name is a hash of the voice and the exact sentence, so an edit never
  plays stale audio.
- `/api/vip/audio` serves them to the signed-in owner only.
- `scripts/make-lesson-audio.mjs` makes them (usage at the top of the file).
- To turn pre-made audio off, delete the `audio` branch. Nothing else breaks.
