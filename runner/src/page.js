// The only door into the runner: messages from the members pages.
(function () {
  const PARENTS = self.RUNNER_PARENTS;
  const LIMIT_MS = 30_000; // counted from the start of compiling, not the download
  const MAX_SOURCE = 200_000;
  let worker;
  let current; // { id, origin, timer }

  const reply = (message) => current && parent.postMessage(message, current.origin);
  const finish = (result) => {
    reply(result);
    clearTimeout(current?.timer);
    current = undefined;
  };
  const stop = (output) => {
    worker?.terminate();
    worker = undefined;
    finish({ type: "bls-result", id: current?.id, ok: false, stage: "runner", output, ms: 0 });
  };

  function start() {
    worker = new Worker("worker.js");
    worker.onmessage = ({ data }) => {
      if (!current || data.id !== current.id) return;
      // Copy only the expected fields: the code under test can post messages too.
      if (data.type === "status") {
        if (data.phase === "compiling") current.timer = setTimeout(() => stop("Stopped after 30 seconds. Look for a loop that never ends.\n"), LIMIT_MS);
        reply({ type: "bls-status", id: current.id, phase: String(data.phase) });
      } else if (data.type === "result") {
        finish({ type: "bls-result", id: current.id, ok: data.ok === true, stage: String(data.stage), output: String(data.output).slice(0, 200_000), ms: Number(data.ms) || 0 });
      }
    };
    worker.onerror = () => stop("The runner crashed, most likely out of memory.\n");
  }

  addEventListener("message", (event) => {
    if (event.source !== parent || !PARENTS.includes(event.origin)) return;
    const { type, id, files } = event.data ?? {};
    if (type === "bls-hello") return parent.postMessage({ type: "bls-ready" }, event.origin);
    if (type !== "bls-run" || current) return;
    const valid = Array.isArray(files) && files.length > 0 && files.length <= 20 && files.every((f) => typeof f?.name === "string" && typeof f?.content === "string") && files.reduce((n, f) => n + f.content.length, 0) <= MAX_SOURCE;
    if (!valid) return parent.postMessage({ type: "bls-result", id, ok: false, stage: "runner", output: "The exercise files are not valid.\n", ms: 0 }, event.origin);
    current = { id, origin: event.origin };
    if (!worker) start();
    worker.postMessage({ id, files: files.map((f) => ({ name: f.name, content: f.content })) });
  });
})();
