// Compiles one Go package with its tests, links it and runs the tests, all in
// WebAssembly. The `go` command cannot run here (it starts other programs), so
// this calls the compiler and linker the way `go test` would.
(function () {
  const PKG = "exercise";
  const encoder = new TextEncoder();

  async function program(module, argv, limit = 200_000) {
    const go = new Go();
    go.argv = argv;
    go.env = { HOME: "/tmp", TMPDIR: "/tmp", GOGC: "200" };
    let output = "";
    goFiles.onOutput((text) => {
      if (output.length < limit) output += text;
    });
    let code = 0;
    go.exit = (c) => { code = c; };
    await go.run(await WebAssembly.instantiate(module, go.importObject));
    return { code, output };
  }

  // Top-level `func TestName(t *testing.T)` declarations, as `go test` finds them.
  function testNames(files) {
    const names = [];
    for (const f of files) {
      if (!f.name.endsWith("_test.go")) continue;
      for (const m of f.content.matchAll(/^func (Test(?:[^a-z\s(][\w]*)?)\(\s*\w+\s+\*testing\.T\s*\)/gm)) names.push(m[1]);
    }
    return names;
  }

  function testMain(names) {
    return `package main

import (
	"os"
	"testing"
	"testing/internal/testdeps"

	_test "${PKG}"
)

var tests = []testing.InternalTest{
${names.map((n) => `\t{"${n}", _test.${n}},`).join("\n")}
}

func main() {
	os.Args = append(os.Args, "-test.v")
	os.Exit(testing.MainStart(testdeps.TestDeps{}, tests, nil, nil, nil).Run())
}
`;
  }

  /**
   * toolchain: { compile, link: WebAssembly.Module, importcfg: string }
   * files: [{ name, content }], one package, names ending .go
   */
  async function runTests(toolchain, files, step = () => {}) {
    goFiles.reset();
    const names = testNames(files);
    if (names.length === 0) return { ok: false, stage: "compile", output: "No tests found.\n" };
    if (files.some((f) => !/^[\w-]+\.go$/.test(f.name))) return { ok: false, stage: "compile", output: "File names must be plain .go names.\n" };

    for (const f of files) goFiles.write(`/work/${f.name}`, encoder.encode(f.content));
    goFiles.write("/work/main/testmain.go", encoder.encode(testMain(names)));
    goFiles.write("/work/importcfg", encoder.encode(`${toolchain.importcfg}packagefile ${PKG}=/work/pkg.a\n`));
    const common = ["-lang=go1.27", "-importcfg", "/work/importcfg", "-pack"];

    step("compiling");
    let r = await program(toolchain.compile, ["compile", "-o", "/work/pkg.a", "-p", PKG, ...common, ...files.map((f) => f.name)]);
    if (r.code !== 0) return { ok: false, stage: "compile", output: r.output };
    r = await program(toolchain.compile, ["compile", "-o", "/work/main.a", "-p", "main", ...common, "/work/main/testmain.go"]);
    if (r.code !== 0) return { ok: false, stage: "compile", output: r.output };

    step("linking");
    r = await program(toolchain.link, ["link", "-o", "/work/test.wasm", "-importcfg", "/work/importcfg", "-s", "-w", "/work/main.a"]);
    if (r.code !== 0) return { ok: false, stage: "link", output: r.output };

    step("testing");
    const test = await WebAssembly.compile(goFiles.read("/work/test.wasm"));
    r = await program(test, ["test"]);
    return { ok: r.code === 0, stage: "test", output: r.output };
  }

  globalThis.goRunner = { runTests, testNames };
})();
