// The small in-memory file system the Go compiler, linker and test binary see.
// wasm_exec.js uses globalThis.fs, process and path when they already exist, so
// this file must be loaded before it.
(function () {
  const files = new Map(); // path -> Uint8Array
  const dirs = new Set(["/", "/tmp", "/work"]);
  const open = new Map(); // fd -> {path, pos, append}
  let nextFd = 100;
  let cwd = "/work";
  let out = (_text) => {};

  const resolve = (...parts) => {
    const stack = [];
    for (const piece of parts.reduce((acc, p) => (String(p).startsWith("/") ? String(p) : `${acc}/${p}`), cwd).split("/")) {
      if (piece === "..") stack.pop();
      else if (piece && piece !== ".") stack.push(piece);
    }
    return `/${stack.join("/")}`;
  };
  const fail = (code) => Object.assign(new Error(code), { code });
  const parent = (p) => p.slice(0, p.lastIndexOf("/")) || "/";
  const stat = (p) => {
    const dir = dirs.has(p);
    if (!dir && !files.has(p)) throw fail("ENOENT");
    const size = dir ? 0 : files.get(p).length;
    return {
      isDirectory: () => dir,
      dev: 1, ino: 1, mode: dir ? 0o40755 : 0o100644, nlink: 1, uid: 0, gid: 0, rdev: 0,
      size, blksize: 4096, blocks: Math.ceil(size / 512), atimeMs: 0, mtimeMs: 0, ctimeMs: 0,
    };
  };
  const at = (fd) => {
    const f = open.get(fd);
    if (!f) throw fail("EBADF");
    return f;
  };

  const decoder = new TextDecoder();
  const writeSync = (fd, buf, offset = 0, length = buf.length, position = null) => {
    if (fd === 1 || fd === 2) {
      out(decoder.decode(buf.subarray(offset, offset + length), { stream: true }));
      return length;
    }
    const f = at(fd);
    let data = files.get(f.path);
    const pos = position ?? (f.append ? data.length : f.pos);
    const end = pos + length;
    if (end > data.length) {
      // Grow with spare room, so many small writes do not copy the file each time.
      if (end > data.buffer.byteLength) {
        const bigger = new Uint8Array(Math.max(end * 2, 4096));
        bigger.set(data);
        data = bigger.subarray(0, end);
      } else data = new Uint8Array(data.buffer, 0, end);
      files.set(f.path, data);
    }
    data.set(buf.subarray(offset, offset + length), pos);
    if (position === null) f.pos = end;
    return length;
  };

  // Each call answers through a Node-style callback.
  const call = (fn) => (...args) => {
    const done = args.pop();
    let result;
    try {
      result = fn(...args);
    } catch (e) {
      return done(e);
    }
    done(null, result);
  };

  const constants = { O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128, O_TRUNC: 512, O_APPEND: 1024, O_DIRECTORY: 65536 };

  globalThis.fs = {
    constants,
    writeSync,
    write: call(writeSync),
    open: call((path, flags) => {
      const p = resolve(path);
      const exists = files.has(p) || dirs.has(p);
      if (exists && flags & constants.O_CREAT && flags & constants.O_EXCL) throw fail("EEXIST");
      if (!exists) {
        if (!(flags & constants.O_CREAT)) throw fail("ENOENT");
        if (!dirs.has(parent(p))) throw fail("ENOENT");
        files.set(p, new Uint8Array(0));
      } else if (flags & constants.O_TRUNC && files.has(p)) files.set(p, new Uint8Array(0));
      const fd = nextFd++;
      open.set(fd, { path: p, pos: 0, append: Boolean(flags & constants.O_APPEND) });
      return fd;
    }),
    close: call((fd) => void open.delete(fd)),
    read: call((fd, buf, offset, length, position) => {
      if (fd === 0) return 0;
      const f = at(fd);
      const data = files.get(f.path);
      const pos = position ?? f.pos;
      const n = Math.max(0, Math.min(length, data.length - pos));
      buf.set(data.subarray(pos, pos + n), offset);
      if (position === null) f.pos = pos + n;
      return n;
    }),
    stat: call((p) => stat(resolve(p))),
    lstat: call((p) => stat(resolve(p))),
    fstat: call((fd) => (fd < 3 ? { ...stat("/"), isDirectory: () => false, mode: 0o20666 } : stat(at(fd).path))),
    readdir: call((path) => {
      const p = resolve(path);
      if (!dirs.has(p)) throw fail("ENOTDIR");
      return [...files.keys(), ...dirs].filter((k) => k !== p && parent(k) === p).map((k) => k.slice(k.lastIndexOf("/") + 1));
    }),
    mkdir: call((path) => {
      const p = resolve(path);
      if (dirs.has(p) || files.has(p)) throw fail("EEXIST");
      if (!dirs.has(parent(p))) throw fail("ENOENT");
      dirs.add(p);
    }),
    unlink: call((p) => {
      if (!files.delete(resolve(p))) throw fail("ENOENT");
    }),
    rmdir: call((p) => void dirs.delete(resolve(p))),
    rename: call((from, to) => {
      const f = resolve(from);
      if (!files.has(f)) throw fail("ENOENT");
      files.set(resolve(to), files.get(f));
      files.delete(f);
    }),
    ftruncate: call((fd, length) => void files.set(at(fd).path, files.get(at(fd).path).slice(0, length))),
    truncate: call((p, length) => void files.set(resolve(p), files.get(resolve(p)).slice(0, length))),
    fsync: call(() => {}),
    chmod: call(() => {}),
    fchmod: call(() => {}),
    chown: call(() => {}),
    fchown: call(() => {}),
    utimes: call(() => {}),
  };

  const process = {
    pid: 1, ppid: 0,
    getuid: () => 0, getgid: () => 0, geteuid: () => 0, getegid: () => 0, getgroups: () => [],
    umask: () => 0o22,
    cwd: () => cwd,
    chdir: (p) => { cwd = resolve(p); },
  };
  Object.defineProperty(globalThis, "process", { value: process, configurable: true, writable: true });
  globalThis.path = { resolve };

  globalThis.goFiles = {
    write(path, data) {
      const p = resolve(path);
      for (let d = parent(p); !dirs.has(d); d = parent(d)) dirs.add(d);
      files.set(p, data);
    },
    read: (path) => files.get(resolve(path)),
    // Forget everything a previous run left, keeping the prepared libraries.
    reset() {
      for (const k of [...files.keys()]) if (!k.startsWith("/lib/")) files.delete(k);
      for (const k of [...dirs]) if (!["/", "/tmp", "/work", "/lib"].includes(k)) dirs.delete(k);
      open.clear();
      cwd = "/work";
    },
    onOutput(fn) { out = fn; },
  };
})();
