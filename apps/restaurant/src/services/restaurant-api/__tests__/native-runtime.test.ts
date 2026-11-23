import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { transformSync } from "@babel/core";

test("Android CMake path configuration survives repeated prebuilds", () => {
  const { configureGradle } = require("../../../../plugins/withAndroidCmakePaths.cjs");
  const source = "android {\n    defaultConfig {\n        applicationId 'example'\n    }\n}";
  const configured = configureGradle(source);
  assert.ok(configured.includes('version "3.31.6"'));
  assert.ok(configured.includes('new File(android.sdkDirectory, "cmake/3.31.6").exists()'));
  assert.ok(configured.indexOf('version "3.31.6"') < configured.indexOf("defaultConfig"));
  assert.ok(configured.includes("applicationId 'example'"));
  assert.equal(configureGradle(configured), configured);
  const { mergeContents } = require("@expo/config-plugins/build/utils/generateCode");
  const previous = mergeContents({
    src: source,
    newSrc: '    externalNativeBuild { cmake { version "3.22.1" } }',
    tag: "restaurant-windows-cmake",
    anchor: /defaultConfig\s*\{/,
    offset: 0,
    comment: "//",
  }).contents;
  assert.equal(configureGradle(previous), configured);
  assert.throws(() => configureGradle("android {}"), /defaultConfig/);
});

test("CSS interop warning previews remain bounded and never invoke prop getters", () => {
  const root = path.dirname(require.resolve("react-native-css-interop/package.json"));
  const source = fs.readFileSync(path.join(root, "dist/runtime/native/render-component.js"), "utf8");
  const tree = ts.createSourceFile("render-component.js", source, ts.ScriptTarget.Latest, true);
  const formatter = tree.statements.find((node) => ts.isFunctionDeclaration(node) && node.name?.text === "stringify");
  assert.ok(formatter);
  let getterCalls = 0;
  const props: Record<string, unknown> = { label: "preview", text: "a".repeat(10000) };
  Object.defineProperty(props, "navigation", {
    enumerable: true,
    get() {
      getterCalls++;
      throw Error("Getter must not run");
    },
  });
  props.owner = props;
  // Repeated owners/Fiber-like shared graphs caused exponential traversal in
  // the old recursive JSON replacer and froze the native JS thread.
  let graph: unknown = props;
  for (let depth = 0; depth < 1000; depth++) graph = { child: graph, sibling: graph };
  props.children = graph;
  const result = vm.runInNewContext(`(${formatter.getText(tree)})(props)`, { props }, { timeout: 1000 });
  assert.equal(getterCalls, 0);
  assert.ok(result.length < 5000);
  const preview = JSON.parse(result);
  assert.equal(preview.label, "preview");
  assert.equal(preview.navigation, "[Getter]");
  assert.equal(preview.owner, "[Circular]");
  assert.ok(result.includes("[Truncated]"));
});

test("sheet Dimensions updates execute on a UI runtime without a global window and unsubscribe", () => {
  const root = path.dirname(require.resolve("@gorhom/bottom-sheet/package.json"));
  const filename = path.join(root, "src/hooks/useAnimatedLayout.ts");
  const transformed = transformSync(fs.readFileSync(filename, "utf8"), {
    filename,
    babelrc: false,
    configFile: false,
    plugins: ["@babel/plugin-transform-typescript", "react-native-reanimated/plugin"],
  });
  assert.ok(transformed?.code);
  const compiled = ts.transpileModule(transformed.code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  let listener: ((event: unknown) => void) | undefined;
  let cleanup: (() => void) | undefined;
  let removed = false;
  const modules: Record<string, unknown> = {
    react: {
      useMemo: (fn: () => unknown) => fn(),
      useState: (fn: () => unknown) => [fn()],
      useEffect: (fn: () => () => void) => {
        cleanup = fn();
      },
    },
    "react-native": {
      Dimensions: {
        get: () => ({ height: 800, width: 400 }),
        addEventListener: (_event: string, fn: typeof listener) => {
          listener = fn;
          return {
            remove: () => {
              removed = true;
            },
          };
        },
      },
    },
    "react-native-reanimated": {
      useAnimatedReaction: () => {},
      makeMutable: (value: unknown) => ({
        value,
        modify(worklet: any) {
          const execute = vm.runInNewContext(`(${worklet.__initData.code})`, {}, { timeout: 1000 });
          this.value = execute.call({ __closure: worklet.__closure }, this.value);
        },
      }),
    },
    "../constants": { INITIAL_CONTAINER_LAYOUT: { offset: {} }, INITIAL_LAYOUT_VALUE: -999 },
  };
  const module = { exports: {} as { useAnimatedLayout?: (...args: unknown[]) => any } };
  vm.runInNewContext(`(function(require,module,exports){${compiled}\n})`, { global: { Error } })(
    (name: string) => {
      assert.ok(name in modules, `Unexpected import ${name}`);
      return modules[name];
    },
    module,
    module.exports,
  );
  const state = module.exports.useAnimatedLayout!(undefined, 0, 0);
  assert.ok(listener && cleanup);
  const windowDimensions = { height: 600, width: 400, fontScale: 1.3, scale: 2 };
  listener({ window: windowDimensions });
  assert.deepEqual(state.value.window, windowDimensions);
  cleanup();
  assert.equal(removed, true);
});
