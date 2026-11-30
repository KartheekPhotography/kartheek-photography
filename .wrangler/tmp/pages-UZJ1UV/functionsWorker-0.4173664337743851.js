var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all2) => {
  for (var name in all2)
    __defProp(target, name, { get: all2[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/_internal/utils.mjs
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
// @__NO_SIDE_EFFECTS__
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name(() => {
    throw /* @__PURE__ */ createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
// @__NO_SIDE_EFFECTS__
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
var init_utils = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/_internal/utils.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    __name(createNotImplementedError, "createNotImplementedError");
    __name(notImplemented, "notImplemented");
    __name(notImplementedClass, "notImplementedClass");
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs
var _timeOrigin, _performanceNow, nodeTiming, PerformanceEntry, PerformanceMark, PerformanceMeasure, PerformanceResourceTiming, PerformanceObserverEntryList, Performance, PerformanceObserver, performance;
var init_performance = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_utils();
    _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
    _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
    nodeTiming = {
      name: "node",
      entryType: "node",
      startTime: 0,
      duration: 0,
      nodeStart: 0,
      v8Start: 0,
      bootstrapComplete: 0,
      environment: 0,
      loopStart: 0,
      loopExit: 0,
      idleTime: 0,
      uvMetricsInfo: {
        loopCount: 0,
        events: 0,
        eventsWaiting: 0
      },
      detail: void 0,
      toJSON() {
        return this;
      }
    };
    PerformanceEntry = class {
      static {
        __name(this, "PerformanceEntry");
      }
      __unenv__ = true;
      detail;
      entryType = "event";
      name;
      startTime;
      constructor(name, options) {
        this.name = name;
        this.startTime = options?.startTime || _performanceNow();
        this.detail = options?.detail;
      }
      get duration() {
        return _performanceNow() - this.startTime;
      }
      toJSON() {
        return {
          name: this.name,
          entryType: this.entryType,
          startTime: this.startTime,
          duration: this.duration,
          detail: this.detail
        };
      }
    };
    PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
      static {
        __name(this, "PerformanceMark");
      }
      entryType = "mark";
      constructor() {
        super(...arguments);
      }
      get duration() {
        return 0;
      }
    };
    PerformanceMeasure = class extends PerformanceEntry {
      static {
        __name(this, "PerformanceMeasure");
      }
      entryType = "measure";
    };
    PerformanceResourceTiming = class extends PerformanceEntry {
      static {
        __name(this, "PerformanceResourceTiming");
      }
      entryType = "resource";
      serverTiming = [];
      connectEnd = 0;
      connectStart = 0;
      decodedBodySize = 0;
      domainLookupEnd = 0;
      domainLookupStart = 0;
      encodedBodySize = 0;
      fetchStart = 0;
      initiatorType = "";
      name = "";
      nextHopProtocol = "";
      redirectEnd = 0;
      redirectStart = 0;
      requestStart = 0;
      responseEnd = 0;
      responseStart = 0;
      secureConnectionStart = 0;
      startTime = 0;
      transferSize = 0;
      workerStart = 0;
      responseStatus = 0;
    };
    PerformanceObserverEntryList = class {
      static {
        __name(this, "PerformanceObserverEntryList");
      }
      __unenv__ = true;
      getEntries() {
        return [];
      }
      getEntriesByName(_name, _type) {
        return [];
      }
      getEntriesByType(type) {
        return [];
      }
    };
    Performance = class {
      static {
        __name(this, "Performance");
      }
      __unenv__ = true;
      timeOrigin = _timeOrigin;
      eventCounts = /* @__PURE__ */ new Map();
      _entries = [];
      _resourceTimingBufferSize = 0;
      navigation = void 0;
      timing = void 0;
      timerify(_fn, _options) {
        throw createNotImplementedError("Performance.timerify");
      }
      get nodeTiming() {
        return nodeTiming;
      }
      eventLoopUtilization() {
        return {};
      }
      markResourceTiming() {
        return new PerformanceResourceTiming("");
      }
      onresourcetimingbufferfull = null;
      now() {
        if (this.timeOrigin === _timeOrigin) {
          return _performanceNow();
        }
        return Date.now() - this.timeOrigin;
      }
      clearMarks(markName) {
        this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
      }
      clearMeasures(measureName) {
        this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
      }
      clearResourceTimings() {
        this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
      }
      getEntries() {
        return this._entries;
      }
      getEntriesByName(name, type) {
        return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
      }
      getEntriesByType(type) {
        return this._entries.filter((e) => e.entryType === type);
      }
      mark(name, options) {
        const entry = new PerformanceMark(name, options);
        this._entries.push(entry);
        return entry;
      }
      measure(measureName, startOrMeasureOptions, endMark) {
        let start;
        let end;
        if (typeof startOrMeasureOptions === "string") {
          start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
          end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
        } else {
          start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
          end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
        }
        const entry = new PerformanceMeasure(measureName, {
          startTime: start,
          detail: {
            start,
            end
          }
        });
        this._entries.push(entry);
        return entry;
      }
      setResourceTimingBufferSize(maxSize) {
        this._resourceTimingBufferSize = maxSize;
      }
      addEventListener(type, listener, options) {
        throw createNotImplementedError("Performance.addEventListener");
      }
      removeEventListener(type, listener, options) {
        throw createNotImplementedError("Performance.removeEventListener");
      }
      dispatchEvent(event) {
        throw createNotImplementedError("Performance.dispatchEvent");
      }
      toJSON() {
        return this;
      }
    };
    PerformanceObserver = class {
      static {
        __name(this, "PerformanceObserver");
      }
      __unenv__ = true;
      static supportedEntryTypes = [];
      _callback = null;
      constructor(callback) {
        this._callback = callback;
      }
      takeRecords() {
        return [];
      }
      disconnect() {
        throw createNotImplementedError("PerformanceObserver.disconnect");
      }
      observe(options) {
        throw createNotImplementedError("PerformanceObserver.observe");
      }
      bind(fn) {
        return fn;
      }
      runInAsyncScope(fn, thisArg, ...args) {
        return fn.call(thisArg, ...args);
      }
      asyncId() {
        return 0;
      }
      triggerAsyncId() {
        return 0;
      }
      emitDestroy() {
        return this;
      }
    };
    performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/perf_hooks.mjs
var init_perf_hooks = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/perf_hooks.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_performance();
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs
var init_performance2 = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs"() {
    init_perf_hooks();
    if (!("__unenv__" in performance)) {
      const proto = Performance.prototype;
      for (const key of Object.getOwnPropertyNames(proto)) {
        if (key !== "constructor" && !(key in performance)) {
          const desc = Object.getOwnPropertyDescriptor(proto, key);
          if (desc) {
            Object.defineProperty(performance, key, desc);
          }
        }
      }
    }
    globalThis.performance = performance;
    globalThis.Performance = Performance;
    globalThis.PerformanceEntry = PerformanceEntry;
    globalThis.PerformanceMark = PerformanceMark;
    globalThis.PerformanceMeasure = PerformanceMeasure;
    globalThis.PerformanceObserver = PerformanceObserver;
    globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
    globalThis.PerformanceResourceTiming = PerformanceResourceTiming;
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/mock/noop.mjs
var noop_default;
var init_noop = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/mock/noop.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    noop_default = Object.assign(() => {
    }, { __unenv__: true });
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/console.mjs
import { Writable } from "node:stream";
var _console, _ignoreErrors, _stderr, _stdout, log, info, trace, debug, table, error, warn, createTask, clear, count, countReset, dir, dirxml, group, groupEnd, groupCollapsed, profile, profileEnd, time, timeEnd, timeLog, timeStamp, Console, _times, _stdoutErrorHandler, _stderrErrorHandler;
var init_console = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/console.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_noop();
    init_utils();
    _console = globalThis.console;
    _ignoreErrors = true;
    _stderr = new Writable();
    _stdout = new Writable();
    log = _console?.log ?? noop_default;
    info = _console?.info ?? log;
    trace = _console?.trace ?? info;
    debug = _console?.debug ?? log;
    table = _console?.table ?? log;
    error = _console?.error ?? log;
    warn = _console?.warn ?? error;
    createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
    clear = _console?.clear ?? noop_default;
    count = _console?.count ?? noop_default;
    countReset = _console?.countReset ?? noop_default;
    dir = _console?.dir ?? noop_default;
    dirxml = _console?.dirxml ?? noop_default;
    group = _console?.group ?? noop_default;
    groupEnd = _console?.groupEnd ?? noop_default;
    groupCollapsed = _console?.groupCollapsed ?? noop_default;
    profile = _console?.profile ?? noop_default;
    profileEnd = _console?.profileEnd ?? noop_default;
    time = _console?.time ?? noop_default;
    timeEnd = _console?.timeEnd ?? noop_default;
    timeLog = _console?.timeLog ?? noop_default;
    timeStamp = _console?.timeStamp ?? noop_default;
    Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
    _times = /* @__PURE__ */ new Map();
    _stdoutErrorHandler = noop_default;
    _stderrErrorHandler = noop_default;
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/node/console.mjs
var workerdConsole, assert, clear2, context, count2, countReset2, createTask2, debug2, dir2, dirxml2, error2, group2, groupCollapsed2, groupEnd2, info2, log2, profile2, profileEnd2, table2, time2, timeEnd2, timeLog2, timeStamp2, trace2, warn2, console_default;
var init_console2 = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/node/console.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_console();
    workerdConsole = globalThis["console"];
    ({
      assert,
      clear: clear2,
      context: (
        // @ts-expect-error undocumented public API
        context
      ),
      count: count2,
      countReset: countReset2,
      createTask: (
        // @ts-expect-error undocumented public API
        createTask2
      ),
      debug: debug2,
      dir: dir2,
      dirxml: dirxml2,
      error: error2,
      group: group2,
      groupCollapsed: groupCollapsed2,
      groupEnd: groupEnd2,
      info: info2,
      log: log2,
      profile: profile2,
      profileEnd: profileEnd2,
      table: table2,
      time: time2,
      timeEnd: timeEnd2,
      timeLog: timeLog2,
      timeStamp: timeStamp2,
      trace: trace2,
      warn: warn2
    } = workerdConsole);
    Object.assign(workerdConsole, {
      Console,
      _ignoreErrors,
      _stderr,
      _stderrErrorHandler,
      _stdout,
      _stdoutErrorHandler,
      _times
    });
    console_default = workerdConsole;
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-console
var init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-console"() {
    init_console2();
    globalThis.console = console_default;
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs
var hrtime;
var init_hrtime = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name(function hrtime2(startTime) {
      const now = Date.now();
      const seconds = Math.trunc(now / 1e3);
      const nanos = now % 1e3 * 1e6;
      if (startTime) {
        let diffSeconds = seconds - startTime[0];
        let diffNanos = nanos - startTime[0];
        if (diffNanos < 0) {
          diffSeconds = diffSeconds - 1;
          diffNanos = 1e9 + diffNanos;
        }
        return [diffSeconds, diffNanos];
      }
      return [seconds, nanos];
    }, "hrtime"), { bigint: /* @__PURE__ */ __name(function bigint() {
      return BigInt(Date.now() * 1e6);
    }, "bigint") });
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs
var ReadStream;
var init_read_stream = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    ReadStream = class {
      static {
        __name(this, "ReadStream");
      }
      fd;
      isRaw = false;
      isTTY = false;
      constructor(fd) {
        this.fd = fd;
      }
      setRawMode(mode) {
        this.isRaw = mode;
        return this;
      }
    };
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs
var WriteStream;
var init_write_stream = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    WriteStream = class {
      static {
        __name(this, "WriteStream");
      }
      fd;
      columns = 80;
      rows = 24;
      isTTY = false;
      constructor(fd) {
        this.fd = fd;
      }
      clearLine(dir3, callback) {
        callback && callback();
        return false;
      }
      clearScreenDown(callback) {
        callback && callback();
        return false;
      }
      cursorTo(x, y, callback) {
        callback && typeof callback === "function" && callback();
        return false;
      }
      moveCursor(dx, dy, callback) {
        callback && callback();
        return false;
      }
      getColorDepth(env2) {
        return 1;
      }
      hasColors(count3, env2) {
        return false;
      }
      getWindowSize() {
        return [this.columns, this.rows];
      }
      write(str, encoding, cb) {
        if (str instanceof Uint8Array) {
          str = new TextDecoder().decode(str);
        }
        try {
          console.log(str);
        } catch {
        }
        cb && typeof cb === "function" && cb();
        return false;
      }
    };
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/tty.mjs
var init_tty = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/tty.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_read_stream();
    init_write_stream();
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/node-version.mjs
var NODE_VERSION;
var init_node_version = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/node-version.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    NODE_VERSION = "22.14.0";
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/process.mjs
import { EventEmitter } from "node:events";
var Process;
var init_process = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/process.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_tty();
    init_utils();
    init_node_version();
    Process = class _Process extends EventEmitter {
      static {
        __name(this, "Process");
      }
      env;
      hrtime;
      nextTick;
      constructor(impl) {
        super();
        this.env = impl.env;
        this.hrtime = impl.hrtime;
        this.nextTick = impl.nextTick;
        for (const prop of [...Object.getOwnPropertyNames(_Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
          const value = this[prop];
          if (typeof value === "function") {
            this[prop] = value.bind(this);
          }
        }
      }
      // --- event emitter ---
      emitWarning(warning, type, code) {
        console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
      }
      emit(...args) {
        return super.emit(...args);
      }
      listeners(eventName) {
        return super.listeners(eventName);
      }
      // --- stdio (lazy initializers) ---
      #stdin;
      #stdout;
      #stderr;
      get stdin() {
        return this.#stdin ??= new ReadStream(0);
      }
      get stdout() {
        return this.#stdout ??= new WriteStream(1);
      }
      get stderr() {
        return this.#stderr ??= new WriteStream(2);
      }
      // --- cwd ---
      #cwd = "/";
      chdir(cwd2) {
        this.#cwd = cwd2;
      }
      cwd() {
        return this.#cwd;
      }
      // --- dummy props and getters ---
      arch = "";
      platform = "";
      argv = [];
      argv0 = "";
      execArgv = [];
      execPath = "";
      title = "";
      pid = 200;
      ppid = 100;
      get version() {
        return `v${NODE_VERSION}`;
      }
      get versions() {
        return { node: NODE_VERSION };
      }
      get allowedNodeEnvironmentFlags() {
        return /* @__PURE__ */ new Set();
      }
      get sourceMapsEnabled() {
        return false;
      }
      get debugPort() {
        return 0;
      }
      get throwDeprecation() {
        return false;
      }
      get traceDeprecation() {
        return false;
      }
      get features() {
        return {};
      }
      get release() {
        return {};
      }
      get connected() {
        return false;
      }
      get config() {
        return {};
      }
      get moduleLoadList() {
        return [];
      }
      constrainedMemory() {
        return 0;
      }
      availableMemory() {
        return 0;
      }
      uptime() {
        return 0;
      }
      resourceUsage() {
        return {};
      }
      // --- noop methods ---
      ref() {
      }
      unref() {
      }
      // --- unimplemented methods ---
      umask() {
        throw createNotImplementedError("process.umask");
      }
      getBuiltinModule() {
        return void 0;
      }
      getActiveResourcesInfo() {
        throw createNotImplementedError("process.getActiveResourcesInfo");
      }
      exit() {
        throw createNotImplementedError("process.exit");
      }
      reallyExit() {
        throw createNotImplementedError("process.reallyExit");
      }
      kill() {
        throw createNotImplementedError("process.kill");
      }
      abort() {
        throw createNotImplementedError("process.abort");
      }
      dlopen() {
        throw createNotImplementedError("process.dlopen");
      }
      setSourceMapsEnabled() {
        throw createNotImplementedError("process.setSourceMapsEnabled");
      }
      loadEnvFile() {
        throw createNotImplementedError("process.loadEnvFile");
      }
      disconnect() {
        throw createNotImplementedError("process.disconnect");
      }
      cpuUsage() {
        throw createNotImplementedError("process.cpuUsage");
      }
      setUncaughtExceptionCaptureCallback() {
        throw createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
      }
      hasUncaughtExceptionCaptureCallback() {
        throw createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
      }
      initgroups() {
        throw createNotImplementedError("process.initgroups");
      }
      openStdin() {
        throw createNotImplementedError("process.openStdin");
      }
      assert() {
        throw createNotImplementedError("process.assert");
      }
      binding() {
        throw createNotImplementedError("process.binding");
      }
      // --- attached interfaces ---
      permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
      report = {
        directory: "",
        filename: "",
        signal: "SIGUSR2",
        compact: false,
        reportOnFatalError: false,
        reportOnSignal: false,
        reportOnUncaughtException: false,
        getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
        writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
      };
      finalization = {
        register: /* @__PURE__ */ notImplemented("process.finalization.register"),
        unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
        registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
      };
      memoryUsage = Object.assign(() => ({
        arrayBuffers: 0,
        rss: 0,
        external: 0,
        heapTotal: 0,
        heapUsed: 0
      }), { rss: /* @__PURE__ */ __name(() => 0, "rss") });
      // --- undefined props ---
      mainModule = void 0;
      domain = void 0;
      // optional
      send = void 0;
      exitCode = void 0;
      channel = void 0;
      getegid = void 0;
      geteuid = void 0;
      getgid = void 0;
      getgroups = void 0;
      getuid = void 0;
      setegid = void 0;
      seteuid = void 0;
      setgid = void 0;
      setgroups = void 0;
      setuid = void 0;
      // internals
      _events = void 0;
      _eventsCount = void 0;
      _exiting = void 0;
      _maxListeners = void 0;
      _debugEnd = void 0;
      _debugProcess = void 0;
      _fatalException = void 0;
      _getActiveHandles = void 0;
      _getActiveRequests = void 0;
      _kill = void 0;
      _preload_modules = void 0;
      _rawDebug = void 0;
      _startProfilerIdleNotifier = void 0;
      _stopProfilerIdleNotifier = void 0;
      _tickCallback = void 0;
      _disconnect = void 0;
      _handleQueue = void 0;
      _pendingMessage = void 0;
      _channel = void 0;
      _send = void 0;
      _linkedBinding = void 0;
    };
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs
var globalProcess, getBuiltinModule, workerdProcess, unenvProcess, exit, features, platform, _channel, _debugEnd, _debugProcess, _disconnect, _events, _eventsCount, _exiting, _fatalException, _getActiveHandles, _getActiveRequests, _handleQueue, _kill, _linkedBinding, _maxListeners, _pendingMessage, _preload_modules, _rawDebug, _send, _startProfilerIdleNotifier, _stopProfilerIdleNotifier, _tickCallback, abort, addListener, allowedNodeEnvironmentFlags, arch, argv, argv0, assert2, availableMemory, binding, channel, chdir, config, connected, constrainedMemory, cpuUsage, cwd, debugPort, disconnect, dlopen, domain, emit, emitWarning, env, eventNames, execArgv, execPath, exitCode, finalization, getActiveResourcesInfo, getegid, geteuid, getgid, getgroups, getMaxListeners, getuid, hasUncaughtExceptionCaptureCallback, hrtime3, initgroups, kill, listenerCount, listeners, loadEnvFile, mainModule, memoryUsage, moduleLoadList, nextTick, off, on, once, openStdin, permission, pid, ppid, prependListener, prependOnceListener, rawListeners, reallyExit, ref, release, removeAllListeners, removeListener, report, resourceUsage, send, setegid, seteuid, setgid, setgroups, setMaxListeners, setSourceMapsEnabled, setuid, setUncaughtExceptionCaptureCallback, sourceMapsEnabled, stderr, stdin, stdout, throwDeprecation, title, traceDeprecation, umask, unref, uptime, version, versions, _process, process_default;
var init_process2 = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_hrtime();
    init_process();
    globalProcess = globalThis["process"];
    getBuiltinModule = globalProcess.getBuiltinModule;
    workerdProcess = getBuiltinModule("node:process");
    unenvProcess = new Process({
      env: globalProcess.env,
      hrtime,
      // `nextTick` is available from workerd process v1
      nextTick: workerdProcess.nextTick
    });
    ({ exit, features, platform } = workerdProcess);
    ({
      _channel,
      _debugEnd,
      _debugProcess,
      _disconnect,
      _events,
      _eventsCount,
      _exiting,
      _fatalException,
      _getActiveHandles,
      _getActiveRequests,
      _handleQueue,
      _kill,
      _linkedBinding,
      _maxListeners,
      _pendingMessage,
      _preload_modules,
      _rawDebug,
      _send,
      _startProfilerIdleNotifier,
      _stopProfilerIdleNotifier,
      _tickCallback,
      abort,
      addListener,
      allowedNodeEnvironmentFlags,
      arch,
      argv,
      argv0,
      assert: assert2,
      availableMemory,
      binding,
      channel,
      chdir,
      config,
      connected,
      constrainedMemory,
      cpuUsage,
      cwd,
      debugPort,
      disconnect,
      dlopen,
      domain,
      emit,
      emitWarning,
      env,
      eventNames,
      execArgv,
      execPath,
      exitCode,
      finalization,
      getActiveResourcesInfo,
      getegid,
      geteuid,
      getgid,
      getgroups,
      getMaxListeners,
      getuid,
      hasUncaughtExceptionCaptureCallback,
      hrtime: hrtime3,
      initgroups,
      kill,
      listenerCount,
      listeners,
      loadEnvFile,
      mainModule,
      memoryUsage,
      moduleLoadList,
      nextTick,
      off,
      on,
      once,
      openStdin,
      permission,
      pid,
      ppid,
      prependListener,
      prependOnceListener,
      rawListeners,
      reallyExit,
      ref,
      release,
      removeAllListeners,
      removeListener,
      report,
      resourceUsage,
      send,
      setegid,
      seteuid,
      setgid,
      setgroups,
      setMaxListeners,
      setSourceMapsEnabled,
      setuid,
      setUncaughtExceptionCaptureCallback,
      sourceMapsEnabled,
      stderr,
      stdin,
      stdout,
      throwDeprecation,
      title,
      traceDeprecation,
      umask,
      unref,
      uptime,
      version,
      versions
    } = unenvProcess);
    _process = {
      abort,
      addListener,
      allowedNodeEnvironmentFlags,
      hasUncaughtExceptionCaptureCallback,
      setUncaughtExceptionCaptureCallback,
      loadEnvFile,
      sourceMapsEnabled,
      arch,
      argv,
      argv0,
      chdir,
      config,
      connected,
      constrainedMemory,
      availableMemory,
      cpuUsage,
      cwd,
      debugPort,
      dlopen,
      disconnect,
      emit,
      emitWarning,
      env,
      eventNames,
      execArgv,
      execPath,
      exit,
      finalization,
      features,
      getBuiltinModule,
      getActiveResourcesInfo,
      getMaxListeners,
      hrtime: hrtime3,
      kill,
      listeners,
      listenerCount,
      memoryUsage,
      nextTick,
      on,
      off,
      once,
      pid,
      platform,
      ppid,
      prependListener,
      prependOnceListener,
      rawListeners,
      release,
      removeAllListeners,
      removeListener,
      report,
      resourceUsage,
      setMaxListeners,
      setSourceMapsEnabled,
      stderr,
      stdin,
      stdout,
      title,
      throwDeprecation,
      traceDeprecation,
      umask,
      uptime,
      version,
      versions,
      // @ts-expect-error old API
      domain,
      initgroups,
      moduleLoadList,
      reallyExit,
      openStdin,
      assert: assert2,
      binding,
      send,
      exitCode,
      channel,
      getegid,
      geteuid,
      getgid,
      getgroups,
      getuid,
      setegid,
      seteuid,
      setgid,
      setgroups,
      setuid,
      permission,
      mainModule,
      _events,
      _eventsCount,
      _exiting,
      _maxListeners,
      _debugEnd,
      _debugProcess,
      _fatalException,
      _getActiveHandles,
      _getActiveRequests,
      _kill,
      _preload_modules,
      _rawDebug,
      _startProfilerIdleNotifier,
      _stopProfilerIdleNotifier,
      _tickCallback,
      _disconnect,
      _handleQueue,
      _pendingMessage,
      _channel,
      _send,
      _linkedBinding
    };
    process_default = _process;
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process
var init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process = __esm({
  "C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process"() {
    init_process2();
    globalThis.process = process_default;
  }
});

// _lib/db.js
function nowText() {
  return (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}
function json(status, data, options = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...options.headers || {}
    }
  });
}
async function checkRateLimit(env2, key, limit, windowMs, blockMs = 36e5) {
  const now = Date.now();
  const windowStart = now - windowMs;
  const row = await env2.DB.prepare("SELECT count, window_start, blocked_until FROM auth_rate_limits WHERE key=?").bind(key).first();
  if (row) {
    if (row.blocked_until && new Date(row.blocked_until).getTime() > now) {
      return { allowed: false, blockedUntil: row.blocked_until };
    }
    if (new Date(row.window_start).getTime() > windowStart) {
      if (row.count >= limit) {
        const blockedUntil = new Date(now + blockMs).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
        await env2.DB.prepare("UPDATE auth_rate_limits SET count=count+1, blocked_until=? WHERE key=?").bind(blockedUntil, key).run();
        return { allowed: false, blockedUntil };
      }
      await env2.DB.prepare("UPDATE auth_rate_limits SET count=count+1 WHERE key=?").bind(key).run();
      return { allowed: true };
    }
    await env2.DB.prepare("UPDATE auth_rate_limits SET count=1, window_start=?, blocked_until=NULL WHERE key=?").bind(nowText(), key).run();
    return { allowed: true };
  }
  await env2.DB.prepare("INSERT INTO auth_rate_limits (key, count, window_start, blocked_until) VALUES (?, 1, ?, NULL)").bind(key, nowText()).run();
  return { allowed: true };
}
async function recordAudit(env2, actor, action, entity, entityId, detail) {
  await env2.DB.prepare(
    `INSERT INTO audit_log (actor, action, entity, entity_id, detail_json) VALUES (?, ?, ?, ?, ?)`
  ).bind(actor, action, entity, entityId, JSON.stringify(detail)).run();
}
var init_db = __esm({
  "_lib/db.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    __name(nowText, "nowText");
    __name(json, "json");
    __name(checkRateLimit, "checkRateLimit");
    __name(recordAudit, "recordAudit");
  }
});

// _lib/crm-core.js
function istParts(date = /* @__PURE__ */ new Date()) {
  const d = new Date(date.getTime() + 5.5 * 3600 * 1e3);
  const y = d.getUTCFullYear(), m = String(d.getUTCMonth() + 1).padStart(2, "0"), dd = String(d.getUTCDate()).padStart(2, "0");
  return { ymd: `${y}-${m}-${dd}`, ddmm: dd + m };
}
function isValidEmail(v) {
  const s = String(v || "").trim().toLowerCase();
  if (s.length > 254) return false;
  return /^(?!\.)(?!.*\.\.)[a-z0-9._%+-]{1,64}(?<!\.)@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(s);
}
function allocateMilestones(milestones, totalPaid) {
  let pool = Math.max(0, int(totalPaid));
  return milestones.map((m) => {
    const amount = Math.max(0, int(m.amount));
    const paid = Math.min(pool, amount);
    pool -= paid;
    return { ...m, amount, paid, due: amount - paid, state: paid >= amount && amount > 0 ? "paid" : paid > 0 ? "part" : "open" };
  });
}
function priceQuote(lines, discountType, discountValue) {
  const subtotal = lines.reduce((s, l) => s + Math.max(0, int(l.amount)), 0);
  let amount = 0;
  const v = Math.max(0, int(discountValue));
  if (discountType === "flat") amount = Math.min(v, subtotal);
  else if (discountType === "percent") amount = Math.min(subtotal, Math.round(subtotal * Math.min(v, 100) / 100));
  return { subtotal, discount_amount: amount, total: subtotal - amount, discount_type: amount ? discountType : "none", discount_value: amount ? v : 0 };
}
function bookingMoney(booking, payments, costs) {
  const total = int(booking.agreed_total);
  const paid = payments.reduce((s, p) => s + int(p.amount), 0);
  const cost = costs.reduce((s, c) => s + (c.actual_amount === null || c.actual_amount === void 0 ? int(c.planned_amount) : int(c.actual_amount)), 0);
  const profit = total - cost;
  const costOf = /* @__PURE__ */ __name((c) => c.actual_amount === null || c.actual_amount === void 0 ? int(c.planned_amount) : int(c.actual_amount), "costOf");
  const expensesPaid = costs.reduce((s, c) => s + int(c.paid_amount), 0);
  const expensesPending = costs.reduce((s, c) => s + Math.max(0, costOf(c) - int(c.paid_amount)), 0);
  return { total, paid, due: Math.max(0, total - paid), cost, profit, margin: total > 0 ? Math.round(profit / total * 100) : 0, expensesPaid, expensesPending, profitLeft: profit - (paid - expensesPaid) };
}
async function audit(env2, action, entity, entityId, detail = {}) {
  try {
    await env2.DB.prepare(`INSERT INTO audit_log (actor, action, entity, entity_id, detail_json) VALUES ('owner', ?, ?, ?, ?)`).bind(action, entity, String(entityId ?? ""), JSON.stringify(detail)).run();
  } catch (e) {
    console.error("audit failed", e);
  }
}
async function getSettings(env2) {
  const rows = await env2.DB.prepare(`SELECT key, value FROM crm_settings`).all().catch(() => ({ results: [] }));
  const s = {};
  for (const r of rows.results || []) s[r.key] = r.value;
  return { upi_id: s.upi_id || "", bank_details: s.bank_details || "", payment_note: s.payment_note || "" };
}
async function nextInvoiceNumber(env2, ymdDdmm) {
  const row = await env2.DB.prepare(
    `INSERT INTO invoice_counters (day, last_seq) VALUES (?, 1)
     ON CONFLICT(day) DO UPDATE SET last_seq = last_seq + 1 RETURNING last_seq`
  ).bind(ymdDdmm).first();
  return `KP${ymdDdmm}-${String(row.last_seq).padStart(2, "0")}`;
}
async function purgeClient(env2, clientId, { withLead = true } = {}) {
  const client = await env2.DB.prepare(`SELECT * FROM clients WHERE id=?`).bind(clientId).first();
  if (!client) return null;
  const bookings = (await env2.DB.prepare(`SELECT id FROM bookings WHERE client_id=?`).bind(clientId).all()).results || [];
  const counts = { bookings: bookings.length };
  const stmts = [];
  for (const b of bookings) {
    for (const t of ["booking_events", "booking_costs", "payment_milestones", "payments", "deliverables"])
      stmts.push(env2.DB.prepare(`DELETE FROM ${t} WHERE booking_id=?`).bind(b.id));
    stmts.push(env2.DB.prepare(`DELETE FROM invoices WHERE booking_id=?`).bind(b.id));
    stmts.push(env2.DB.prepare(`DELETE FROM crm_quotes WHERE booking_id=?`).bind(b.id));
    stmts.push(env2.DB.prepare(`DELETE FROM crm_notes WHERE entity_type='booking' AND entity_id=?`).bind(b.id));
    stmts.push(env2.DB.prepare(`DELETE FROM bookings WHERE id=?`).bind(b.id));
  }
  stmts.push(env2.DB.prepare(`DELETE FROM invoices WHERE client_id=?`).bind(clientId));
  stmts.push(env2.DB.prepare(`DELETE FROM crm_quotes WHERE client_id=?`).bind(clientId));
  stmts.push(env2.DB.prepare(`DELETE FROM crm_notes WHERE entity_type='client' AND entity_id=?`).bind(clientId));
  stmts.push(env2.DB.prepare(`DELETE FROM clients WHERE id=?`).bind(clientId));
  if (withLead && client.source_session_id) {
    const sid = client.source_session_id;
    stmts.push(env2.DB.prepare(`DELETE FROM quote_revisions WHERE quote_id IN (SELECT id FROM quotes WHERE session_id=?)`).bind(sid));
    stmts.push(env2.DB.prepare(`DELETE FROM quotes WHERE session_id=?`).bind(sid));
    stmts.push(env2.DB.prepare(`DELETE FROM quote_session_events WHERE session_id=?`).bind(sid));
    stmts.push(env2.DB.prepare(`DELETE FROM quote_sessions WHERE session_id=?`).bind(sid));
    stmts.push(env2.DB.prepare(`DELETE FROM lead_crm WHERE session_id=?`).bind(sid));
  }
  await env2.DB.batch(stmts);
  return { client, counts };
}
async function collect(env2, parts) {
  const data = {};
  let n = 0;
  for (const p of parts) {
    const rows = (await env2.DB.prepare(`SELECT * FROM ${p.t} WHERE ${p.w}`).bind(...p.b).all()).results || [];
    if (rows.length) {
      data[p.t] = [...data[p.t] || [], ...rows.filter((r) => !(data[p.t] || []).some((x) => JSON.stringify(x) === JSON.stringify(r)))];
      n += rows.length;
    }
  }
  return { data, n };
}
async function toBin(env2, kind, label, sub, parts) {
  const { data, n } = await collect(env2, parts);
  const id = uid();
  try {
    await env2.DB.prepare(`INSERT INTO recycle_bin (id, kind, label, sub, item_count, data, deleted_at) VALUES (?,?,?,?,?,?,?)`).bind(id, kind, label || "Untitled", sub || "", n, JSON.stringify(data), nowText2()).run();
  } catch (e) {
    throw Object.assign(new Error("Recycle bin is not set up yet. Run: npx wrangler d1 migrations apply kartheek-quotes --remote"), { code: "bin_not_ready", status: 500 });
  }
  return id;
}
async function binClient(env2, clientId, { withLead = true } = {}) {
  const c = await env2.DB.prepare(`SELECT * FROM clients WHERE id=?`).bind(clientId).first();
  if (!c) return null;
  const bk = (await env2.DB.prepare(`SELECT agreed_total FROM bookings WHERE client_id=?`).bind(clientId).all()).results || [];
  const parts = [...clientParts(clientId), ...withLead && c.source_session_id ? leadParts(c.source_session_id) : []];
  const id = await toBin(env2, "couple", c.name + (c.partner_name ? " & " + c.partner_name : ""), `${bk.length} booking${bk.length === 1 ? "" : "s"} \xB7 ${money(bk.reduce((s, b) => s + b.agreed_total, 0))}`, parts);
  const r = await purgeClient(env2, clientId, { withLead });
  return { binId: id, ...r };
}
async function binLead(env2, sid) {
  const s = await env2.DB.prepare(`SELECT customer_name, customer_phone FROM quote_sessions WHERE session_id=?`).bind(sid).first();
  const clients = (await env2.DB.prepare(`SELECT id FROM clients WHERE source_session_id=?`).bind(sid).all()).results || [];
  const parts = [...leadParts(sid), ...clients.flatMap((c) => clientParts(c.id))];
  const id = await toBin(env2, "lead", s?.customer_name || "Unnamed lead", `${s?.customer_phone || ""}${clients.length ? " \xB7 booked couple" : ""}`.trim(), parts);
  for (const c of clients) await purgeClient(env2, c.id, { withLead: false });
  const st = [`DELETE FROM quote_revisions WHERE quote_id IN (SELECT id FROM quotes WHERE session_id=?)`, `DELETE FROM quotes WHERE session_id=?`, `DELETE FROM quote_session_events WHERE session_id=?`, `DELETE FROM quote_sessions WHERE session_id=?`, `DELETE FROM lead_crm WHERE session_id=?`];
  await env2.DB.batch(st.map((q) => env2.DB.prepare(q).bind(sid)));
  return id;
}
async function binSimple(env2, kind, table3, rowId, label, sub) {
  const row = await env2.DB.prepare(`SELECT id FROM ${table3} WHERE id=?`).bind(rowId).first();
  if (!row) return null;
  const id = await toBin(env2, kind, label, sub, [{ t: table3, w: "id=?", b: [rowId] }]);
  await env2.DB.prepare(`DELETE FROM ${table3} WHERE id=?`).bind(rowId).run();
  return id;
}
async function restoreBin(env2, binId) {
  const item = await env2.DB.prepare(`SELECT * FROM recycle_bin WHERE id=?`).bind(binId).first();
  if (!item) return null;
  const data = JSON.parse(item.data), st = [];
  for (const t of RESTORE_ORDER) for (const row of data[t] || []) {
    const cols = Object.keys(row);
    st.push(env2.DB.prepare(`INSERT OR REPLACE INTO ${t} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).bind(...cols.map((c) => row[c])));
  }
  st.push(env2.DB.prepare(`DELETE FROM recycle_bin WHERE id=?`).bind(binId));
  for (let i = 0; i < st.length; i += 80) await env2.DB.batch(st.slice(i, i + 80));
  return item;
}
var nowText2, uid, int, text, isoDate, addDays, COST_COMPONENTS, RESTORE_ORDER, BK, clientParts, leadParts, money;
var init_crm_core = __esm({
  "_lib/crm-core.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    nowText2 = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, ""), "nowText");
    uid = /* @__PURE__ */ __name(() => crypto.randomUUID(), "uid");
    int = /* @__PURE__ */ __name((v, d = 0) => {
      const n = Math.round(Number(v));
      return Number.isFinite(n) ? n : d;
    }, "int");
    text = /* @__PURE__ */ __name((v, max = 2e3) => String(v ?? "").trim().slice(0, max), "text");
    isoDate = /* @__PURE__ */ __name((v) => {
      const s = String(v ?? "").trim().slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
    }, "isoDate");
    __name(istParts, "istParts");
    addDays = /* @__PURE__ */ __name((ymd, n) => {
      const d = /* @__PURE__ */ new Date(ymd + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().slice(0, 10);
    }, "addDays");
    COST_COMPONENTS = [
      ["albums", "Albums"],
      ["primary_team", "Primary Team"],
      ["secondary_team", "Secondary Team"],
      ["travelling", "Travelling"],
      ["live", "Live"],
      ["led_screens", "LED Screens"],
      ["editing", "Editing"]
    ];
    __name(isValidEmail, "isValidEmail");
    __name(allocateMilestones, "allocateMilestones");
    __name(priceQuote, "priceQuote");
    __name(bookingMoney, "bookingMoney");
    __name(audit, "audit");
    __name(getSettings, "getSettings");
    __name(nextInvoiceNumber, "nextInvoiceNumber");
    __name(purgeClient, "purgeClient");
    RESTORE_ORDER = ["quote_sessions", "quotes", "quote_revisions", "quote_session_events", "lead_crm", "clients", "bookings", "crm_quotes", "booking_events", "booking_costs", "payment_milestones", "payments", "invoices", "deliverables", "crm_notes"];
    BK = `SELECT id FROM bookings WHERE client_id=?`;
    clientParts = /* @__PURE__ */ __name((cid) => [
      { t: "clients", w: "id=?", b: [cid] },
      { t: "bookings", w: "client_id=?", b: [cid] },
      ...["booking_events", "booking_costs", "payment_milestones", "payments", "deliverables"].map((t) => ({ t, w: `booking_id IN (${BK})`, b: [cid] })),
      { t: "invoices", w: `client_id=? OR booking_id IN (${BK})`, b: [cid, cid] },
      { t: "crm_quotes", w: `client_id=? OR booking_id IN (${BK})`, b: [cid, cid] },
      { t: "crm_notes", w: `(entity_type='booking' AND entity_id IN (${BK})) OR (entity_type='client' AND entity_id=?)`, b: [cid, cid] }
    ], "clientParts");
    leadParts = /* @__PURE__ */ __name((sid) => [
      { t: "quote_sessions", w: "session_id=?", b: [sid] },
      { t: "quotes", w: "session_id=?", b: [sid] },
      { t: "quote_revisions", w: "quote_id IN (SELECT id FROM quotes WHERE session_id=?)", b: [sid] },
      { t: "quote_session_events", w: "session_id=?", b: [sid] },
      { t: "lead_crm", w: "session_id=?", b: [sid] }
    ], "leadParts");
    __name(collect, "collect");
    __name(toBin, "toBin");
    money = /* @__PURE__ */ __name((n) => "\u20B9" + Math.round(n || 0).toLocaleString("en-IN"), "money");
    __name(binClient, "binClient");
    __name(binLead, "binLead");
    __name(binSimple, "binSimple");
    __name(restoreBin, "restoreBin");
  }
});

// _lib/email.js
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
function inr(n) {
  const str = String(Math.abs(Math.round(Number(n) || 0)));
  const rest = str.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return (rest ? rest + "," : "") + str.slice(-3);
}
function wrapEmail({ preheader, header, intro, body, footer, darkHeader = true }) {
  const headerBg = darkHeader ? "#1F1B18" : "#F4EFE8";
  const headerColor = darkHeader ? "#C9A46A" : "#2B2622";
  const headerTitleColor = darkHeader ? "#FFFFFF" : "#2B2622";
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
</head>
<body style="margin:0;padding:0;background:#f4efe8;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe8;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0"
           style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Georgia,'Times New Roman',serif;">
        <!-- Header -->
        <tr>
          <td align="center" style="background:${headerBg};padding:36px 24px 30px;">
            <div style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${headerColor};">
              Kartheek Photography
            </div>
            <div style="width:40px;height:1px;background:${headerColor};margin:16px auto;"></div>
            <div style="font-size:26px;line-height:1.3;color:${headerTitleColor};">${escapeHtml(header)}</div>
          </td>
        </tr>
        <!-- Intro -->
        <tr>
          <td style="padding:32px 36px 8px;font-family:Arial,sans-serif;">
            <p style="margin:0;font-size:15px;line-height:1.6;color:#5A524A;">${intro}</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:8px 36px 24px;font-family:Arial,sans-serif;">${body}</td>
        </tr>
        <!-- Footer -->
        <tr>
          <td align="center" style="background:#FAF7F2;padding:20px 24px;font-family:Arial,sans-serif;font-size:12px;color:#9A8F80;">
            ${escapeHtml(SYSTEM_FOOTER)}<br>${escapeHtml(INSTAGRAM_HANDLE)}
          </td>
        </tr>
      </table>
    </td></tr></table>
</body></html>`;
}
function plainTextFallback({ header, intro, body }) {
  return `${header}

${intro}

${body}

${SYSTEM_FOOTER}
${INSTAGRAM_HANDLE}`;
}
function buildQuotationTable(lines) {
  return lines.slice(0, 40).map((line) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;color:#2B2622;">
        ${escapeHtml(line.name)}
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;text-align:right;font-size:15px;color:#2B2622;white-space:nowrap;">
        &#8377; ${inr(line.amount)}
      </td>
    </tr>`).join("");
}
function buildInvoiceTable(totalAmount, paidAmount, amountDue, discountAmount) {
  let rows = `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Total Amount</td>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">&#8377; ${inr(totalAmount)}</td>
    </tr>`;
  if (discountAmount > 0) {
    rows += `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Discount</td>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">&#8377; ${inr(discountAmount)}</td>
    </tr>`;
  }
  rows += `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Paid Amount</td>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">&#8377; ${inr(paidAmount)}</td>
    </tr>
    <tr>
      <td style="padding:12px 0;font-size:15px;font-weight:bold;color:#2B2622;">Amount Due</td>
      <td style="padding:12px 0;text-align:right;font-size:15px;font-weight:bold;color:#2B2622;">&#8377; ${inr(amountDue)}</td>
    </tr>`;
  return rows;
}
async function sendEmail(env2, { to, subject, html, text: text2, attachments = [], headers = {}, kind, relatedType, relatedId }) {
  const payload = {
    from: FROM_EMAIL,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
    text: text2,
    headers: { ...headers, "X-CRM-Kind": kind },
    attachments
  };
  if (REPLY_TO) payload.reply_to = REPLY_TO;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env2.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend rejected: ${JSON.stringify(result)}`);
  await env2.DB.prepare(
    `INSERT INTO email_log (to_email, kind, subject, related_type, related_id, resend_id, status, error)
     VALUES (?, ?, ?, ?, ?, ?, 'sent', NULL)`
  ).bind(to, kind, subject, relatedType, relatedId, result.id).run();
  return result.id;
}
async function logFailedEmail(env2, { to, kind, subject, relatedType, relatedId, error: error3 }) {
  await env2.DB.prepare(
    `INSERT INTO email_log (to_email, kind, subject, related_type, related_id, resend_id, status, error)
     VALUES (?, ?, ?, ?, ?, NULL, 'failed', ?)`
  ).bind(to, kind, subject, relatedType, relatedId, error3).run();
}
var SYSTEM_FOOTER, INSTAGRAM_HANDLE, FROM_EMAIL, REPLY_TO;
var init_email = __esm({
  "_lib/email.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    SYSTEM_FOOTER = `This is a system-generated email. If you need anything, please contact Kartheek Photography at +91 8309667795 or kartheekphotography.kp@gmail.com.`;
    INSTAGRAM_HANDLE = "@kartheek__photography";
    FROM_EMAIL = "Kartheek Photography <enquiries@kartheekphotography.com>";
    REPLY_TO = "kartheekphotography.kp@gmail.com";
    __name(escapeHtml, "escapeHtml");
    __name(inr, "inr");
    __name(wrapEmail, "wrapEmail");
    __name(plainTextFallback, "plainTextFallback");
    __name(buildQuotationTable, "buildQuotationTable");
    __name(buildInvoiceTable, "buildInvoiceTable");
    __name(sendEmail, "sendEmail");
    __name(logFailedEmail, "logFailedEmail");
  }
});

// _lib/emailTemplates.js
var emailTemplates_exports = {};
__export(emailTemplates_exports, {
  driveLinkEmail: () => driveLinkEmail,
  invoiceEmail: () => invoiceEmail,
  otpEmail: () => otpEmail,
  ownerNotificationEmail: () => ownerNotificationEmail,
  paymentReminderEmail: () => paymentReminderEmail,
  quotationEmail: () => quotationEmail,
  termSheetEmail: () => termSheetEmail
});
function paymentBlock(payment = {}) {
  const upi = String(payment.upi_id || "").trim(), bank = String(payment.bank_details || "").trim(), note = String(payment.payment_note || "").trim();
  const htmlParts = [], textParts = [];
  if (upi) {
    htmlParts.push(`UPI: <a href="upi://pay?pa=${encodeURIComponent(upi)}" style="color:#C9A46A;">${escapeHtml(upi)}</a>`);
    textParts.push(`UPI: ${upi}`);
  }
  if (bank) {
    htmlParts.push(`Bank transfer:<br>${escapeHtml(bank).replace(/\n/g, "<br>")}`);
    textParts.push(`Bank transfer:
${bank}`);
  }
  if (note) {
    htmlParts.push(escapeHtml(note));
    textParts.push(note);
  }
  if (!htmlParts.length) {
    htmlParts.push("To pay, please contact us at +91 8309667795.");
    textParts.push("To pay, please contact us at +91 8309667795.");
  }
  return {
    html: `<p style="margin-top:24px;font-size:14px;color:#5A524A;">Payment details:<br>${htmlParts.join("<br>")}</p>`,
    text: `Payment details:
${textParts.join("\n")}`
  };
}
function otpEmail(code) {
  const html = wrapEmail({
    preheader: "Your CRM login code",
    header: "CRM Login Code",
    intro: "Here is your 6-digit login code for the Kartheek Photography CRM. It expires in 10 minutes.",
    body: `
      <div style="text-align:center;margin:24px 0;">
        <span style="font-size:32px;letter-spacing:8px;font-family:Georgia,serif;color:#2B2622;font-weight:bold;">${escapeHtml(code)}</span>
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:#81766A;">If you did not request this code, please ignore this email.</p>
    `,
    footer: ""
  });
  const text2 = plainTextFallback({
    header: "CRM Login Code",
    intro: "Here is your 6-digit login code for the Kartheek Photography CRM. It expires in 10 minutes.",
    body: `Code: ${code}

If you did not request this code, please ignore this email.`
  });
  return { subject: "Your CRM login code", html, text: text2 };
}
function quotationEmail({ clientName, quote, discount, pdfFilename }) {
  const hasDiscount = discount && discount.amount > 0;
  const subtotal = quote.lines.reduce((s, l) => s + l.amount, 0);
  const total = quote.total;
  const html = wrapEmail({
    preheader: `Your quotation from Kartheek Photography \u2013 \u20B9${inr(total)}`,
    header: "Your Quotation",
    intro: `Dear ${escapeHtml(clientName)},<br><br>Thank you for your interest in Kartheek Photography. Please find your quotation attached as a PDF.`,
    body: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${buildQuotationTable(quote.lines)}
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background:#FAF7F2;border-radius:8px;">
        <tr>
          <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9A6B2F;font-weight:bold;">Subtotal</td>
          <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2B2622;">&#8377;${inr(subtotal)}</td>
        </tr>
        ${hasDiscount ? `
        <tr>
          <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9A6B2F;font-weight:bold;">Discount (${escapeHtml(discount.type === "percent" ? discount.value + "%" : "\u20B9" + inr(discount.value))})</td>
          <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2B2622;">-&#8377;${inr(discount.amount)}</td>
        </tr>` : ""}
        <tr>
          <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9A6B2F;font-weight:bold;">Total</td>
          <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2B2622;">&#8377;${inr(total)}</td>
        </tr>
      </table>
      ${quote.installments ? `<p style="margin:10px 0 0;font-size:13px;color:#9A8F80;">Payable in ${escapeHtml(quote.installments)} installments.</p>` : ""}
      <p style="margin-top:24px;font-size:14px;color:#5A524A;">To proceed, simply reply to this email or contact us on WhatsApp at <a href="https://wa.me/918309667795" style="color:#C9A46A;">+91 8309667795</a>.</p>
    `,
    footer: ""
  });
  const text2 = plainTextFallback({
    header: "Your Quotation",
    intro: `Dear ${clientName},

Thank you for your interest in Kartheek Photography. Please find your quotation attached as a PDF.`,
    body: quote.lines.map((l) => `${l.name}: \u20B9${inr(l.amount)}`).join("\n") + `

Subtotal: \u20B9${inr(subtotal)}` + (hasDiscount ? `
Discount: -\u20B9${inr(discount.amount)}` : "") + `
Total: \u20B9${inr(total)}` + (quote.installments ? `
Payable in ${quote.installments} installments.` : "") + `

To proceed, simply reply to this email or contact us on WhatsApp at +91 8309667795.`
  });
  return { subject: `Your quotation from Kartheek Photography \u2013 \u20B9${inr(total)}`, html, text: text2 };
}
function invoiceEmail({ clientName, invoice, pdfFilename, payment }) {
  const pay = paymentBlock(payment);
  const html = wrapEmail({
    preheader: `Invoice ${invoice.number} from Kartheek Photography \u2013 \u20B9${inr(invoice.invoice_amount)}`,
    header: `Invoice ${invoice.number}`,
    intro: `Dear ${escapeHtml(clientName)},<br><br>Please find your invoice attached as a PDF.`,
    body: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${buildInvoiceTable(invoice.total_amount, invoice.paid_amount, invoice.amount_due, invoice.discount_amount)}
      </table>
      <p style="margin-top:16px;font-size:13px;color:#81766A;">
        Event: ${escapeHtml(invoice.event_label)}<br>
        Invoice date: ${escapeHtml(invoice.issued_on)}<br>
        Due date: ${escapeHtml(invoice.due_date || "On receipt")}
      </p>
      ${pay.html}
      <p style="margin-top:16px;font-size:14px;color:#5A524A;">If you have any questions, please contact us at +91 8309667795 or kartheekphotography.kp@gmail.com.</p>
    `,
    footer: ""
  });
  const text2 = plainTextFallback({
    header: `Invoice ${invoice.number}`,
    intro: `Dear ${clientName},

Please find your invoice attached as a PDF.`,
    body: `Total Amount: \u20B9${inr(invoice.total_amount)}` + (invoice.discount_amount > 0 ? `
Discount: \u20B9${inr(invoice.discount_amount)}` : "") + `
Paid Amount: \u20B9${inr(invoice.paid_amount)}
Amount Due: \u20B9${inr(invoice.amount_due)}

Event: ${invoice.event_label}
Invoice date: ${invoice.issued_on}
Due date: ${invoice.due_date || "On receipt"}

${pay.text}

If you have any questions, please contact us at +91 8309667795 or kartheekphotography.kp@gmail.com.`
  });
  return { subject: `Invoice ${invoice.number} from Kartheek Photography \u2013 \u20B9${inr(invoice.invoice_amount)}`, html, text: text2 };
}
function termSheetEmail({ clientName, eventLabel, total, stages, pdfFilename }) {
  const rows = stages.map((st) => `<tr><td style="padding:8px 0;border-bottom:1px solid #E7E0D6;font-size:14px;color:#2B2622;">${escapeHtml(st.title)}</td><td style="padding:8px 0;border-bottom:1px solid #E7E0D6;font-size:14px;color:#2B2622;text-align:right;white-space:nowrap;">\u20B9${inr(st.amount)}</td></tr>`).join("");
  const html = wrapEmail({
    preheader: `Payment schedule and terms for your ${eventLabel} \u2013 Kartheek Photography`,
    header: "Payment Schedule & Terms",
    intro: `Dear ${escapeHtml(clientName)},<br><br>Please find the payment schedule and terms for your ${escapeHtml(eventLabel)} attached as a PDF. A summary is below.`,
    body: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}<tr><td style="padding:10px 0;font-size:14px;font-weight:bold;color:#2B2622;">Total</td><td style="padding:10px 0;font-size:14px;font-weight:bold;color:#2B2622;text-align:right;">\u20B9${inr(total)}</td></tr></table>
      <p style="margin-top:16px;font-size:14px;color:#5A524A;">If you have any questions, please contact us at +91 8309667795 or kartheekphotography.kp@gmail.com.</p>`,
    footer: ""
  });
  const text2 = plainTextFallback({
    header: "Payment Schedule & Terms",
    intro: `Dear ${clientName},

Please find the payment schedule and terms for your ${eventLabel} attached as a PDF.`,
    body: stages.map((st) => `${st.title}: \u20B9${inr(st.amount)}`).join("\n") + `
Total: \u20B9${inr(total)}

If you have any questions, please contact us at +91 8309667795 or kartheekphotography.kp@gmail.com.`
  });
  return { subject: `Payment schedule & terms \u2013 ${eventLabel} \u2013 Kartheek Photography`, html, text: text2 };
}
function paymentReminderEmail({ clientName, eventLabel, milestoneLabel, amountDue, dueDate, balance, invoiceNumber, payment }) {
  const pay = paymentBlock(payment);
  const html = wrapEmail({
    preheader: `Payment reminder: \u20B9${inr(amountDue)} due for ${eventLabel}`,
    header: "Payment Reminder",
    intro: `Dear ${escapeHtml(clientName)},<br><br>This is a friendly reminder about an upcoming payment for your ${escapeHtml(eventLabel)}.`,
    body: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Event</td>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">${escapeHtml(eventLabel)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Milestone</td>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">${escapeHtml(milestoneLabel)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Amount Due</td>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;font-weight:bold;color:#2B2622;">&#8377; ${inr(amountDue)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Due Date</td>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">${escapeHtml(dueDate)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0;font-size:15px;color:#2B2622;">Outstanding Balance</td>
          <td style="padding:12px 0;text-align:right;font-size:15px;font-weight:bold;color:#2B2622;">&#8377; ${inr(balance)}</td>
        </tr>
      </table>
      ${invoiceNumber ? `<p style="font-size:13px;color:#81766A;">Invoice reference: ${escapeHtml(invoiceNumber)}</p>` : ""}
      ${pay.html}
      <p style="margin-top:16px;font-size:14px;color:#5A524A;">If you've already made this payment, please ignore this reminder. For any questions, contact us at +91 8309667795.</p>
    `,
    footer: ""
  });
  const text2 = plainTextFallback({
    header: "Payment Reminder",
    intro: `Dear ${clientName},

This is a friendly reminder about an upcoming payment for your ${eventLabel}.`,
    body: `Event: ${eventLabel}
Milestone: ${milestoneLabel}
Amount Due: \u20B9${inr(amountDue)}
Due Date: ${dueDate}
Outstanding Balance: \u20B9${inr(balance)}` + (invoiceNumber ? `
Invoice reference: ${invoiceNumber}` : "") + `

${pay.text}

If you've already made this payment, please ignore this reminder. For any questions, contact us at +91 8309667795.`
  });
  return { subject: `Payment reminder: \u20B9${inr(amountDue)} due for ${eventLabel}`, html, text: text2 };
}
function driveLinkEmail({ clientName, eventLabel, links, note }) {
  const linksHtml = links.map((l) => `<li><a href="${escapeHtml(l)}" style="color:#C9A46A;">${escapeHtml(l)}</a></li>`).join("");
  const html = wrapEmail({
    preheader: `Your deliverables from Kartheek Photography \u2013 ${eventLabel}`,
    header: "Your Deliverables Are Ready",
    intro: `Dear ${escapeHtml(clientName)},<br><br>Your ${escapeHtml(eventLabel)} deliverables are ready. You can access them via the links below:`,
    body: `
      <ul style="margin:16px 0;padding-left:20px;font-size:15px;line-height:1.8;color:#2B2622;">${linksHtml}</ul>
      ${note ? `<p style="margin-top:16px;font-size:14px;color:#5A524A;"><strong>Note from Kartheek Photography:</strong><br>${escapeHtml(note)}</p>` : ""}
      <p style="margin-top:24px;font-size:14px;color:#5A524A;">If you have any issues accessing the files, please contact us at +91 8309667795.</p>
    `,
    footer: ""
  });
  const text2 = plainTextFallback({
    header: "Your Deliverables Are Ready",
    intro: `Dear ${clientName},

Your ${eventLabel} deliverables are ready. You can access them via the links below:`,
    body: links.map((l) => `- ${l}`).join("\n") + (note ? `

Note from Kartheek Photography:
${note}` : "") + `

If you have any issues accessing the files, please contact us at +91 8309667795.`
  });
  return { subject: `Your deliverables from Kartheek Photography \u2013 ${eventLabel}`, html, text: text2 };
}
function ownerNotificationEmail({ type, clientName, quote, sessionId, quoteId, revision, customerEmail }) {
  const isFinal = type === "final";
  const emailHeading = isFinal ? "Final Quotation" : "New Quotation";
  const emailIntro = isFinal ? `The customer has explicitly submitted their latest quotation. The final PDF is attached.` : `just built a quotation on your website. Their details and the quotation are below, and the PDF is attached.`;
  const rows = `
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Name</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;">${escapeHtml(clientName)}</td></tr>
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Phone</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;"><a href="tel:+91${escapeHtml(quote.client?.phone || "")}" style="color:#9A6B2F;text-decoration:none;">${escapeHtml(quote.client?.phone || "")}</a></td></tr>
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Email</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;"><a href="mailto:${escapeHtml(customerEmail || "")}" style="color:#9A6B2F;text-decoration:none;">${escapeHtml(customerEmail || "Not provided")}</a></td></tr>
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">City</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;">${escapeHtml(quote.client?.city || "")}</td></tr>
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Event Date</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;">${escapeHtml(quote.client?.eventDate || "")}</td></tr>
    ${quote.client?.comments ? `<tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Comments</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;">${escapeHtml(quote.client?.comments)}</td></tr>` : ""}
  `;
  const quoteRows = quote.lines.slice(0, 40).map((line) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;color:#2B2622;">${escapeHtml(line.name)}</td>
      <td style="padding:10px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;text-align:right;font-size:15px;color:#2B2622;white-space:nowrap;">&#8377; ${inr(line.amount)}</td>
    </tr>`).join("");
  const html = wrapEmail({
    preheader: `${clientName} ${emailHeading.toLowerCase()} \u2013 \u20B9${inr(quote.total)}`,
    header: emailHeading,
    intro: `<strong style="color:#2B2622;">${escapeHtml(clientName)}</strong> ${emailIntro}`,
    body: `
      <p style="margin:14px 0 0;padding:12px 14px;background:#FAF7F2;border-radius:8px;font-size:12px;line-height:1.8;color:#81766A;">
        <strong>Session reference:</strong> ${escapeHtml(sessionId || "Unavailable")}<br>
        <strong>Quote reference:</strong> ${escapeHtml(quoteId || "Unavailable")}<br>
        <strong>Revision:</strong> ${revision}
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
      <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;padding:16px 0 6px;border-bottom:1px solid #EEE6DA;">Quotation (PDF attached)</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${quoteRows}</table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background:#FAF7F2;border-radius:8px;">
        <tr>
          <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9A6B2F;font-weight:bold;">Total</td>
          <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2B2622;">&#8377;${inr(quote.total)}</td>
        </tr>
      </table>
      ${quote.installments ? `<p style="margin:10px 0 0;font-size:13px;color:#9A8F80;">Wedding payable in ${escapeHtml(quote.installments)} installments.</p>` : ""}
      ${customerEmail ? `
      <tr>
        <td align="center" style="padding:0 36px 36px;">
          <a href="mailto:${escapeHtml(customerEmail)}?subject=${encodeURIComponent("Re: Your wedding photography enquiry")}"
             style="display:inline-block;background:#C9A46A;color:#1F1B18;text-decoration:none;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;letter-spacing:.5px;padding:14px 32px;border-radius:999px;">
            Reply to ${escapeHtml(clientName)}
          </a>
        </td>
      </tr>` : ""}
    `,
    footer: ""
  });
  const text2 = plainTextFallback({
    header: emailHeading,
    intro: `${clientName} ${emailIntro}`,
    body: `Session: ${sessionId}
Quote: ${quoteId}
Revision: ${revision}
Name: ${clientName}
Phone: ${quote.client?.phone}
Email: ${customerEmail || "Not provided"}
City: ${quote.client?.city}
Event Date: ${quote.client?.eventDate}

Quotation:
${quote.lines.map((l) => `${l.name}: \u20B9${inr(l.amount)}`).join("\n")}

Total: \u20B9${inr(quote.total)}` + (quote.installments ? `
Installments: ${quote.installments}` : "")
  });
  return { subject: `${isFinal ? "Quotation Submitted" : "New Quotation"} - ${clientName.replace(/[\r\n]+/g, " ")} - \u20B9${inr(quote.total)}`, html, text: text2 };
}
var init_emailTemplates = __esm({
  "_lib/emailTemplates.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_email();
    __name(paymentBlock, "paymentBlock");
    __name(otpEmail, "otpEmail");
    __name(quotationEmail, "quotationEmail");
    __name(invoiceEmail, "invoiceEmail");
    __name(termSheetEmail, "termSheetEmail");
    __name(paymentReminderEmail, "paymentReminderEmail");
    __name(driveLinkEmail, "driveLinkEmail");
    __name(ownerNotificationEmail, "ownerNotificationEmail");
  }
});

// _lib/term-sheet.js
function detectCase(events) {
  const pre = has(events, /pre[\s-]*wedding|post[\s-]*wedding/i), eng = has(events, /engagement/i);
  const wed = has(events, /(?<!pre[\s-])(?<!post[\s-])wedding/i);
  return { wed, pre, eng, kind: pre && eng ? 1 : pre ? 2 : eng ? 3 : 4 };
}
function standardStages({ events, deliverables, bookedOn }) {
  const c = detectCase(events), albums = deliverables.some((d) => /album/i.test(`${d.kind || ""} ${d.title || ""}`));
  const fin = albums ? STAGES.finalAlbum : STAGES.finalNoAlbum;
  const dates = events.map((e) => e.event_date).filter(Boolean).sort(), lastEvent = dates.length ? dates[dates.length - 1] : null;
  const st = /* @__PURE__ */ __name((s, pct, due) => ({ label: s.label, terms: s.terms, pct, due_date: null }), "st");
  if (c.kind === 1) return [st(STAGES.advance, 10, bookedOn), st(STAGES.pre, 15), st(STAGES.eng, 10), st(STAGES.events, 50, lastEvent), st(STAGES.deliv, 10), st(fin, 5)];
  if (c.kind === 2 || c.kind === 3) return [st(STAGES.advance, 10, bookedOn), st(c.kind === 2 ? STAGES.pre : STAGES.engOnly, 15), st(STAGES.events, 55, lastEvent), st(STAGES.deliv, 15), st(fin, 5)];
  return [st(STAGES.advance, 10, bookedOn), st(STAGES.events, 65, lastEvent), st(STAGES.deliv, 15), st(fin, 10)];
}
function wordingFor(label, isFirst, isLast) {
  const l = String(label || "").toLowerCase();
  if (/advance|booking|token|confirm/.test(l)) return STAGES.advance.terms;
  if (/pre[\s-]*wedding|post[\s-]*wedding/.test(l)) return STAGES.pre.terms;
  if (/engagement/.test(l)) return STAGES.engOnly.terms;
  if (/all events|completion|event/.test(l)) return STAGES.events.terms;
  if (/except|deliverable/.test(l)) return STAGES.deliv.terms;
  if (/album/.test(l)) return STAGES.finalAlbum.terms;
  if (/pendrive|final/.test(l) || isLast) return isLast && !/final/.test(l) ? `The remaining balance of {amount} ({pct} ${OF}) is payable to settle the agreed amount in full.` : STAGES.finalNoAlbum.terms;
  if (isFirst) return STAGES.advance.terms;
  return `A further payment of {amount} ({pct} ${OF}) is payable as per the agreed payment schedule.`;
}
function termStages(milestones, total) {
  return milestones.map((m, i) => {
    const amount = m.amount, pct = pctText(amount, total);
    const sentence = String(m.terms || wordingFor(m.label, i === 0, i === milestones.length - 1)).replace(/\{amount\}/g, "\u20B9" + inr2(amount)).replace(/\{pct\}/g, pct);
    return { title: `${m.label} (${pct})`, amount, sentence, due_date: null };
  });
}
var OF, STAGES, has, splitByPct, inr2, pctText;
var init_term_sheet = __esm({
  "_lib/term-sheet.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    OF = "of the total";
    STAGES = {
      advance: { label: "Advance Payment", terms: `An advance of {amount} ({pct} ${OF}) secures your booking and reserves our team and your dates.` },
      pre: { label: "Payment After Pre-Wedding", terms: `Upon completion of the Pre-Wedding / Post-Wedding shoot, {amount} ({pct} ${OF}) is payable, allowing us to begin the editing.` },
      eng: { label: "Payment After Engagement", terms: `Upon completion of the Engagement shoot, {amount} ({pct} ${OF}) is payable on the day of the event, allowing us to begin the editing.` },
      engOnly: { label: "Payment After Engagement", terms: `Upon completion of the Engagement shoot, {amount} ({pct} ${OF}) is payable, allowing us to begin the editing.` },
      events: { label: "Payment After Completion of All Events", terms: `Once all events have been covered, {amount} ({pct} ${OF}) is payable towards our event coverage and services.` },
      deliv: { label: "Payment After All Deliverables, Except Albums and Final Wedding Video", terms: `On delivery of all deliverables except the albums and final wedding video, {amount} ({pct} ${OF}) is payable.` },
      finalAlbum: { label: "Final Payment Before Album & Final Wedding Video Delivery", terms: `The final {amount} ({pct} ${OF}) is payable before the albums and final wedding video are handed over.` },
      finalNoAlbum: { label: "Final Payment Before Final Wedding Video & Pendrive Delivery", terms: `The final {amount} ({pct} ${OF}) is payable before the final wedding video and pendrive are handed over.` }
    };
    has = /* @__PURE__ */ __name((events, re) => events.filter((e) => e.status !== "cancelled").some((e) => re.test(`${e.title || ""} ${e.event_key || ""}`)), "has");
    __name(detectCase, "detectCase");
    __name(standardStages, "standardStages");
    splitByPct = /* @__PURE__ */ __name((pcts, total) => {
      const a = pcts.map((p) => Math.round(total * p / 100));
      a[a.length - 1] += total - a.reduce((x, y) => x + y, 0);
      return a;
    }, "splitByPct");
    inr2 = /* @__PURE__ */ __name((n) => {
      const s = String(Math.abs(Math.round(n))), last3 = s.slice(-3), rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
      return (rest ? rest + "," : "") + last3;
    }, "inr");
    pctText = /* @__PURE__ */ __name((amount, total) => (total ? Math.round(amount / total * 1e4) / 100 : 0) + "%", "pctText");
    __name(wordingFor, "wordingFor");
    __name(termStages, "termStages");
  }
});

// ../js/quote-config.js
var require_quote_config = __commonJS({
  "../js/quote-config.js"(exports, module) {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    (function(root) {
      const HYBRID_NOTE = "Our hybrid style blends traditional and candid shooting, so 2 Persons Coverage still captures the unscripted, heartfelt moments. You are in safe hands.";
      const COVERAGE_MESSAGES = {
        2: "Includes Traditional and Candid Photography and Videography, shot in our signature hybrid style by a 2-person team. Expecting a larger guest list? 4 Persons Coverage will be the better fit.",
        4: "Includes Traditional and Candid Photography and Videography, with a dedicated team member for each style, plus complimentary Drone coverage."
      };
      const CFG = {
        /* ---------- PRICES (INR) ---------- */
        PRICES: {
          engagement: { 2: 2e4, 4: 35e3 },
          reception: { 2: 2e4, 4: 35e3 },
          pellikuthuru: { 2: 15e3 },
          pellikoduku: { 2: 15e3 },
          vratham: { 2: 15e3 },
          haldi_bride: { 2: 2e4 },
          haldi_groom: { 2: 2e4 },
          haldi_couple: { 4: 3e4 },
          sangeeth: { 4: 3e4 },
          mehandi: { 2: 15e3 },
          wedding: { 4: 7e4 },
          prewedding: { photos: 3e4, video: 3e4, both: 5e4 },
          albums: { 50: 2e4, 100: 35e3, 150: 5e4 }
        },
        /* ---------- EVENTS (form order = PDF order) ----------
           kind: choice  = pick one option (nothing preselected)
                 fixed   = one fixed option, preselected and locked
                 multi   = tick one or more options (pre-wedding)
                 haldi   = tick Bride / Groom / Couple with exclusion rules   */
        EVENTS: [
          {
            key: "engagement",
            label: "Engagement",
            kind: "choice",
            compare: true,
            options: [{ value: 2, label: "2 Persons Coverage" }, { value: 4, label: "4 Persons Coverage" }],
            messages: COVERAGE_MESSAGES
          },
          {
            key: "prewedding",
            label: "Pre-Wedding",
            kind: "multi",
            options: [{ id: "photos", label: "Photos" }, { id: "video", label: "Cinematic Video" }]
          },
          { key: "pellikuthuru", label: "Pellikuthuru", kind: "fixed", fixed: "2 Persons Coverage", note: HYBRID_NOTE },
          { key: "pellikoduku", label: "Pellikoduku", kind: "fixed", fixed: "2 Persons Coverage", note: HYBRID_NOTE },
          { key: "vratham", label: "Vratham", kind: "fixed", fixed: "2 Persons Coverage", note: HYBRID_NOTE },
          {
            key: "haldi",
            label: "Haldi",
            kind: "haldi",
            options: [
              { id: "bride", label: "Bride Haldi (2 Persons)", note: HYBRID_NOTE },
              { id: "groom", label: "Groom Haldi (2 Persons)", note: HYBRID_NOTE },
              { id: "couple", label: "Couple Haldi (4 Persons)", note: "Couple Haldi comes with 4 Persons Coverage as standard, so every moment of the ritual is beautifully covered." }
            ]
          },
          { key: "mehandi", label: "Mehandi", kind: "fixed", fixed: "2 Persons Coverage" },
          {
            key: "sangeeth",
            label: "Sangeeth",
            kind: "fixed",
            fixed: "4 Persons Coverage",
            note: "Sangeeth comes with 4 Persons Coverage as standard, to capture the music, dance and celebration from every angle."
          },
          {
            key: "wedding",
            label: "Wedding",
            kind: "fixed",
            fixed: "4 Persons Coverage",
            note: "The Wedding comes with 4 Persons Coverage as standard, along with Drone coverage and a Wedding Highlights Video."
          },
          {
            key: "reception",
            label: "Reception",
            kind: "choice",
            compare: true,
            options: [{ value: 2, label: "2 Persons Coverage" }, { value: 4, label: "4 Persons Coverage" }],
            messages: COVERAGE_MESSAGES
          },
          {
            key: "albums",
            label: "Albums",
            kind: "choice",
            options: [{ value: 50, label: "50 sheets" }, { value: 100, label: "100 sheets" }, { value: 150, label: "150 sheets" }]
          }
        ],
        /* ---------- COMPARE POPUP (Engagement and Reception) ---------- */
        COMPARE: {
          title: "Compare 2 vs 4 persons",
          link: "Compare 2 vs 4 persons",
          head: ["", "2 Persons", "4 Persons"],
          rows: [
            ["Traditional", "\u2713", "\u2713"],
            ["Candid", "\u2713 (limited)", "\u2713 (wide coverage, thanks to a dedicated person)"],
            ["Drone", "\u2717", "\u2713 (added by default, complimentary)"],
            ["Wide coverage", "\u2717", "\u2713"],
            ["Highlights Video", "\u2717", "\u2713"]
          ]
        },
        /* ---------- PDF ROW TEXT ---------- */
        PDF_NAMES: {
          engagement: { 2: "Engagement - 2 persons", 4: "Engagement - 4 persons" },
          reception: { 2: "Reception - 2 persons", 4: "Reception - 4 persons" },
          prewedding: "Pre-Wedding",
          pellikuthuru: "Pellikuthuru",
          pellikoduku: "Pellikoduku",
          vratham: "Vratham",
          haldi_bride: "Bride Haldi",
          haldi_groom: "Groom Haldi",
          haldi_couple: "Couple Haldi",
          sangeeth: "Sangeeth",
          mehandi: "Mehandi",
          wedding: "Wedding",
          albums: "Albums"
        },
        // Each value is an array: one entry per line inside the SERVICES cell
        SERVICES: {
          engagement: {
            2: ["Cinematic Video, Candid and Traditional Photography & Videography"],
            4: ["Cinematic, Candid and Traditional Photography & Videography (with Drone Coverage), Engagement Highlights Video"]
          },
          reception: {
            2: ["Cinematic Video, Candid and Traditional Photography & Videography"],
            4: ["Cinematic, Candid and Traditional Photography & Videography (with Drone Coverage), Reception Highlights Video"]
          },
          prewedding: {
            photos: ["Unlimited edited photographs", "Photo slideshow video", "Customized Pre-Wedding Magazine", "Customized Wedding invitation image"],
            video: ["Cinematic video song, including aerial drone shots", "Save-the-date video"]
          },
          pellikuthuru: ["Traditional Photography & Videography"],
          pellikoduku: ["Traditional Photography & Videography"],
          vratham: ["Traditional Photography & Videography"],
          haldi_bride: ["Cinematic Video, Candid & Traditional Photography & Videography"],
          haldi_groom: ["Cinematic Video, Candid & Traditional Photography & Videography"],
          haldi_couple: ["Cinematic Video, Candid & Traditional Photography & Videography"],
          sangeeth: ["Cinematic Video, Candid & Traditional Photography & Videography"],
          mehandi: ["Cinematic Video, Candid Photography & Videography"],
          wedding: ["Coverage of Wedding Rituals, Cinematic, Candid and Traditional Photography & Videography (with Drone Coverage), Wedding Highlights Video"],
          albums: {
            50: ["One Premium Album (50 Sheets)"],
            100: ["Two Premium Albums (50 Sheets each)"],
            150: ["Three Premium Albums (50 Sheets each)"]
          }
        },
        /* ---------- INSTALLMENTS (Wedding only) ----------
           base count when Wedding is selected, plus one for each extra listed */
        INSTALLMENTS: { base: 4, extras: ["engagement", "prewedding"] },
        /* ---------- TERMS & CONDITIONS ----------
           when: always | wedding | prewedding | prewedding_both   ({n} = installments) */
        TERMS: [
          { when: "always", text: "A minimum of 10% of the total amount is required upfront as an advance to confirm your booking." },
          { when: "wedding", text: "For your convenience, the total amount will be divided into {n} installments, based on this quotation." },
          { when: "always", text: "Travel charges are included for all events except the pre-wedding shoot." },
          { when: "prewedding", text: "For the pre-wedding shoot, the client will take care of travel and accommodation arrangements." },
          { when: "prewedding_both", text: "When both photography and videography are selected, a minimum of 2 days is required to cover the pre-wedding shoot." },
          { when: "always", text: "All photos will be professionally edited, and all videos will be delivered in 4K ultra-high quality." },
          { when: "always", text: "A pen drive containing all edited photos and videos will be provided at the time of album delivery." }
        ],
        /* ---------- PDF DESIGN ---------- */
        PDF: {
          title: "WEDDING QUOTATION",
          tagline: "Redefine Capturing!",
          studio: "Kartheek Photography",
          instagram: "kartheek__photography",
          thanks: "Thank you!",
          colors: {
            // hex; tweak to match the sample exactly
            accent: "#FBA677",
            peach: "#FEE9DD",
            ink: "#2B2622",
            grey: "#7A7570",
            line: "#E6E1DB",
            box: "#F8F7F6",
            white: "#FFFFFF"
          }
        },
        /* ---------- EMAIL ---------- */
        /* ---------- FORM COPY ---------- */
        COPY: {
          eventsNote: "Select every event you'd like us to cover. Options for each event will appear below.",
          preweddingNote: "Choose both Photos and Cinematic Video for the complete story. Covering both needs a minimum of 2 days.",
          albumsNote: "Each album has 50 sheets. Choose the size that suits your story.",
          building: "Building\u2026",
          sendFailed: "We couldn't send your quotation just now, so it hasn't been created. Please check your connection and try again, or message us on WhatsApp and we'll help right away.",
          buildFailed: "Something went wrong while building your quotation. Please try again, or message us on WhatsApp and we'll help right away.",
          sentOk: "Your quotation has been shared with Kartheek Photography. We will be in touch shortly."
        },
        FILE_NAME: "Quotation_{name}_{date}.pdf"
        // {date} = DD-MM-YYYY
      };
      if (typeof module !== "undefined" && module.exports) module.exports = CFG;
      root.QUOTE_CONFIG = CFG;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// ../js/quote-assets.js
var require_quote_assets = __commonJS({
  "../js/quote-assets.js"(exports, module) {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    (function(r) {
      var A = { "fonts": { "regular": { "b64": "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", "len1": 23892, "glyphs": { "32": [1, 248], "33": [2, 258], "34": [3, 320], "35": [4, 616], "36": [5, 562], "37": [6, 732], "38": [7, 622], "39": [8, 175], "40": [9, 342], "41": [10, 348], "42": [11, 431], "43": [12, 567], "44": [13, 197], "45": [14, 276], "46": [15, 264], "47": [16, 413], "48": [17, 562], "49": [18, 562], "50": [19, 562], "51": [20, 562], "52": [21, 562], "53": [22, 562], "54": [23, 562], "55": [24, 562], "56": [25, 562], "57": [26, 562], "58": [27, 242], "59": [28, 211], "60": [29, 508], "61": [30, 549], "62": [31, 523], "63": [32, 473], "64": [33, 898], "65": [34, 652], "66": [35, 623], "67": [36, 651], "68": [37, 656], "69": [38, 568], "70": [39, 553], "71": [40, 681], "72": [41, 713], "73": [42, 272], "74": [43, 552], "75": [44, 627], "76": [45, 539], "77": [46, 873], "78": [47, 713], "79": [48, 688], "80": [49, 631], "81": [50, 688], "82": [51, 616], "83": [52, 594], "84": [53, 597], "85": [54, 648], "86": [55, 637], "87": [56, 887], "88": [57, 627], "89": [58, 601], "90": [59, 599], "91": [60, 265], "92": [61, 411], "93": [62, 265], "94": [63, 418], "95": [64, 451], "96": [65, 309], "97": [66, 544], "98": [67, 562], "99": [68, 523], "100": [69, 564], "101": [70, 530], "102": [71, 348], "103": [72, 562], "104": [73, 551], "105": [74, 243], "106": [75, 239], "107": [76, 507], "108": [77, 243], "109": [78, 877], "110": [79, 552], "111": [80, 570], "112": [81, 562], "113": [82, 568], "114": [83, 339], "115": [84, 516], "116": [85, 327], "117": [86, 551], "118": [87, 484], "119": [88, 751], "120": [89, 496], "121": [90, 473], "122": [91, 496], "123": [92, 338], "124": [93, 244], "125": [94, 338], "126": [95, 680], "160": [174, 248], "161": [96, 244], "162": [97, 547], "163": [98, 582], "164": [99, 713], "165": [100, 525], "166": [101, 240], "167": [102, 613], "168": [103, 418], "169": [104, 786], "170": [105, 447], "171": [106, 469], "172": [107, 554], "173": [175, 276], "174": [108, 786], "175": [109, 458], "176": [110, 374], "177": [111, 535], "178": [112, 367], "179": [113, 367], "180": [114, 313], "181": [115, 567], "182": [116, 489], "183": [117, 261], "184": [118, 248], "185": [119, 367], "186": [120, 455], "187": [121, 469], "188": [122, 732], "189": [123, 776], "190": [124, 778], "191": [125, 474], "192": [181, 652], "193": [182, 652], "194": [183, 652], "195": [184, 652], "196": [185, 652], "197": [186, 652], "198": [126, 935], "199": [187, 651], "200": [188, 568], "201": [189, 568], "202": [190, 568], "203": [191, 568], "204": [192, 272], "205": [193, 272], "206": [194, 272], "207": [195, 272], "208": [177, 671], "209": [196, 713], "210": [197, 688], "211": [198, 688], "212": [199, 688], "213": [200, 688], "214": [201, 688], "215": [127, 534], "216": [128, 688], "217": [202, 648], "218": [203, 648], "219": [204, 648], "220": [205, 648], "221": [206, 601], "222": [129, 591], "223": [130, 595], "224": [207, 544], "225": [208, 544], "226": [209, 544], "227": [210, 544], "228": [211, 544], "229": [212, 544], "230": [131, 845], "231": [213, 523], "232": [214, 530], "233": [215, 530], "234": [216, 530], "235": [217, 530], "236": [218, 248], "237": [219, 248], "238": [220, 248], "239": [221, 248], "240": [132, 586], "241": [222, 552], "242": [223, 570], "243": [224, 570], "244": [225, 570], "245": [226, 570], "246": [227, 570], "247": [133, 571], "248": [134, 567], "249": [228, 551], "250": [229, 551], "251": [230, 551], "252": [231, 551], "253": [232, 473], "254": [135, 576], "255": [233, 473], "256": [234, 652], "257": [235, 544], "258": [236, 652], "259": [237, 544], "260": [238, 652], "261": [239, 544], "262": [240, 651], "263": [241, 523], "264": [242, 651], "265": [243, 523], "266": [244, 651], "267": [245, 523], "268": [246, 651], "269": [247, 523], "270": [248, 656], "271": [249, 637], "272": [176, 671], "273": [136, 598], "274": [250, 568], "275": [251, 530], "276": [252, 568], "277": [253, 530], "278": [254, 568], "279": [255, 530], "280": [256, 568], "281": [257, 530], "282": [258, 568], "283": [259, 530], "284": [260, 681], "285": [261, 562], "286": [262, 681], "287": [263, 562], "288": [264, 681], "289": [265, 562], "290": [266, 681], "291": [267, 562], "292": [268, 713], "293": [269, 551], "294": [137, 701], "295": [178, 565], "296": [270, 272], "297": [271, 248], "298": [272, 272], "299": [273, 248], "300": [274, 272], "301": [275, 248], "302": [276, 272], "303": [277, 243], "304": [278, 272], "305": [138, 248], "306": [279, 824], "307": [280, 482], "308": [281, 552], "309": [282, 252], "310": [283, 627], "311": [284, 507], "312": [139, 557], "313": [285, 539], "314": [286, 243], "315": [287, 539], "316": [288, 243], "317": [289, 539], "318": [290, 316], "319": [291, 539], "320": [292, 351], "321": [140, 539], "322": [141, 271], "323": [293, 713], "324": [294, 552], "325": [295, 713], "326": [296, 552], "327": [297, 713], "328": [298, 552], "329": [299, 552], "330": [142, 693], "331": [143, 567], "332": [300, 688], "333": [301, 570], "334": [302, 688], "335": [303, 570], "336": [304, 688], "337": [305, 570], "338": [144, 954], "339": [145, 908], "340": [306, 616], "341": [307, 339], "342": [308, 616], "343": [309, 339], "344": [310, 616], "345": [311, 339], "346": [312, 594], "347": [313, 516], "348": [314, 594], "349": [315, 516], "350": [316, 594], "351": [317, 516], "352": [318, 594], "353": [319, 516], "354": [320, 597], "355": [321, 327], "356": [322, 597], "357": [323, 347], "358": [179, 597], "359": [180, 327], "360": [324, 648], "361": [325, 551], "362": [326, 648], "363": [327, 551], "364": [328, 648], "365": [329, 551], "366": [330, 648], "367": [331, 551], "368": [332, 648], "369": [333, 551], "370": [334, 648], "371": [335, 551], "372": [336, 887], "373": [337, 751], "374": [338, 601], "375": [339, 473], "376": [340, 601], "377": [341, 599], "378": [342, 496], "379": [343, 599], "380": [344, 496], "381": [345, 599], "382": [346, 496], "383": [146, 248], "8211": [156, 656], "8212": [157, 781], "8216": [158, 200], "8217": [159, 200], "8220": [160, 354], "8221": [161, 357], "8226": [162, 337], "8230": [163, 669], "8377": [167, 517] }, "bbox": [-49, -256, 918, 949], "ascent": 928, "descent": -244, "cap": 711, "notdefGid": 0 }, "medium": { "b64": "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", "len1": 23900, "glyphs": { "32": [1, 249], "33": [2, 265], "34": [3, 319], "35": [4, 603], "36": [5, 568], "37": [6, 736], "38": [7, 641], "39": [8, 167], "40": [9, 346], "41": [10, 350], "42": [11, 443], "43": [12, 555], "44": [13, 224], "45": [14, 340], "46": [15, 278], "47": [16, 390], "48": [17, 568], "49": [18, 568], "50": [19, 568], "51": [20, 568], "52": [21, 568], "53": [22, 568], "54": [23, 568], "55": [24, 568], "56": [25, 568], "57": [26, 568], "58": [27, 264], "59": [28, 240], "60": [29, 509], "61": [30, 562], "62": [31, 520], "63": [32, 486], "64": [33, 897], "65": [34, 663], "66": [35, 631], "67": [36, 653], "68": [37, 653], "69": [38, 565], "70": [39, 551], "71": [40, 681], "72": [41, 709], "73": [42, 283], "74": [43, 556], "75": [44, 632], "76": [45, 540], "77": [46, 875], "78": [47, 709], "79": [48, 689], "80": [49, 638], "81": [50, 689], "82": [51, 629], "83": [52, 605], "84": [53, 609], "85": [54, 654], "86": [55, 646], "87": [56, 880], "88": [57, 631], "89": [58, 611], "90": [59, 603], "91": [60, 271], "92": [61, 417], "93": [62, 271], "94": [63, 429], "95": [64, 448], "96": [65, 320], "97": [66, 539], "98": [67, 562], "99": [68, 522], "100": [69, 563], "101": [70, 536], "102": [71, 353], "103": [72, 567], "104": [73, 556], "105": [74, 255], "106": [75, 251], "107": [76, 521], "108": [77, 255], "109": [78, 871], "110": [79, 557], "111": [80, 567], "112": [81, 562], "113": [82, 566], "114": [83, 354], "115": [84, 515], "116": [85, 333], "117": [86, 556], "118": [87, 496], "119": [88, 742], "120": [89, 503], "121": [90, 490], "122": [91, 503], "123": [92, 333], "124": [93, 249], "125": [94, 333], "126": [95, 663], "160": [174, 249], "161": [96, 265], "162": [97, 563], "163": [98, 588], "164": [99, 702], "165": [100, 531], "166": [101, 246], "167": [102, 622], "168": [103, 446], "169": [104, 786], "170": [105, 445], "171": [106, 486], "172": [107, 552], "173": [175, 340], "174": [108, 786], "175": [109, 481], "176": [110, 382], "177": [111, 536], "178": [112, 370], "179": [113, 370], "180": [114, 322], "181": [115, 594], "182": [116, 489], "183": [117, 283], "184": [118, 259], "185": [119, 370], "186": [120, 457], "187": [121, 486], "188": [122, 724], "189": [123, 767], "190": [124, 795], "191": [125, 487], "192": [181, 663], "193": [182, 663], "194": [183, 663], "195": [184, 663], "196": [185, 663], "197": [186, 663], "198": [126, 937], "199": [187, 653], "200": [188, 565], "201": [189, 565], "202": [190, 565], "203": [191, 565], "204": [192, 283], "205": [193, 283], "206": [194, 283], "207": [195, 283], "208": [177, 667], "209": [196, 709], "210": [197, 689], "211": [198, 689], "212": [199, 689], "213": [200, 689], "214": [201, 689], "215": [127, 532], "216": [128, 688], "217": [202, 654], "218": [203, 654], "219": [204, 654], "220": [205, 654], "221": [206, 611], "222": [129, 601], "223": [130, 615], "224": [207, 539], "225": [208, 539], "226": [209, 539], "227": [210, 539], "228": [211, 539], "229": [212, 539], "230": [131, 845], "231": [213, 522], "232": [214, 536], "233": [215, 536], "234": [216, 536], "235": [217, 536], "236": [218, 261], "237": [219, 261], "238": [220, 261], "239": [221, 261], "240": [132, 580], "241": [222, 557], "242": [223, 567], "243": [224, 567], "244": [225, 567], "245": [226, 567], "246": [227, 567], "247": [133, 571], "248": [134, 565], "249": [228, 556], "250": [229, 556], "251": [230, 556], "252": [231, 556], "253": [232, 490], "254": [135, 571], "255": [233, 490], "256": [234, 663], "257": [235, 539], "258": [236, 663], "259": [237, 539], "260": [238, 663], "261": [239, 539], "262": [240, 653], "263": [241, 522], "264": [242, 653], "265": [243, 522], "266": [244, 653], "267": [245, 522], "268": [246, 653], "269": [247, 522], "270": [248, 653], "271": [249, 637], "272": [176, 667], "273": [136, 615], "274": [250, 565], "275": [251, 536], "276": [252, 565], "277": [253, 536], "278": [254, 565], "279": [255, 536], "280": [256, 565], "281": [257, 536], "282": [258, 565], "283": [259, 536], "284": [260, 681], "285": [261, 567], "286": [262, 681], "287": [263, 567], "288": [264, 681], "289": [265, 567], "290": [266, 681], "291": [267, 567], "292": [268, 709], "293": [269, 556], "294": [137, 711], "295": [178, 570], "296": [270, 283], "297": [271, 261], "298": [272, 283], "299": [273, 261], "300": [274, 283], "301": [275, 261], "302": [276, 283], "303": [277, 255], "304": [278, 283], "305": [138, 261], "306": [279, 838], "307": [280, 505], "308": [281, 556], "309": [282, 268], "310": [283, 632], "311": [284, 521], "312": [139, 575], "313": [285, 540], "314": [286, 255], "315": [287, 540], "316": [288, 255], "317": [289, 540], "318": [290, 328], "319": [291, 540], "320": [292, 362], "321": [140, 549], "322": [141, 290], "323": [293, 709], "324": [294, 557], "325": [295, 709], "326": [296, 557], "327": [297, 709], "328": [298, 557], "329": [299, 557], "330": [142, 699], "331": [143, 565], "332": [300, 689], "333": [301, 567], "334": [302, 689], "335": [303, 567], "336": [304, 689], "337": [305, 567], "338": [144, 961], "339": [145, 905], "340": [306, 629], "341": [307, 354], "342": [308, 629], "343": [309, 354], "344": [310, 629], "345": [311, 354], "346": [312, 605], "347": [313, 515], "348": [314, 605], "349": [315, 515], "350": [316, 605], "351": [317, 515], "352": [318, 605], "353": [319, 515], "354": [320, 609], "355": [321, 333], "356": [322, 609], "357": [323, 353], "358": [179, 609], "359": [180, 333], "360": [324, 654], "361": [325, 556], "362": [326, 654], "363": [327, 556], "364": [328, 654], "365": [329, 556], "366": [330, 654], "367": [331, 556], "368": [332, 654], "369": [333, 556], "370": [334, 654], "371": [335, 556], "372": [336, 880], "373": [337, 742], "374": [338, 611], "375": [339, 490], "376": [340, 611], "377": [341, 603], "378": [342, 503], "379": [343, 603], "380": [344, 503], "381": [345, 603], "382": [346, 503], "383": [146, 253], "8211": [156, 642], "8212": [157, 771], "8216": [158, 218], "8217": [159, 216], "8220": [160, 380], "8221": [161, 384], "8226": [162, 350], "8230": [163, 708], "8377": [167, 522] }, "bbox": [-48, -255, 913, 946], "ascent": 928, "descent": -244, "cap": 711, "notdefGid": 0 }, "bold": { "b64": "eNrFvAd4E0cTMLx7RaIZY4zci2RZknuVLPdu3HvvNtjYGBuMbWzTezE9YDqEGkpI6IQ0Qk0hEAIJhOQlAdOSvEASUngTsHX6Zk8FB5z35fue539+zN6d5ubmdmdnZ2dnZg9hhJApmoFo1BgfGzdcMFmwAqGSSwAtiM9Iz45tTZmAUKkL/BbHZ+dGrxTNsoDfCfA7ID3b268lkypCCLfD74rsnKic8o1RW+H+DPhdNLKhsnGj2zoGIWEs4OyoqWxuRP2QNdA/C/cH1dRPHHUjNy8boYFbEMooqK2urBqqEingXg+hXwuAwfmDoT5YCb+daxta2k/WVV2F318jxNbXjxtZ6XYlAt7V70eEqLcbKtsb8Rh0Eu4XkPqOrWyoNp3inIlQ8V/w+/XGcc0t2gZUBe/fQe4j0naavjb7uNXCctPQx8i2HyL/zj4y8yLnH9yPbtQu1zwRFgiXwc/+iEK6f/CcsJ4bBMfj2uXascKCfujv/3AxwYHjaCRAuVDw327T8JthNlLvIxbasZ71B1xH3Zm+jEaR11BGZGiesDcgPj09HkUisfgdAeIQGiVcz99aSQ5MMHuAbxlNL0ZVWAOPuaFJ1GIUzhxHIcwaVMLeRxVsNIrHSSiCuoCmUp8jF3obsmVKUCD+C8lpBWqmstA06i/tb4BfDmU3lHgoEVCCoIyGUgUlFEoZlDwqCk2mbIH+MBQAvxcwEtRGdyNPoQdKYSuQkLVFs9hQlAftm8XMgFIFv1tQObsTzaLy0WqmHbmxFgDPQbOEGO69BmUO4Lvw5xxWDPd+QnHMY+TKDkcT2GAkBJZI2WFIxPyBKOY6SqTUaCJdrtXC2YSeiTzpZQhTO1Agk4Ci4Z2NjDucZ6IYJgvFU98hO2YF0JuMRlMOqIESaTcww1EjXE8X/IzGMVNQHTNH/9xsFEP9DGc7pKaOokHwTC1jgkzYLmTPDEUWjBB6cihKorYjH4pB++DsxHqjOioGzWA2oWrmFBrJLkSZTBIaRFFoBitEZfQZVClIRAX0ErQQBkcKU4umkd8MRntoB3guBRVQ3SgIii+0oZr5FS2m/41SqTq0hJKjSoB30HtQOzybx76HagVDUZ5gEiqne1C8cBYSMBEoip2FSpkuNJcdjDoEp6Hd61AusxxFQnuimfmokR2AYtjTSEx5o3nMu8DfVmRPtSAHdhuaCTj1wuOoUhiMsikz1EJFanfTvwN/T6Ec4Gsd8KmV2oXaqVrkRF9FLXQqCmYHojUCKzQa30C1+CsUSgejcXQU9EsXWsD+hOZT01E9NQZl0suRA6NCrvgLpNK3sYNvZzcKAHmdQ2SWyCCbiQaSwqzTPiD9Th3V3uVlqa8CssXLVa9C5WvfI7IF531Q9hpl6vlC5KlX4eWJyExfhcgQyE/vQnlrdxMewnkDlLVG2Xm+ELnpXYjcQCH1J7RfOJM2uf+Xsz/IkiX0K2kvqcv/OJPxRmT+H88wFvnxkK89BO3YAuercD4D50twPg68tIZ+ZwhPBZ/DmPVHDWTcgmx08mMXxg8Zv2QM6c8l/PmI/vdTNJ30AeHP82dminY56QvCpxfOMPbJ+NOfM/VnM14fwJj8xzMvMzBeyfk7NIjvW+D7y555/ULGOJEH0ld6PUPG+vNnvXamoQzjdTs5M3g5mcNAFzPIAk1DW9Ab6E10An2EPkffo18Qh02xGZZhBfbB2bga1+BpeLp4mNhabC92EsvF72i1vCbfgrbCc/tgVvsYXUI/oEdIi4fgoViOXbAvzsGjcC08Zy62EtsZntPeQoO1JxCl/QAh7R9QfoZyHwrMktrvodzQpmq/1Zp3dXTN65rTNaNr6s2f/zZDefA1hxkdyqRepa9/R9Fb6Bh6G72D3oVWHkRn0YfQxo/RJ+gcmg6T16foPLqAPkMX0Uw0C9p+CV1GX6Av0RU0G81BN9BN1IVuodvoDpqL5qG76B5w5wf0I5qPDqAFqAMdQguxJbbC1tgG22I7tAjbYwfsiMVYgp2wFDujxWgJ8FEOnHTBrtgNu6OlaBn2wJ7YC3sDd33RcvQK1NQP/jIR6FD0I87H7+Lz+E9KSg2niqnx1DSqk9pB/Uh10570DPpV+jvGlQljNjH/Zh6zmLVjfdhkdplAJkgQdAouCSmhszBSOEv4qvAN4efCx/369/Ppl9hvcb8j/VF/Zf+5/df1/6D/9QEmA7wHJA6oGTBxQMeADQOODjg14NJA2cCGgbsG/jLIc1DWoH2Drg96YuJqkmZSYrLH5Npg0eDSwa8NvmhqaxptOt50kekHpjeGmAxxH1I1pGnIG0NuDOkxizWbbvbN0IFDxUN3DP3U3M98svl88w3DbIYphmUPGzds07B7w/4QuYqiRPmidtFC0UnRBdF3op9FWotYi4kWr1jctBxgWWx5w8rPqtxql9Uv1uHWldbjrFda77f+0PoPmwCbBTacrb1tmG227Wjb2bbrbE/bfm9naie387eLtMuza7CbaDfXbpPdm3Yf23XZPbJ3s4+wr7efZv+R/W37J/ZPHLBDsEOzwy6H0w6PHHoc+zkOcxQ7ejgGOsY6ZjiWONY6tjjOcFzsuNZxh+MBx/cdP3G84tjl+NDxLzEjHgKS6yL2F0eIk8S54gpxvbhdPFu8TLxe/Jr4oPh98SfiK+Kb4gfiPyWUxERiJXGW+EhCJMMlWZJSyWhJi2SGZJHkM6dIpxSnAqcqp3FOk53mO610etXpdae3nE47feb0jdNdp0dOPdIw6VrpDul+6XvSj6RfSL+T/lv62Bk7mzhbO8ucfZ3DnBOdc50rnRuc251nOy9z3uC8y/mw8wnn887XnO84/+LcLRPKzGWOMneZWhYjS5cVy2pkzbJpsoWy1bKtsjdlb8vOyi7JvpX9KPtDjuSD5JZyqdxbHiIfLs+Sl8nr5BPkM+VL5Ovkr8kPyt+XfyL/Un5Tfl/+HwWlGKywUZQqXle8pTituKj4RnFP8atC49LfReQicfEA2xHsVdoF7Doa7MCBYKubI0uEokQSlb+Z1EwCxRyuMQwFM+yP6f6aVtsA6myApaaVWqjZH0xl8gf2QEDA0wz2AF/mBQSwJU8Xsy26AtprkvYR/oB/hynQpqU0rQzw97MQDRNIneT4qOSRU7/CxKSCgqTEQvZAjwn9+9Mrkbm5keF5eUT3hdO3qBQBBmt2IKkZLTVTSfgjFiq2UYMV2wR4IVeHO9aQ44qloBFDwFZd06tNqNncn/aHgiUqCQ3lGneUO609qsWd3b8wZindj5gh+spn0DV7NAt3E31bonVlAgVreCph8GbCCyhYKZcrvCiVMgDa4ECJJEovSuokEIiGWVhYwu9hAmgV3JcMc6D8/QICqOMbOzbiAa7FqbM+HNt6eVHdG1OiuVs2vrGuYWlSWUnGrLNj279eWvJWZwEWyyIzXCOz3QVruG+w4slm7ndsghOCMsLt/cbvmTXlrZERE/c1hpaEO/pkKv1TIiR+LbtnzTxa7jv22LzEyiArr0zgUYX2IfsK+yEyQ1KkQvEoGaFsXV0tLES6ysnlalJZUjmVClpDao9fAscclGBFwuKa2iXx8eSYcMI20N0twMZW7eamtsVPEpfU1C5OILeWJp4UB8l9AkR2andXtd1ZTdBi6mMmOTV7QVbWguzUTHJ6NVUaoVBESFNl5NRTlJZFoFlpWfPhtDnVOVIuj3ROdSY36fzupUlME8wi8doHrCu0Lhr6QwZVU8qNrAeNbegVCyJaAiE7mNK1IZxS+RMA/5+0jaDhXGwV7jY8whPYmeVH7efe0VyKrwsdcah9/M5iv4Ig7pRMPtivKDRr/aSEPzxGZApEwopLM1ZcbY6bRA886pri7Z3pGuvmWVoT2tNFLShYuTipaW956dri2OZK1ztO0SG2wSWqxPnvNjae2xvNmrOpyXXvthfMbiTruwi6Cw8VILI+I/JsrsJD7d/CAvQKNx7P2EIwpnKB1A5BFhmL0HtDhwaoLQdTFPTNUGipUC6nqKmFK/flqYPGFgYEFI4NUuftW1lIBVt8iQsw+4Z8rdvKq9ytYzbHuFvXOt075XsxiwsJXRegW66jGyUaRlECoSKcGgo9TIFQqy0shg6lykvWHC4MDGooUgUUN6gDCw+vKaEyLC5we7g/D8g73TqvYTEQxuJrK91WyQ9yf3F7gK4tFUWvhhE3GOprLlOztD8ts2TNhTQ97Tp3OhQHmp8WYb8Q7viVTW8fo45gs6IDU3Apt3Hy4SLu8VjszN0jIz0QrWAcmLf4EcfrIAwaiHHosaGmcL/Q7t3deFH3t4wzvE/OrcMz0e9oAELVwmF8K1QqPBOPy11t7SP+/dS42wmpXiVjh38OuM0UonZTt4kFRWhSuzXnqdu3b8OdadrH+CyWEL3S1ksjTStMSiokZVFkXl5kJNFCWPubdjZ1g9cpKAq0IXVDc/8ryoI98ORLgSepe7n2IRPIngXOevO8HQxKwYsGzoaDFnCgsZnSi5Y6gUSaDXOgiUgygcNnHxlbsHZivlc8uVgzKc+Lu2nm5Bep8E1W2ppJfaMUPskqG7qgZ8dPaxI8K1ZemNOz48HqeM+ylee5YpyY3pqttJJnd4zgjqW356qsFLkLoU1EdUnYw6DZQWNJzFiVjJZwt7idVDF7+GkqUzP2zjUyjkBDJsA4cgT+ET4D+/SDHPSZYQgNpoQ0k9Bjh6/FZ8k8csOjy325m1Nub1j3ZYNXbnui5tatk/hJ+sRKj+hyVVRTwqxvZo58Z0ZCx/yFSdxd4EgEcCQA3mFH9HEUr0n6eodUKlLxilTHMqI49XqHYONF65MqvN0LYlRFAdzNmf+a3XljSmTb63WffNJ2ZFJ42pL3x5UcXJaLJYEjw+JGqoLrk+hc/9LwwHw/95SA9kNV5W8viJtZExa9KqC6I3vU5rFB/jWb6gML/AAno9KL9FsQcKIC+lWom10kCgzTBC93Fd0/DKbK7/3FfUFVcV2U+PZ++gxXyZnSy8lMQUbTaGhhNFy6wpMKc4lIQuvnBH1TFBIyBRDe8lMEbv4+m/bTvOds35pYt6M5NHTS29PK9i/KprCDQFUQok7zsbQLLgzJyKfWqKnb/+aOmymip73VXLm/Iy1w7Kbq8EIft+TqkJCK4XI/8vYqeHsGe4LY0lH+Il62RMP+9kIyLui/8RZ0SYAznexm1nRocpRjSIafd6ra3j4wwy+2JpjKp0NGd5aO2lCrjJt5pLHl+ILEmtN4KHvi+9ipBxp+S2tLd3FNHBkSUpXoEjEiIDB14ZiwtAWHquveWpCSu/7KtMYDWHatFeoVChyNAq4QCRSBVpaomCjNZ9wlyl/jzh7Y8PQB8/ktQEFlUP8gkI8hsA7xAZ8Tihpm0M5kzFhYsAZx0QsEHvZMe/d1nwmacXPJkq5ZSXOP1C3tmsHd8C8JCyvxh74OL/bFdOvlefO/aG27PHf+5Tauyy01MCDV1TVNrU51xcs63isvf6+jZNWYoKq3amMqlcrKmOgKf/8K6uK4vRUVe8fNOVpWdvSVkHxf7/ywkEI/v0JoZx74sLyg/oEwhnimm/FcJ5OOvhcsDWzXKQHSP4NpqRT7mLe/2RjgGJTs6ZPkb2ujTFP5ZwY5loeOWZwx6tWGwLiZR8eNe2tWfNjEww9XWF4Padxei4elt6e7eGfUBAZWp3oqItNclMMXjItOnnuotu7dpZl5m/41t2rpHx8uToJ13WTQaqeYIkaOTDXEu2eq1dBBAA8BnXkI4AqA/EwHQf+YiMgICEDL6NVMGvRIf+gD1gyrZKwQTD7Quj1b6ArN7Dt0BTXne+5XPPbk7PsBJ/FY8tQCHMn0p6/00tVQmP490+mZUK7cvctl3CVaoA2o3zBSl5lhEStTizD1l2Y6XdOzjpp1Dw4l97AJt+LU7Pvqk9wKQt1T+wd9CLSpmKwWo6ThlPqZhhJKdOIh0k3puJfmpoq12DYm0Hu4izRO6Z7kjbkb9MQL0xd/Uhc7NjrIlbtNTExiauLjRbPrlG4pmX7BqS6ylPCOw/nF+6fmz28J92/kphmMTwqlcCGC62wHikK1UA/oPOhNNRiSAl0PqwN4pU4LBUSnwyRNBNQZpmd1wNCAAGfS50OxAddS/3g4A/UlkziRFcFVRjl6W3NUbYIT6/+Jn8BU4i7yyQh2ooSK0s4Lsyd/vn1CjEDoWb320yn5R8Plwy+Xbua6P5kbIRQWrL2KB2zaqD05I7inHzvISS0X+Sm9h+RaxuaPCklsSpEMGBicN25WfPOckFH2pZEhhVFulOWoj7ZUgO5OpiI1J5XRzqahdcuy594+PDUmZemHvy585eejk8IVDqs8PVLX3MBOB3dgp4d7S7LWfcM94p5EjxouFfkVxlYnj0+RR7S+NmrUvo5Kv2j3Dhtfv5Gv6OSALYZxT3rahMySElgxYAUUMut+wbVwpyj789iDaxZ/Rom5fT1a5lh3IrG5mWNPnmZQDg8eAMdngWo4DlSsQSegKIlCYpgJyGpE4qczsIW0RG28AZeWATpxoN7nFlI4OLtO5T8m5xJ3BfdMP7c4KfPNRVVc3AQ8PL3Kx70slbtJ4dq4uduTJz2gpl90zw6NzZF3h7AHfEasGlW0toLVKO/7FwRFlvlfzKQq1xcsPlGB+NH+kOmG0a4gtSLDGnqZV6e8KrKU6Ie+SG/10xexe/9l2sOLb2zKyt18o+Ot7kWDuauC0IlVyY0pMqf48Rllk6LwnZV3Z1S+hakt1Vsw/daIOT92FkyOCGx6s6Vm/N4JIaGten58C/ywQQ4IVeqbzet3WMfodAoFgwCYQ0VxZygc0rot27tkXj73Lh6+4vdDlZUHH3PfcFfuj7m4Ir7x9ZaQByPf1m6M26BFx0bqljzQX+Qd2b3XS8QmMAeS2DCus3uejOCu0PWaMlrQ8/T+/fvMR+RZzf67d6lM6DeapxFopMHbHoan8T54tFFTR32rcda9U7Pi/n1qLDyHid3EMsBXd/LM/+ar2kyiYhmnpV2bl/y4qyh/W1fHB3/MNOW+GxjeXJw8IcPNI39Gbnx5yBDuZ+qJ5oRreWzpEczuLt6NBUfKJn+zOGlseFjrvubSpv1toVbSIZj6Cunqzkp71V3fevLHpGr6FXJXmK3cVbocKp1pWOYSmVgNh1N6m5C09xR3VX8TIzftQ/opXJnr7hmmLoNxQ32O3Wd8t3DZt9Owp2dOSFCONz5B/9pjuuJyY8XH6zLKXAJqDTVz5t+gG1OkThjT5tgcqzHhK9OpOcEdDriFm2257BuUn56/vtx6bIeV+B6Mq63v9ryG9JLkpm+lsYcZN420EsTD0KO6dwqm8vP3QJibwbbAMI6l2B/QsT9p5kAOt+JWTvPbBc1ojRd3ldFw3BX2QPeXjCch0f0zN4JUA79KeGTgbX++9phvgBkr5a5ojsH49KCS+EX3pR4fWPl7Q3yKIiON9QLdL+Jlghfv56RiKKtS/k0uwinWq2jHnYUdd3YWF712p2PhndeKuctuWa0pKRMy3fhza4Yb9TRuJ/fXOyNGvIP77YzbhYXvjhjxLvfkYXzLgfawsPYDLfHNByeGh088qK83cx3qTVZKZKQZlA2vhfTa5h1uCW7Oq/fzq8/jHnNXKPXex7NmPaaE94NGRUY1xhKlMvnrRUsuNgJXc7ge1hNaRYNmgxVCNRaCXny5ttHr8MLj3BQquXDn7YUdd3cWF++4C03cWcRdds8kTct0dc1q45v6NffJDhxIffSyDdVJxa/QTitkD2s3Q9OEwr9rXgn4QEWzKMddv85KX1ZRzrlQuDy9VqWsy/gdxrYXdwSHYej6qrPLJuwaJ/G7H1gVPXxUQHcI1UFpZg8m/IwD/bkD2g/2dhQ0UAFrI72ZB6sBgx3nQFk60L0WAnpd2m4Z3lg48uD81IzlH7ZufTSX+0o1JjOtVilLqo9vgykrafHp9vov9o7Cnm6pYyLTqn3xVEWESmknzhiztKx41Zjglk9nRVYG+aT7ykKVXhbORY1Li8pX1wYEtRyZHFsWbOuZRsYHWPHMZ4bxwY80GCO0CXeVetBdohtXvMaaAC25DHgiIhnGgU3GuH7dQu/E7su6t2/XgJ84fEJGVnMYyHb47u9bWr7fTZ/uCR8xJTh4ygh4I5kxlfoZk58vpRibw9pyGXiQ0zj2W+4/OE95g+uHfZgZ/MiawV0imocB3w4S3IRLFlbApqQm1djfEktpcyEhAYRoDFdqfAs7bZNx5/dteDTsNHec2fkTduU+OH0dO/fbx51z+YE5d6HbDuiqf4BDKHOWf4nfbebeeWgnUGW08A6iETFUTv8fT4T4wFCczxXiQ9xO7nv424GPcPnsAY7BPRovjRMl0DylblBfAA1KL1399DSI+sBJ4Db3wfGchLvEiUFZ1VJre0ZofqaG0q8SnZcIz2x+pvOqdf5HFfaXkploc/df9JOexV/Sky/U9EiI3nJ8+ucbLANdA++byO2nFIKNOptUauYvgmlRsWQJlyXYeO3JqWvCn2Alr9XOpufrtHYcVIkq02zFLlTFVIHnky8JDRNuP35fRyNbBVIAnlATvJ/LXMZ+eO0v82uCCGKfUt/Qucaeo4l2pIml8+k7d7H7jtZ3/HZgN+YDzpa6pnHF937TuAJdrJVBTJaP5FQSyVrS03L9OsADmQtUgICHR0Hv4/EfPuR+huj7BchLoFA0SBsL9rMtCgZemD1bQesHD0idpUgil5tb6pYeOhnUGZv6pRT1tlN8oM9wOdcVOWnP6Glnx1uIuO9EIjm1NSgnwNop0j2qQoVThqhzWjNrdlVGTn1/yh/4tjLZTRLmGjelPCBn9zTOt3C8m5nHXHx7u413uEwWIlGmOE1yLUj1zV5Zljun2JvUvhFqGiYg0mlDNFy2xEwowcalsEq3EjVqN6FIp9wasdie09Cf+ddtqhv5yohQU9PQEctHjNk82p/rMvdKDw/JUtlStHdlWliGJ/jMnv71F+UimvjpysyMFWdbvFrOrsjIXHluqSh6QqHSJWFkyOz0iXE+BW2kH4Fz9GPgHFhs1YQlEuMaWMe6v9kWlLcqyxtD1Kz906nT3psSHj7l3alzzzVjWPW4Z4ZEZHiYDfHM+Mw12b/pYHXOqo+b7Js/XpUz6vjMgAKVqrg5wj6ipUgJPIgBHpg940E1P90Zln+WIt0KQGY0ZlQ6nxD1C3biujXqwPpXq8uXVYcPHhxevbyietOYQCwW+aYHJVX4M7S9OlMdmOFr+ZAd9hRRQ0RTzq/IyFj5cavX+NOvZGR1frJIFNNS6BvTmjo7ojrBxV/Hg3iojwPwAGbSuGdtJ1YjzGm6BdUz44r3MY6Y9smipOGz329tPjQxvGcHFeWeFxOU5W8tixsZkTbfd7HThB3DMpefqHeZfGF1ZsriM23tJy1CywP9iiYmuESNzfAIC1/rWxRE9KkdHG4IROCJFhHL1Uy3atctfECCLcm4vsndqDw4ySUJNJebnTJR/rWmmlk/eU/+wH7fsIw01rfiwgXgahyXxzhBK8xBR4f31rrEZcmrXLP/zWTaHrOz72+IXdPhNd1vTkZafbAmNmz8tlH1K8pUROheqara2hSGxTbq7KD0Kj+GcgjICwnKVtsxwd33Oz8f45wS/HpwVFBDKu3AXXoZ7lOQn4N4aaBBGvgZxVyq98fAtZ75uIPr+jMdB9evKcmYXa7kbrimBobnK61A1MEC64kZf2JJmufILU2aHGpfQrbUK7OeUG6Azj3I3tNHVIDa3yIqW7ibQw0rXaj9R0wwtonIyoqAAnHbDVwyfhOeNdPN+HpeGlnZm9IMLCnY2SqLl2MrT0vPUEdLQ5gGqM5t35nXr/93DOsQ4ceuMpAnegBaXQzxml42K4ZQjVpnsy7nuuhPObee0Z9ga2/u5Mf4QwF+ohVgLkjzo/YShxO7P8J/7NOUEemdDoctes1IqEC7dGwByDiYAafzfgVbiLzq5mtaahDvZ/xlhS/CoBI3sallunrMq7UJ7fk+XJdLon9gdoAtNbdGNXrjqLQZxeDpVCT6KdOUNnRRz04mmOtPOsK9+JVqjRd1KClDDB1hb1L31sJUz8qN4zWp1OHkdEfXhHLomzrS6/qa/XO9IGbVhQdbpYU3bqhImQbvu+GSGhicq7ajs3veJO9rP9WR6FHxapMmjTqckCEhHa+bDWKANm8bZ/f2K1G9hJ44w/VqNjp21geTJ5+cHRs7G84nZsdisZUqLzw0T2ltrcoLCwO/MTVU1HauMzu781ybqPXcqqysVecWiWJbiZerNRYUa7FSWTyB9CtXAVHrNINu061F/qd+Jx2OB1Kn1XWbRo1cMTJ0yJBQUPM1m8aouS4r3/TAkGxgMetVkRaU5mtB1z39D/svzS+i1k9XZWe8cnKsuvXDVzLSVny6XBQ3ocBXnlAVsShpQqx/USvRtVAfs971UfubvYyulWl6/NT1m2pGLofamIaNfKWqelO9GostfNOC0iu9GdpWlR1CNC3Q13z3VE4fgtH+SnrGio/IaF+RCYyC0T6hyD+unR/tCuATGZMg99RXfH0s9NyR0bq+Fip0Uw7PC1Ocz4pCrMIKQ+ypYDew36386LSeQ0ywkHtMs44h+eqhow/OSRCC/KthBrsMFFXEZiZRx3+ymfUOXrK+1Acd33GuLM5aUhMcMm5r9ZLzDVyXNDHYZ7hM5JMaNOHt+sj2XbVrLo/BZlRQoTIwSYHdHf3chw5Vp42Ji20vVRVtqnKLUYCvwVohth1olTq7LqG90Ld+V0FIgthRRdo6SPuQWsbGQS+I9Otlg/mr84FBTahZmoUbsdjaT27rboplecryJSlM8IULeGAP9vYzZ+krgwZHLG4i1GpBqocwwb1GjLnasAggdrW+TY+wmPvVNNevam1N+txyFRZbugVJC2vcMU2rQWvcourfmZ/sWbmunnpPE+MT7TY0YSqhDjqI1vDUwVar5o1jMJYw7nqEPbmVb23+lT3GrfyCriV6smfNZR4TNCN7Aq6M9nUUOP0gcG1ubrCv4Yqm8Wu3joXcWpe71fQI9zP98yZsyf18eEeX4/pbQdiKduI+1GCgeZP7AY4P6WH8G+5ytykOhxL9BnLCMPAWYmGbmxPzmqaJhV1w+G3sz13EkdyFM2fADozkLoJGOIYTNb9oruESbgflCplzFGK4ZLANg2FetCIrAAnmjT6Fyk9nA0IdYZF5ENJZVFzqYO/0tjxXpfNAq4FBCR4migeuZ7nJk+iT3VLXstyAAf2/xDYqN+aVnkfc5yImj2hYyDyiPwPqfdrh9Gc9n9JyTdopav/ZURr61q1b1OGe+r30slu3CM99uNXUTEEYzDEyaBuIhC6srPIjvquAAHMhb4uACKt0IWcLCyoxsDi68OSG8uyoTacCOzZFydIiNpwstI8RhG2U7Gq4UL2jcm1TxYXRxxY9sdukWHRs9AXw0K2r3FF9IXFKEfByH/cbLjL4YiBKX/QGxOaiBR+Q2jhBbZqhNuZIDlpTzStMEFYREVNSC5oPHxL7ROSkq6lT4MKNUc7pUIMi21g2MCzWtujkhrKcqI3s1o1y3cuVnWXb+Zc/GbjJomhK4oXqbeWrmspJDUnf1uHJzBnwsjuS9utGp0I/ZPXawFI34dK/XPEpnJiYOS3BLdnVJVjylU/BxMSMuTEeCa6KUCltjUvXNoRExrp5eGcpqbI1dYExUW7uPjmkXTO45fgs6AfeCsg29zc352dtFT+Ddzj94tTPYAVwy+nfe0xY14jc3IgI8GzTqFo7kLFi5fxq1/tZdoOat5QNOQzP1E1vU/nds2fPlgRkEnN5osFafm/qnHMtz4xlM49MVs59h6XdQg48yVv+h+EMtRgJY6GDPcPXx4nYiyoSOZLIzC100V3aEDI0aD6mo/s7xon7tkdLY+6ENQaijo79zMefn7/i/GjujleKl2ecy31cfOcHzfaRSzxz+wVlKKiGhWdqat+dEpMu9YLEcgHK1N5jYyAD1hxWCe7AB3+kJnGo3lE0UN+GaVavk3hjhhSF2pIvrpFNq/PyVo+PjBxPzk2RR0u3fz158tc7Skp2kPP2UubzTxee63n4acen9KZzCz/t/hquqIrSre2xse1bS0u3tMfEtG8pnXv39fLy1+/OnXuXBJ3uUgsuLr3Yfebiks+41+BAO11cchE0EmSGM+F6P8UgnXVtiL+QJbZu6U9W2vTXPTPoGT0zcAfkr6m5Ma+dwh6KnVwdtRd8Gnf37OFu7N6NaepBz0x6umbQIjjEa/pTf+ok6zc8y+gLIU4vYn/N4jhMcRz3G21D79AMoP4DmGVcILMR/DreqBJ0hIr3Gf1P9w4t6sPdI9Pr+V7PU68Nr/S3j2nKazw4JSqx40Tr1n9P5bqUNSmZ1T7W4eMLmg9PjkqY/e4XcQWu1hFNhc2HJkcmLfhgQvXpjSVY7JFU7JVcrbKLHp/beGhKVNz0wx2LPdL9nYN8vGwdEyoXVOQtrlKNOLEwqDjANc5NpvZwsXKIr5xblDM9z4O6u8wzxc8l2MvD1jG+oqOiaFG5r1v51nYcnOI6VBbl4aT0dLdySKiYW5Q1rYCPI1cy1+ly9grocpKz0cuGlvW6rkwPDk1LCw1Oxw/SQkLS00NC0th8ZWKiUpmQ4K9KSFAp4+OB5wXgAb0LPHUEeYwnHthhuilVH/gUSfVpL/rVvuwFeR1KYk+MxVDiYGRIRIqiP1x3ZP2Yjbm5G8esP7qupCgq39MzP6qoWDOweNu1SZO+2lpSvP0qnLcXt489i/HKlRifGTfuDKdduZLTnh1L5W7aNGJf84TmfSM2bqrMiWpKbk1ujsr5fs7dveXle+/OmXvn9bKy1+/M3YyHnB8//jz3aPNm7tFn45su4CHAm4XUYXoQnxvhSzSNTh5ADepHNHFhSHkHBh/L5WXAkteYfIOpeBuVS3TyntTFpfmzEgcNftPKDa8ISZaFhLnlBA01DR8R2z4zeU0zXYpz3IIdlL4msaNDwyeVcB/5Fngk4pZmsZ+Dm488wLpFHO05tSapJgBioSloOr2F3gQx0h1dWpDxHXgkQCk0DbfRJ2nnZ1FNFnQifbLnAzr6DO28e3cqtwVXgH1AeugOtMgB5D4G5ZMYpcL/mb9UavQRC50EUmiK2o+f5SxFUt2U81JdFnCNetsrzUeSFj1nJbYcuSLdrzKeFtJm/fs7iDY29+u/ZgAdrckp2fbVpMlXt5WUbIP+u7atpM3Yf2PHPuu/pXNslXK/QBuNL50V0pIXkBNqbjKgPzVmcV2gLMZyiE2FRUBCbPLLdCfMbXvYgXQ+u8+QUUPna7LYfdu3E71B76A2AF9MiSWX3SsZi88o4/tWl7M1I2lKUuKkhIRJSYlTkpanKJXDhyuVKcyh5KlJSVOTkycnJExOViUmBKiTiBmCChCmH7Js7wgNJrM8efvDnnoqRUO59Wymd//737i0J5E+1t0FwWeoaRC1gTrCvk98EVHGPBcifNLeiWJC6ohmDXaQeVn6+qjV55MWlI1YmOhTkTSODtkyD9NOYb5DFD4xXslTkkPGpgWXlQSVkhHvSy2njgJtaxilxvyW52nrslue8QAS0fRMgNwWs0KFn7VPqFvo+ZwF6WXLMpJnZE6aVDAvJX91WeIr5ReiA8MgScCFabR0tXXwc3JIrFIqqxPD8r08c+X5yYm1ap+GQolSJZO6mZO2VoMfcYRutZwNxmT1WRzE/cSAF5EjPpTFsJrJ5G1bPpJIdLpCrdYvGxS0v14gMVmu+mAJ9/sw5wmexQtLEibk29lssPGJcY0rU1tpwCPFdRGfwlMN1XRyaZrXyFTMpFWpRR4Z9dTsp3KoRypUoRrmDpinKmEoGBI2JHT1tdzN15uarm+GsE+/iVfmz7syidQbdp3gK3QW6dfeenNJYTLJwkoupN6LzM+PJFYLRpUcxLRABqDBbf5CfQKRQj/wFDO+GRhU5lkwJ08oVjo4RPgLQwak5KvyIiRbhsoc7MRDSPZ8B0jEEJBdgc7mEapk1JDz7+MWdl/PT5S7+4Z26Nl26hDtBlJMcihfKnuyPWdD3Zj1OTnr6sZszNkrTwsJTpUrUkLhyAxLq91cXLy5lj9tOZoWWq5Wl4emhZQFBpYh0Dl5oIkO8JroNZZka7yGwUcMcAj/sWPYvZCt8br2JrUW7JOd2BH86EL0BvU60j2JWIg+AsZO9BjuEMzPqE2AsYc24THKwcQxZd8nGPgMj/EGDaEOwNiLvKgN0NJ4bjp9kUlHEuSpm2cEwl5OZH2cmzAA8i9wL+MSb9TahAd5JbrLh3t7pYAlKKFInsW5+vjmKLl8MJYZHEXUvKKZNSr31PwgdZJUlhbWcSS/aN/0gkXtodKYDFxjsEcFpD+EcbxHvR9IzhDY42ClzyEw1xs3sEKiDSFl+o6mhdtPDz42VWPO3tc4x4RxN8NoD00H9QnEmEVPH0DEZfkvv3A77t5lLvAR0X137lBZfEZKFDpH/wd2KfE6vk2BLWnwS93fQw/cs7vnMZzObadtd/R8T9vs6LlHRlOpdhsbALuMaNBp/rrsP3N95I5P8OMDdw408XzQBiOZz/Bj2Z7E9+i3H5CwXcOJdWNDSNxu7AfrGkK4y3aq1JFhqRMyXW1VqVVhJHTH/vTkqCBZY6IL3UGm7425utAduTwfX7K6KdWFj92VrG5Oc+GjlBTsajDESqx5X57E3DDxSHsFLaVzYUDfHIlf3f/zlCk/7+f+xP0LG/z8Ggpv8dkX21s+nT3rfHNXZHVQcE0UGSOwHv9UYMnH6ojHypBvw6c20aLnna9KnbFmTCXezd2KmrJ/bMuJJrGrOLSwKLT2k2X+DcV2AeLmBFWSIqywKEziLnaJ9/JLcmWSu48y6eNfbw7O2jYpuTA6KcQ1Ja2kJbltZ76pjdl3Q52lke5+qYnZ49Ki8+PSwYWh8KzV+dkFS0Fuh4Hvr6x3XERmjIvQls9yw/jsG8oYEMGGtY3lf3WFX3OOVwZmuHFd0ZP3jZlzpv4n6mJcmY8sKditIMkTz7Mef3jSrMOlkVPfmUy9PvXknJjI6W+3jdk9IbznDCVxTg4Jzva3coysSaidE5zi1LbpGDVIleIqDZGZJ00q9is8MIezxvuPuQ9XyIPFDr6B1mt9R0Zng2djcq6HZmTKouONsW0fLk/HsdOPjn/1uF1YidI7tzk6Nrwu3cPP4W2bIDn0fi70U7bAAylJDlq22oKYD6K/5ZxBlEPxfFYasTnIzqCHxW9gh8vj0xYfbxz/ztyEsJZdY8a/1SiscQgrjQjMC7S3D8pUqnMD7St2XKJmaC6kUEo2+xvnrY+48+8kz/nX5tzkeQdHjT82Z/jIvWMomyA/B5ek0TGq8kQ3ZcnUxNrNj94YF8Gta8Q10FuRaA4Tx1zl16m2+pm4l6Y363XNxEGWbwWo/YICnfrnz7T4FkQyI7OzIyOzsjQi/iI7G+hFa5uYaOakIapOxiZ+Ca8o3aUZvZlao8E67+isWP7cp3eUOfn0EJumyXp5H2k4PwdbG3yk/9VFyusJvALS1C4GjNlYA75ICICFjVg+subVMQFclyUEf3QBMOKTDEr3sRCgvyqEW3pc/5uHVF0+XEFcpKBLSTzqDWM8yv+lI1J8ytb/TVSKTtTEvnRkijY5dIjUSQwz2Bu9844M61hD9g37xtMWJtSYgcOcfv11btPzWTjz4LCL91Pp+L2Lu6kLeuizklY+82HpfNYS2l8Xi9gGpgzizLhvnQ5gKxPuq268RfekphgPwBvAp3hukeYN0pvgD2RSemcIscZ6Qj75BMZbI62ADKF3t7y3RfPAmEtDEUuLyublQah/ijyRrTkPtbxBv7f1va20LqABGDO5ZNZJ/w6DNgc/g9kLEZqZkEN3pfBL2uEq9ijdN1ExXDHY0svBRW3H8ySo7enHbXDlM/tImXDAPQErT1VDTerBV2jJe6fdDFGJZ5GR515gSGTFi8FfbeLiElTXWZI2vcSvZG+bPBZe5mvnora3cA9VRFVEivXxCiHVDOagb+2eNk3sjEMlwgE3BQJ4M/V+aI6vhVdmA9ntUKl9KCwAu0pq9LagKPCDifS6V+/oVYv03icy8eDnMtGo4ymdMVGdaYkTst09slsTUzsjY1akzL+5NT9/yw3WqecpJDPRDZCmxvZ0s2cH9ftx4BCv0oUl3MWSRaXepoN+FJrkbb4+B/vMub45r1veRx5bNswsP8PM4gZaK69X1PS/TBX87pn/qXPY4NYP5sXHTHtr/Lg3JoT1fEQ5yFIjVCk+Fo6RFVFj5oanhnz5dHHM7PcnT/lgVkzMTNBHH8yOAX2kzA0Py1VaWhJ9lKO0Gpax/NR4l7Zzq7Nx3IwjY7ectAktUSqL2qJdwsfm+nhLjninUfKXUVYwclpAOrfzEdo+4rO4k+sqPzzVNc3VysJD4h0t5QOzg/p/xbLOcb6QzbAb4ojHYGyZ9RVFXIPFJXtbFbEKU0sfO0WgA4yrzbxYfCsQuKSp+VwN5gbdBqLP54aIpAoh+JapROx1b9OGW9gVEiDuD1qxwhTza5scwK3V41qq/UWg51U4qbPzP9wXx7jLsHPmlQHcj9i6P+95ZS7SYvYPsheFt2iJ0apbdVE5F3I21m1970JUelok+0fe3OQds5QQtMSolfkXfhVios+tQVozY2IySWHLg1NSgoOTk8nqgKmj/KEuJvwo1btkdO/pvcJtD6qKLJ8eDIdpTcG+viEhvr7BrH9gaeDEnMDigAk57pERHp5RUaTGTlwR3gO7JMCT12bJ29/PAinE+Nas9ouTOjjbyQY7WqeHlc1xqQgJsQ8IkwFAuM7UfnS1fyW/u6eFuUVXsRpSL/A560bRM08LL63UBzuDR0X7xAWHKaS+u4JHRbnGRkTLpP6sZmBiW7yN1MbPu39Ce6Ktk40/sS+DmS/oaaxWr79gVSkhu+g23saIe6z5+LjmB+YLCKJ8SQq8fw1VxLxGhxn8Asxr3b/RYXfukJ0SVBF76dkd9tLTdfo7tYwd3i5wIjt5+JWWmg8W1Ppl+c5zVjJ2q6IWTnZPC11YuorsLKD/xERiBvB5gWR7A1mD4TbfLN/5MqUAreWRQxaVrCOrn3GMHcUJnGBl9aqQrHlehS9mEHgi/Sf1nQABfLMJgW/Go/ivbiyAHbsj6VtknsjWrXJEOilYMKO+cfq0cQ0zqa/lVdOnV8lHTpsGdOZrH7MTsITk2YPcQVY9vsWvrUzpg/ye7Xo0gwqDlCZ9jpBCBXmbILZU2O83sFXw7+9wP9Kvcg2ww28u18rV43km8Ewmmk5J6U26Z9rMLUUY5iqRMPP3m9yP776LrW5Ox52QKj8JchAmm5CPgMAMM5ZuZN10+5IUGPJsgxbBXrsu3Y45ms9qM+FnFTsy30YJJWqSlP0sedroBcEic7jJDPTvyVTi85wDfpBVp/SpK+B6Qs4dedSesW8pPrRJ2fO7kok5fbr7OBWyN7IhZnh92IP688unfTDZWvN4MHvg1Cmok0o7GmfhwXy7RcMM3ZSVFbbUyRUPTig9HZ4W0JZD1vMkUeQILSH+mer/B//Mln9yz8AaBigPoc1fWOfT5s/W+b7ax9RRePv/1x4cfPVlPDhkJwaiTtGiv+1FEhI/F3VKM3MQHrVl/yrceB7Hbp+Nf+X++BBf7nkA2Bis6wy8E76P8bcxJJzjHOm6ytodMxkLhk8ZYZfiPTN9KpF//X44gYBoSJALeBfzVJ9h7vQ/csz5Kbj8v+SZUy6amH/ONdfMB8Pv/4c3aiE5kPHWZ+I4/HMuDhHBXX3n42A3Tcw/5+RQfxw+jPSj7bO/Z8FLDC4LfSYpvUETY8gm1Tzma3cXoulb9NF063+Kp/OM6COmjv/SxPYRV8fbgbRWq9uVIQwQyAmn4VcUWLYBfcCbYCdkX/BOdLwX3NcIX48+wkojfIARXoO+6IW/zAhfi8vxMuK14nzJPgqAO/PwVnxWqwE4vwdBGAxwua6e6AoO7gPehJf2Ce9E83rBBxvhNWgDgWvfI7n6PL6bjr52No8POfzU5l7wJhTG4+8D+Bu94J1aFQ/fC/A9PH0dvEabZHgvK+X5463nz32eP3w2u1ANcB89/62xug94E/6yT3gnOt8L7meEr0dXscoIH2iE16AuHp/PUub7MUDPz7/4fnke3oQP9QnvRK/3gg8wwmvQCR7OZ/by+MHGfiFwPl8V3HlyskcbRkvUNPQClGAHItQHdqevEcp2G6Hrgzkj9IoRWjP8GYUCI+W18PWPAgLnfEn2J8Bj9XIWw8sZnxEpwAAfrqtfO34BSurnh3Af2J3uRih71QitiSBZxbvJOpT9FaAL9RLWqP0VsGF9Si02wgWoyQ2g2g0AXdcLu1PrRLC1awG+mh8fC/Xypeap8FllPE/SdTzJMfAkhudfhr6X1xr52hvehLP6gEN7koxQnrYOuj7bSJvntw5aU877pUmuDk8hT//GVagveBNO7wMOb0wwQnnaOmhNKYHy+Sw8bpGehh0ywnnsIh22q1GzCe4YNUwDOsKPCJ2cvGmUkwYXrVEfuRmxV6Ofn8kr+4cRe3Ul8UwIuaJee9mkz+9mw31Z6X1ucaNrwXZ3dnC2l5mA7R5aDrb7C7veOPs+rHnwbXFFxszvjP/X3O++a/p/nRCO+5EliL2MX4JkhMISpPz/Okdcs/uFZur0F9MtjDLOB034NI7S9Qv9mJeFWD3cTRf1eA6/E73XBz7ImdMzbJURew3eiTMM2OxjI/U12AQN6YP6KpjN+qK+KohQn0H25vFzhEyP7cHPBeB1Y6cJMKwM4nj4bsaD+d0wNwm+N85NDRBvDjTqkzeN+qTBSWucybyM2KvRMZ66DvuxEXt1Me4Dew0ejxNfwCZwEURXWDQLpKv3nj/Zi7v++pSd57YC4q96r015+X5hd+DTRX3IN4k9TdLnpke9bHa6ok9pfomUdQEvvs9GoWv5SySxjwuxV4c+L6/P2x2r0KZnvdJrplgVTXqF393Iy5OLXlrP8vLEZ7Tz8pSgk1YVMmKrjNir0eNn2LyO0mGvHtUX9hq8n5dtHfZjRodN4GJetss1T8hOSyP+bvyIW26sy2Ej/puw72SD0aIhLXXV1/07vqV8VrtwIsAT9XBLPBEEFly61Da+PjrLaL02nEi3Fj5oQi1nHxpntPVaD+0vAIcvbVKz+dGgw2/QevD4ZwA+nn3ViN+gtdE+Ajh8NZSax0u4Dn+1dhRvkR0HeDN7z4i/WpvNz5jWXCnZnanHF6B1f9L8XFJEMucBmqSD3kY6KxCsw2e01yAxP3pWgzcQvm7EGODu8IU6gt/AJdPn2XuMjooQJcMX6Qgcdn0y13mryF3HG1xFZhltJ5dMreDfulI/29tq7xEec2FkfyfQ8dD3yXbuCsAbOReSQw/4KXp4KndCL31uPI899daqDz/nTSe8FHYAPFUPl+AOnr6A7PlkDPi78XhuE8BLOAHJrGcM+LuRgofr9ogeNNLfTQUy23X06UG8RtPj43eNGs2N57GnXtaua/6lx3ftRX8NXqTZZZSpAKOV3IR/5GfhOt1OCb11Q+DZPD9nabRk9yhjwN+Nf+JWE3xoF+R+Mwb83TjPUP+/0V+lt3r/Th9G5wigrl3OQ7Hxrbu1xXyreJuatyx89Hr6jNGyiOH1tM4iaojSGi1wdyP2atTDW+A67D+M2KsnIyN2gBF7A84zYmezWqPFtgFd1XHAaGf76zlTy7cIss1pnV2Vre/xfTp84MyvPMf89ZyZynMmkxOQ7HTGgL8b2Rl7vDf9VaiNpw9eXVpmpA8cO06o87s4+dWJUl+bjXzt+Ux1HjtHDxejvvA7YUS8iA/6z4rH5pRkj6gRuxVv46moOTeSB2+k3oqdtf/pg/oqtLdP6qu8CRVXLoSszQGq0lNZjIQAH8Qpqb1sHMBzdXD4wiCPT9byPGdUeuqrec5A7judLpjJGPB3Yw3bbFwp+RpXSuvRYX4FqLN1u4227vpMzoDNy1iAXsa28jKmw37TiN0QoTXSdjNir0bX+brosP8wYq9uR0bsZUbstTiFX3vrbPECo42+Ft3n10o6fJURfwM41w3UM3iZzNPL5Be8Z3MCt0G/A9b9H/fA9jVTv7gxNvYF67ivrbLcMt1MLDcVkJl4lN+IQrBbasGCMewa8P0v+wbM+zQa/mkzQbLR0HWAGhFD979sL+B2vWjZAN/43bm85ATqZ4EVPD/5XQW8XBboR8NfvKQ9v5YmvoyAF9ZDMEqGPcMeYMQmHg6Cze+b5amE6MfgAh7O5/HzVIr1cHudH5zHdzfir8Fj8HADPm8xFuvhiLcfnqe/Cu68SB9GG5nK4H4R+Vop0x/8k4N0X6VmyDeuB8Mv/hrLwF9po79WANRZf+0C1z76a2+I+ITqr/0AHouyYOfXCCgtULJQNbR+AnjaK0H/5YNlUgXwWpQG95pgRFXCnXzAGQ1YtXAnGuD1gJMI1+TeaJJ1zn9ZFf5p68i3EPv4R3Yx90P9oKWm/HdMB+nhsAsG1pIhAItC5IvcNfCH4a0NcGxC5Gt10+APwyphBhxnwx+JVc8jkQa0Ao4HsAXC4A0iuxcI3QHgBXdAOHZ4Sg68j+HrpH32TXC47wd6juHv24yc2FSPnGuaqscg5/rKlrHAvb8/YXgOAy3Dt2PJt1eptqqWWuA9aqupbQFe49EtlfXAWwp6bih5P2kZ9EeV/mmEveFL4oRL4DbGLsbaoP8DNGVMGw==", "len1": 24028, "glyphs": { "32": [1, 249], "33": [2, 271], "34": [3, 318], "35": [4, 592], "36": [5, 574], "37": [6, 739], "38": [7, 657], "39": [8, 161], "40": [9, 350], "41": [10, 351], "42": [11, 454], "43": [12, 545], "44": [13, 246], "45": [14, 394], "46": [15, 290], "47": [16, 371], "48": [17, 574], "49": [18, 574], "50": [19, 574], "51": [20, 574], "52": [21, 574], "53": [22, 574], "54": [23, 574], "55": [24, 574], "56": [25, 574], "57": [26, 574], "58": [27, 282], "59": [28, 263], "60": [29, 510], "61": [30, 574], "62": [31, 516], "63": [32, 498], "64": [33, 896], "65": [34, 672], "66": [35, 638], "67": [36, 654], "68": [37, 650], "69": [38, 562], "70": [39, 549], "71": [40, 682], "72": [41, 706], "73": [42, 292], "74": [43, 559], "75": [44, 636], "76": [45, 541], "77": [46, 875], "78": [47, 706], "79": [48, 689], "80": [49, 645], "81": [50, 689], "82": [51, 641], "83": [52, 616], "84": [53, 620], "85": [54, 659], "86": [55, 653], "87": [56, 875], "88": [57, 635], "89": [58, 619], "90": [59, 607], "91": [60, 277], "92": [61, 421], "93": [62, 277], "94": [63, 438], "95": [64, 445], "96": [65, 330], "97": [66, 535], "98": [67, 562], "99": [68, 521], "100": [69, 563], "101": [70, 540], "102": [71, 358], "103": [72, 571], "104": [73, 560], "105": [74, 265], "106": [75, 260], "107": [76, 534], "108": [77, 265], "109": [78, 866], "110": [79, 561], "111": [80, 564], "112": [81, 562], "113": [82, 564], "114": [83, 366], "115": [84, 514], "116": [85, 338], "117": [86, 560], "118": [87, 506], "119": [88, 734], "120": [89, 509], "121": [90, 503], "122": [91, 509], "123": [92, 330], "124": [93, 252], "125": [94, 330], "126": [95, 648], "160": [174, 249], "161": [96, 283], "162": [97, 577], "163": [98, 594], "164": [99, 692], "165": [100, 536], "166": [101, 251], "167": [102, 628], "168": [103, 470], "169": [104, 786], "170": [105, 444], "171": [106, 500], "172": [107, 551], "173": [175, 394], "174": [108, 786], "175": [109, 500], "176": [110, 390], "177": [111, 537], "178": [112, 373], "179": [113, 373], "180": [114, 330], "181": [115, 618], "182": [116, 489], "183": [117, 302], "184": [118, 269], "185": [119, 373], "186": [120, 458], "187": [121, 500], "188": [122, 716], "189": [123, 759], "190": [124, 810], "191": [125, 498], "192": [181, 672], "193": [182, 672], "194": [183, 672], "195": [184, 672], "196": [185, 672], "197": [186, 672], "198": [126, 938], "199": [187, 654], "200": [188, 562], "201": [189, 562], "202": [190, 562], "203": [191, 562], "204": [192, 292], "205": [193, 292], "206": [194, 292], "207": [195, 292], "208": [177, 665], "209": [196, 706], "210": [197, 689], "211": [198, 689], "212": [199, 689], "213": [200, 689], "214": [201, 689], "215": [127, 531], "216": [128, 688], "217": [202, 659], "218": [203, 659], "219": [204, 659], "220": [205, 659], "221": [206, 619], "222": [129, 609], "223": [130, 632], "224": [207, 535], "225": [208, 535], "226": [209, 535], "227": [210, 535], "228": [211, 535], "229": [212, 535], "230": [131, 845], "231": [213, 521], "232": [214, 540], "233": [215, 540], "234": [216, 540], "235": [217, 540], "236": [218, 273], "237": [219, 273], "238": [220, 273], "239": [221, 273], "240": [132, 575], "241": [222, 561], "242": [223, 564], "243": [224, 564], "244": [225, 564], "245": [226, 564], "246": [227, 564], "247": [133, 570], "248": [134, 564], "249": [228, 560], "250": [229, 560], "251": [230, 560], "252": [231, 560], "253": [232, 503], "254": [135, 566], "255": [233, 503], "256": [234, 672], "257": [235, 535], "258": [236, 672], "259": [237, 535], "260": [238, 672], "261": [239, 535], "262": [240, 654], "263": [241, 521], "264": [242, 654], "265": [243, 521], "266": [244, 654], "267": [245, 521], "268": [246, 654], "269": [247, 521], "270": [248, 650], "271": [249, 636], "272": [176, 665], "273": [136, 630], "274": [250, 562], "275": [251, 540], "276": [252, 562], "277": [253, 540], "278": [254, 562], "279": [255, 540], "280": [256, 562], "281": [257, 540], "282": [258, 562], "283": [259, 540], "284": [260, 682], "285": [261, 571], "286": [262, 682], "287": [263, 571], "288": [264, 682], "289": [265, 571], "290": [266, 682], "291": [267, 571], "292": [268, 706], "293": [269, 560], "294": [137, 720], "295": [178, 575], "296": [270, 292], "297": [271, 273], "298": [272, 292], "299": [273, 273], "300": [274, 292], "301": [275, 273], "302": [276, 292], "303": [277, 265], "304": [278, 292], "305": [138, 273], "306": [279, 851], "307": [280, 525], "308": [281, 559], "309": [282, 281], "310": [283, 636], "311": [284, 534], "312": [139, 591], "313": [285, 541], "314": [286, 265], "315": [287, 541], "316": [288, 265], "317": [289, 541], "318": [290, 338], "319": [291, 541], "320": [292, 372], "321": [140, 558], "322": [141, 307], "323": [293, 706], "324": [294, 561], "325": [295, 706], "326": [296, 561], "327": [297, 706], "328": [298, 561], "329": [299, 561], "330": [142, 704], "331": [143, 564], "332": [300, 689], "333": [301, 564], "334": [302, 689], "335": [303, 564], "336": [304, 689], "337": [305, 564], "338": [144, 967], "339": [145, 903], "340": [306, 641], "341": [307, 366], "342": [308, 641], "343": [309, 366], "344": [310, 641], "345": [311, 366], "346": [312, 616], "347": [313, 514], "348": [314, 616], "349": [315, 514], "350": [316, 616], "351": [317, 514], "352": [318, 616], "353": [319, 514], "354": [320, 620], "355": [321, 338], "356": [322, 620], "357": [323, 358], "358": [179, 620], "359": [180, 338], "360": [324, 659], "361": [325, 560], "362": [326, 659], "363": [327, 560], "364": [328, 659], "365": [329, 560], "366": [330, 659], "367": [331, 560], "368": [332, 659], "369": [333, 560], "370": [334, 659], "371": [335, 560], "372": [336, 875], "373": [337, 734], "374": [338, 619], "375": [339, 503], "376": [340, 619], "377": [341, 607], "378": [342, 509], "379": [343, 607], "380": [344, 509], "381": [345, 607], "382": [346, 509], "383": [146, 258], "8211": [156, 630], "8212": [157, 762], "8216": [158, 233], "8217": [159, 229], "8220": [160, 403], "8221": [161, 407], "8226": [162, 359], "8230": [163, 741], "8377": [167, 526] }, "bbox": [-55, -253, 918, 945], "ascent": 928, "descent": -244, "cap": 711, "notdefGid": 0 } }, "logo": { "w": 1400, "h": 308, "rgb": "eNrtwjENAAAMAyAvPfrUv78JGYQ1U1VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX13wNB0tNt", "alpha": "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" } };
      if (typeof module !== "undefined" && module.exports) module.exports = A;
      r.QUOTE_ASSETS = A;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// _lib/pdf.js
var require_pdf = __commonJS({
  "_lib/pdf.js"(exports, module) {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    var CFG = require_quote_config();
    var ASSETS = require_quote_assets();
    var W = 595.276;
    var H = 841.89;
    var M = 42;
    var C = {};
    for (const [k, v] of Object.entries(CFG.PDF.colors)) {
      const n = parseInt(v.slice(1), 16);
      C[k] = [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    }
    var f2 = /* @__PURE__ */ __name((n) => (Math.round(n * 100) / 100).toString(), "f2");
    var rg = /* @__PURE__ */ __name((c, stroke) => c.map(f2).join(" ") + (stroke ? " RG" : " rg"), "rg");
    var enc2 = new TextEncoder();
    var b64bytes = /* @__PURE__ */ __name((s) => {
      const bin = atob(s);
      const u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return u;
    }, "b64bytes");
    var concat = /* @__PURE__ */ __name((parts) => {
      const len = parts.reduce((n, p) => n + p.length, 0);
      const out = new Uint8Array(len);
      let o = 0;
      for (const p of parts) {
        out.set(p, o);
        o += p.length;
      }
      return out;
    }, "concat");
    var hex4 = /* @__PURE__ */ __name((n) => n.toString(16).padStart(4, "0"), "hex4");
    var FONTS = { regular: "F1", medium: "F2", bold: "F3" };
    function glyphOf(font, ch) {
      const g = ASSETS.fonts[font].glyphs;
      return g[ch.codePointAt(0)] || g[63] || [0, 500];
    }
    __name(glyphOf, "glyphOf");
    var width = /* @__PURE__ */ __name((font, s, size, tc = 0) => {
      let w = 0;
      for (const ch of s) w += glyphOf(font, ch)[1];
      return w * size / 1e3 + tc * [...s].length;
    }, "width");
    function wrap(font, text2, size, maxW) {
      const out = [];
      let line = "";
      for (const word of String(text2).split(/\s+/).filter(Boolean)) {
        const t = line ? line + " " + word : word;
        if (width(font, t, size) <= maxW) {
          line = t;
          continue;
        }
        if (line) out.push(line);
        if (width(font, word, size) <= maxW) {
          line = word;
          continue;
        }
        let chunk = "";
        for (const ch of word) {
          if (width(font, chunk + ch, size) > maxW) {
            out.push(chunk);
            chunk = ch;
          } else chunk += ch;
        }
        line = chunk;
      }
      if (line) out.push(line);
      return out.length ? out : [""];
    }
    __name(wrap, "wrap");
    var Page = class {
      static {
        __name(this, "Page");
      }
      constructor() {
        this.ops = [];
      }
      text(str, x, top, font, size, color, opts = {}) {
        if (!str) return;
        const tc = opts.tc || 0;
        let px = x;
        if (opts.align === "right") px = x - width(font, str, size, tc);
        else if (opts.align === "center") px = x - width(font, str, size, tc) / 2;
        const hex = [...str].map((ch) => hex4(glyphOf(font, ch)[0])).join("");
        this.ops.push(`BT /${FONTS[font]} ${f2(size)} Tf ${rg(color)} ${f2(tc)} Tc ${f2(px)} ${f2(H - top)} Td <${hex}> Tj ET`);
      }
      rrectPath(x, top, w, h, r) {
        const y = H - top - h, k = r * 0.5523;
        return `${f2(x + r)} ${f2(y)} m ${f2(x + w - r)} ${f2(y)} l ${f2(x + w - r + k)} ${f2(y)} ${f2(x + w)} ${f2(y + r - k)} ${f2(x + w)} ${f2(y + r)} c ${f2(x + w)} ${f2(y + h - r)} l ${f2(x + w)} ${f2(y + h - r + k)} ${f2(x + w - r + k)} ${f2(y + h)} ${f2(x + w - r)} ${f2(y + h)} c ${f2(x + r)} ${f2(y + h)} l ${f2(x + r - k)} ${f2(y + h)} ${f2(x)} ${f2(y + h - r + k)} ${f2(x)} ${f2(y + h - r)} c ${f2(x)} ${f2(y + r)} l ${f2(x)} ${f2(y + r - k)} ${f2(x + r - k)} ${f2(y)} ${f2(x + r)} ${f2(y)} c h`;
      }
      rrect(x, top, w, h, r, { fill, stroke, lw = 1 } = {}) {
        const ops = [];
        if (fill) ops.push(rg(fill));
        if (stroke) ops.push(rg(stroke, true), f2(lw) + " w");
        ops.push(this.rrectPath(x, top, w, h, r), fill && stroke ? "B" : fill ? "f" : "S");
        this.ops.push("q " + ops.join(" ") + " Q");
      }
      line(x1, top1, x2, top2, color, lw = 1) {
        this.ops.push(`q ${rg(color, true)} ${f2(lw)} w ${f2(x1)} ${f2(H - top1)} m ${f2(x2)} ${f2(H - top2)} l S Q`);
      }
      image(name, x, top, w, h) {
        this.ops.push(`q ${f2(w)} 0 0 ${f2(h)} ${f2(x)} ${f2(H - top - h)} cm /${name} Do Q`);
      }
      circle(cx, top, r, { fill, stroke, lw = 1 } = {}) {
        const cy = H - top, k = r * 0.5523, ops = [];
        if (fill) ops.push(rg(fill));
        if (stroke) ops.push(rg(stroke, true), f2(lw) + " w");
        ops.push(`${f2(cx + r)} ${f2(cy)} m ${f2(cx + r)} ${f2(cy + k)} ${f2(cx + k)} ${f2(cy + r)} ${f2(cx)} ${f2(cy + r)} c ${f2(cx - k)} ${f2(cy + r)} ${f2(cx - r)} ${f2(cy + k)} ${f2(cx - r)} ${f2(cy)} c ${f2(cx - r)} ${f2(cy - k)} ${f2(cx - k)} ${f2(cy - r)} ${f2(cx)} ${f2(cy - r)} c ${f2(cx + k)} ${f2(cy - r)} ${f2(cx + r)} ${f2(cy - k)} ${f2(cx + r)} ${f2(cy)} c h`, fill && stroke ? "B" : fill ? "f" : "S");
        this.ops.push("q " + ops.join(" ") + " Q");
      }
    };
    function instagramIcon(p, x, top, s, color) {
      p.rrect(x, top, s, s, s * 0.3, { stroke: color, lw: 1.3 });
      p.circle(x + s / 2, top + s / 2, s * 0.22, { stroke: color, lw: 1.3 });
      p.circle(x + s * 0.76, top + s * 0.24, s * 0.06, { fill: color });
    }
    __name(instagramIcon, "instagramIcon");
    var two = /* @__PURE__ */ __name((n) => String(n).padStart(2, "0"), "two");
    var fmtDate = /* @__PURE__ */ __name((d, sep) => two(d.getDate()) + sep + two(d.getMonth() + 1) + sep + d.getFullYear(), "fmtDate");
    var inr4 = /* @__PURE__ */ __name((n) => {
      const s = String(Math.abs(Math.round(n)));
      const last3 = s.slice(-3);
      const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
      return (n < 0 ? "-" : "") + (rest ? rest + "," : "") + last3;
    }, "inr");
    function layoutQuotation(client, quote, date) {
      const pages = [new Page()];
      let p = pages[0];
      const contentW = W - 2 * M;
      const colW = [128, 268, contentW - 128 - 268];
      const PAD = 14, LEAD = 13.5, TBL_SIZE = 9.6;
      const headerH = 34;
      const logoH = 44, logoW = logoH * ASSETS.logo.w / ASSETS.logo.h;
      let top = M;
      p.image("Im1", M, top, logoW, logoH);
      p.text(CFG.PDF.title, W - M, top + logoH / 2 + 7, "bold", 19, C.accent, { align: "right", tc: 0.6 });
      top += logoH + 14;
      p.line(M, top, W - M, top, C.line, 0.9);
      top += 26;
      let nameSize = 26;
      const name = client.name.trim();
      while (nameSize > 14 && width("bold", name, nameSize) > contentW) nameSize -= 1;
      const nameLines = wrap("bold", name, nameSize, contentW);
      nameLines.forEach((l, i) => p.text(l, M, top + nameSize * 0.85 + i * nameSize * 1.15, "bold", nameSize, C.ink));
      top += nameLines.length * nameSize * 1.15 + 6;
      const emailLine = client.email ? `  |  ${client.email.trim()}` : "";
      p.text(`${client.phone.trim()}  |  ${fmtDate(date, ".")}${emailLine}`, M, top + 11, "regular", 11.5, C.grey);
      top += 19;
      wrap("regular", client.city.trim(), 11.5, contentW).forEach((l) => {
        p.text(l, M, top + 11, "regular", 11.5, C.grey);
        top += 16;
      });
      top += 14;
      const BOTTOM = H - M - 24;
      let frameTop = top, firstRowOnPage = true;
      const drawHeader = /* @__PURE__ */ __name(() => {
        const base = top + headerH / 2 + 3.5;
        p.text("EVENTS", M + PAD, base, "bold", 10, C.ink, { tc: 0.8 });
        p.text("SERVICES", M + colW[0] + PAD, base, "bold", 10, C.accent, { tc: 0.8 });
        p.text("AMOUNT", M + contentW - PAD, base, "bold", 10, C.ink, { align: "right", tc: 0.8 });
        top += headerH;
        p.line(M, top, W - M, top, C.line, 0.9);
      }, "drawHeader");
      const closeFrame = /* @__PURE__ */ __name(() => {
        [M + colW[0], M + colW[0] + colW[1]].forEach((x) => p.line(x, frameTop, x, top, C.line, 0.9));
        p.rrect(M, frameTop, contentW, top - frameTop, 12, { stroke: [0.84, 0.82, 0.79], lw: 1 });
      }, "closeFrame");
      const newPage = /* @__PURE__ */ __name(() => {
        pages.push(new Page());
        p = pages[pages.length - 1];
        top = M;
      }, "newPage");
      drawHeader();
      quote.lines.forEach((line) => {
        const evLines = wrap("medium", line.name, 11, colW[0] - 2 * PAD);
        const svcLines = line.services.flatMap((s) => wrap("regular", s, TBL_SIZE, colW[1] - 2 * PAD));
        const rows = Math.max(evLines.length, svcLines.length, 1);
        const rowH = rows * LEAD + 2 * 13;
        if (top + rowH > BOTTOM && !firstRowOnPage) {
          closeFrame();
          newPage();
          frameTop = top;
          drawHeader();
          firstRowOnPage = true;
        }
        if (!firstRowOnPage) p.line(M, top, W - M, top, C.line, 0.6);
        const base = top + 13 + 9.5;
        evLines.forEach((l, i) => p.text(l, M + PAD, base + i * LEAD, "medium", 11, C.ink));
        svcLines.forEach((l, i) => p.text(l, M + colW[0] + PAD, base + i * LEAD, "regular", TBL_SIZE, [0.35, 0.33, 0.31]));
        p.text("\u20B9 " + inr4(line.amount), M + contentW - PAD, base, "medium", 11, C.ink, { align: "right" });
        top += rowH;
        firstRowOnPage = false;
      });
      closeFrame();
      top += 18;
      const hasDisc = quote.discount_amount > 0;
      if (hasDisc && top + 40 + 56 > BOTTOM) {
        newPage();
      }
      if (hasDisc) {
        p.text("Subtotal", M + 22, top + 4, "regular", 11, C.grey);
        p.text("\u20B9" + inr4(quote.subtotal), W - M - 22, top + 4, "regular", 11, C.grey, { align: "right" });
        p.text("Discount" + (quote.discount_label ? " (" + quote.discount_label + ")" : ""), M + 22, top + 22, "regular", 11, C.grey);
        p.text("-\u20B9" + inr4(quote.discount_amount), W - M - 22, top + 22, "regular", 11, C.grey, { align: "right" });
        top += 36;
      }
      const totalH = 56;
      if (top + totalH > BOTTOM) {
        newPage();
      }
      p.rrect(M, top, contentW, totalH, 12, { fill: C.box });
      p.text("TOTAL", M + 22, top + totalH / 2 + 5, "bold", 14, C.ink, { tc: 1 });
      const totalStr = "\u20B9" + inr4(quote.total);
      const tw = width("bold", totalStr, 19) + 36;
      p.rrect(W - M - 10 - tw, top + 9, tw, totalH - 18, 9, { fill: C.peach });
      p.text(totalStr, W - M - 10 - tw / 2, top + totalH / 2 + 7, "bold", 19, C.accent, { align: "center" });
      top += totalH + 26;
      const FOOT_H = 58, footTop = H - M - FOOT_H;
      const tx = M + 190, tW = W - M - tx, T_SIZE = 8.8, T_LEAD = 12.2;
      const termLines = quote.terms.map((t) => wrap("regular", t, T_SIZE, tW - 12));
      const termsH = termLines.reduce((n, l) => n + l.length * T_LEAD + 5, 0);
      if (top + Math.max(termsH, 30) > footTop - 18) {
        newPage();
      }
      p.text("TERMS &", M, top + 10, "bold", 12, C.ink, { tc: 0.6 });
      p.text("CONDITIONS", M, top + 25, "bold", 12, C.ink, { tc: 0.6 });
      let ty = top;
      termLines.forEach((lines) => {
        p.text("\u2022", tx, ty + 8.5, "regular", T_SIZE, C.accent);
        lines.forEach((l, i) => p.text(l, tx + 12, ty + 8.5 + i * T_LEAD, "regular", T_SIZE, [0.35, 0.33, 0.31]));
        ty += lines.length * T_LEAD + 5;
      });
      p.rrect(M, footTop, contentW, FOOT_H, 12, { fill: C.box });
      p.text(CFG.PDF.thanks, M + 22, footTop + 25, "bold", 14, C.ink);
      p.text(CFG.PDF.studio, M + 22, footTop + 42, "regular", 10.5, C.grey);
      const ig = CFG.PDF.instagram, igW = width("medium", ig, 11);
      p.text(ig, W - M - 22, footTop + FOOT_H / 2 + 4, "medium", 11, C.ink, { align: "right" });
      instagramIcon(p, W - M - 22 - igW - 8 - 17, footTop + FOOT_H / 2 - 8.5, 17, C.accent);
      return pages;
    }
    __name(layoutQuotation, "layoutQuotation");
    function layoutInvoice(invoice, booking, client) {
      const pages = [new Page()];
      const p = pages[0];
      const PAGE_BG = [0.976, 0.98, 0.988], GREY = [0.37, 0.39, 0.44], RULE = [0.86, 0.87, 0.89];
      p.rrect(0, 0, W, H, 0, { fill: PAGE_BG });
      const logoH = 45, logoW = logoH * ASSETS.logo.w / ASSETS.logo.h;
      p.image("Im1", 32, 40, logoW, logoH);
      const cx = 17, cy = 118, cw = W - 34, ch = 643, L = cx + 20, R = cx + cw - 20, MID = 260;
      p.rrect(cx, cy, cw, ch, 16, { fill: C.white });
      let y = cy + 30;
      p.text("Billed to", L, y, "regular", 9.5, GREY);
      p.text("Invoice number", MID, y, "regular", 9.5, GREY);
      p.text("Invoice of (INR)", R, y, "regular", 9.5, GREY, { align: "right" });
      p.text(client.name, L, y + 18, "bold", 11, C.ink);
      let ly = y + 35;
      [client.city, client.phone, client.email].filter(Boolean).forEach((t) => {
        p.text(t, L, ly, "regular", 9.5, GREY);
        ly += 15.5;
      });
      p.text("#" + invoice.number, MID, y + 18, "bold", 10.5, C.ink);
      p.text("\u20B9" + inr4(invoice.invoice_amount), R, y + 29, "bold", 25, C.accent, { align: "right" });
      y = cy + 143;
      p.text("Event", L, y, "regular", 9.5, GREY);
      p.text("Invoice date", MID, y, "regular", 9.5, GREY);
      p.text("Due date", R, y, "regular", 9.5, GREY, { align: "right" });
      const ymdDate = /* @__PURE__ */ __name((v) => {
        if (!v) return "";
        const d = /* @__PURE__ */ new Date(String(v).slice(0, 10) + "T00:00:00Z");
        return two(d.getUTCDate()) + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + ", " + d.getUTCFullYear();
      }, "ymdDate");
      p.text(invoice.event_label || "Wedding", L, y + 18, "bold", 10.5, C.ink);
      p.text(ymdDate(invoice.issued_on), MID, y + 18, "bold", 10.5, C.ink);
      p.text(invoice.due_date ? ymdDate(invoice.due_date) : "On receipt", R, y + 18, "bold", 10.5, C.ink, { align: "right" });
      y = cy + 190;
      p.line(L, y, R, y, RULE, 0.8);
      p.text("ITEM DETAIL", L, y + 17, "regular", 8, C.ink, { tc: 0.5 });
      p.text("AMOUNT", R, y + 17, "regular", 8, C.ink, { align: "right", tc: 0.5 });
      p.line(L, y + 28, R, y + 28, RULE, 0.8);
      let ry = y + 52;
      const rows = [["Total Amount", invoice.total_amount]];
      if (invoice.discount_amount > 0) rows.push(["Discount", -invoice.discount_amount]);
      rows.push(["Paid Amount", invoice.paid_amount]);
      rows.forEach(([label, amt]) => {
        p.text(label, L, ry, "bold", 9.5, C.ink);
        p.text((amt < 0 ? "-\u20B9" : "\u20B9") + inr4(Math.abs(amt)), R, ry, "regular", 9.5, C.ink, { align: "right" });
        ry += 42;
      });
      p.line(L, ry - 20, R, ry - 20, RULE, 0.8);
      p.text("Amount Due", MID + 63, ry + 4, "bold", 9.5, C.ink);
      p.text("\u20B9" + inr4(invoice.amount_due), R, ry + 4, "bold", 9.5, C.ink, { align: "right" });
      if (invoice.notes) wrap("regular", invoice.notes, 9, R - L).slice(0, 4).forEach((l, i) => p.text(l, L, ry + 52 + i * 13, "regular", 9, GREY));
      p.text("Thanks for the business.", L, cy + ch - 28, "bold", 9.5, C.ink);
      p.text(CFG.PDF.studio, cx + 14, 797, "regular", 9.5, GREY);
      p.text("+91 8309667795  |  kartheekphotography.kp@gmail.com", cx + 14, 814, "regular", 9.5, C.ink);
      const ig = CFG.PDF.instagram, igW = width("regular", ig, 9.5);
      p.text(ig, cx + cw - 14, 814, "regular", 9.5, GREY, { align: "right" });
      instagramIcon(p, cx + cw - 14 - igW - 8 - 14, 800.5, 14, GREY);
      return pages;
    }
    __name(layoutInvoice, "layoutInvoice");
    function layoutTermSheet({ client, event_label, issued_on, event_date, total, stages }) {
      const pages = [];
      const PAGE_BG = [0.976, 0.98, 0.988], GREY = [0.37, 0.39, 0.44], RULE = [0.86, 0.87, 0.89];
      const cx = 17, cw = W - 34, L = cx + 22, R = cx + cw - 22, cardTop = 100, footH = 56, footTop = H - 30 - footH, cardBottom = footTop - 14, cardH = cardBottom - cardTop;
      const ymd = /* @__PURE__ */ __name((v) => {
        if (!v) return "";
        const d = /* @__PURE__ */ new Date(String(v).slice(0, 10) + "T00:00:00Z");
        return two(d.getUTCDate()) + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " + d.getUTCFullYear();
      }, "ymd");
      const newPage = /* @__PURE__ */ __name((first) => {
        const p2 = new Page();
        pages.push(p2);
        p2.rrect(0, 0, W, H, 0, { fill: PAGE_BG });
        const logoH = 40, logoW = logoH * ASSETS.logo.w / ASSETS.logo.h;
        p2.image("Im1", 34, 30, logoW, logoH);
        p2.text("PAYMENT SCHEDULE & TERMS" + (first ? "" : " (continued)"), W - 34, 30 + logoH / 2 + 5, "bold", 13, C.accent, { align: "right", tc: 0.5 });
        p2.line(34, 82, W - 34, 82, RULE, 0.9);
        p2.rrect(cx, cardTop, cw, cardH, 16, { fill: C.white });
        p2.rrect(cx, footTop, cw, footH, 12, { fill: C.box });
        p2.text(CFG.PDF.thanks, cx + 20, footTop + 24, "bold", 13, C.ink);
        p2.text(CFG.PDF.studio + "  |  +91 8309667795", cx + 20, footTop + 41, "regular", 9.5, GREY);
        const ig = CFG.PDF.instagram, igW = width("medium", ig, 10.5);
        p2.text(ig, cx + cw - 20, footTop + footH / 2 + 4, "medium", 10.5, C.ink, { align: "right" });
        instagramIcon(p2, cx + cw - 20 - igW - 8 - 16, footTop + footH / 2 - 8, 16, C.accent);
        return p2;
      }, "newPage");
      let p = newPage(true), y = cardTop + 30;
      p.text("Prepared for", L, y, "regular", 9.5, GREY);
      p.text("Agreed total (INR)", R, y, "regular", 9.5, GREY, { align: "right" });
      wrap("bold", client.name || "Client", 12.5, 250).slice(0, 2).forEach((l, i) => p.text(l, L, y + 18 + i * 15, "bold", 12.5, C.ink));
      let ly = y + 35 + (width("bold", client.name || "", 12.5) > 250 ? 15 : 0);
      [client.city, client.phone, client.email].filter(Boolean).forEach((t) => {
        p.text(t, L, ly, "regular", 9.5, GREY);
        ly += 15;
      });
      p.text("\u20B9" + inr4(total), R, y + 30, "bold", 25, C.accent, { align: "right" });
      y = ly + 12;
      const MID = 270;
      p.text("Event", L, y, "regular", 9.5, GREY);
      p.text("Issued on", MID, y, "regular", 9.5, GREY);
      p.text("Event date", R, y, "regular", 9.5, GREY, { align: "right" });
      p.text(event_label || "Wedding", L, y + 17, "bold", 10.5, C.ink);
      p.text(ymd(issued_on), MID, y + 17, "bold", 10.5, C.ink);
      p.text(event_date ? ymd(event_date) : "To be confirmed", R, y + 17, "bold", 10.5, C.ink, { align: "right" });
      y += 44;
      p.line(L, y, R, y, RULE, 0.8);
      p.text("PAYMENT STAGES", L, y + 17, "regular", 8, C.ink, { tc: 0.5 });
      p.text("AMOUNT", R, y + 17, "regular", 8, C.ink, { align: "right", tc: 0.5 });
      p.line(L, y + 28, R, y + 28, RULE, 0.8);
      y += 28;
      const LEAD = 13, bodyW = R - L - 90, limit = /* @__PURE__ */ __name(() => cardBottom - 24, "limit");
      stages.forEach((s) => {
        const lines = wrap("regular", s.sentence, 9.3, bodyW), titleLines = wrap("bold", s.title, 10.3, R - L - 100);
        const h = 8 + titleLines.length * 14 + lines.length * LEAD + 16;
        if (y + h > limit()) {
          p = newPage(false);
          y = cardTop + 28;
        }
        let ty = y + 20;
        titleLines.forEach((l, i) => p.text(l, L, ty + i * 14, "bold", 10.3, C.ink));
        p.text("\u20B9" + inr4(s.amount), R, ty, "bold", 10.5, C.ink, { align: "right" });
        if (s.due_date) p.text("Due " + ymd(s.due_date), R, ty + 14, "regular", 8.5, GREY, { align: "right" });
        ty += titleLines.length * 14 + 1;
        lines.forEach((l, i) => p.text(l, L, ty + i * LEAD, "regular", 9.3, GREY));
        y += h;
        p.line(L, y, R, y, RULE, 0.6);
      });
      if (y + 34 > limit() + 10) {
        p = newPage(false);
        y = cardTop + 28;
      }
      const sum = stages.reduce((n, s) => n + s.amount, 0);
      p.text("Total", L, y + 26, "bold", 10.5, C.ink);
      p.text("\u20B9" + inr4(sum), R, y + 26, "bold", 10.5, C.ink, { align: "right" });
      return pages;
    }
    __name(layoutTermSheet, "layoutTermSheet");
    function buildTermSheetPdf(data) {
      return writePdf(layoutTermSheet(data), "Payment Schedule & Terms");
    }
    __name(buildTermSheetPdf, "buildTermSheetPdf");
    function writePdf(pages, title2) {
      const objs = [];
      const reserve = /* @__PURE__ */ __name(() => {
        objs.push(null);
        return objs.length;
      }, "reserve");
      const set = /* @__PURE__ */ __name((n, dict, stream) => {
        objs[n - 1] = { dict, stream };
      }, "set");
      const add = /* @__PURE__ */ __name((dict, stream) => {
        const n = reserve();
        set(n, dict, stream);
        return n;
      }, "add");
      const catalog = reserve(), pagesRoot = reserve();
      const fontRefs = {};
      for (const [key, res] of Object.entries(FONTS)) {
        const f = ASSETS.fonts[key];
        const file = add(`<< /Length1 ${f.len1} /Filter /FlateDecode`, b64bytes(f.b64));
        const desc = add(`<< /Type /FontDescriptor /FontName /Roboto${key} /Flags 32 /FontBBox [${f.bbox.join(" ")}] /ItalicAngle 0 /Ascent ${f.ascent} /Descent ${f.descent} /CapHeight ${f.cap} /StemV 80 /FontFile2 ${file} 0 R >>`);
        const entries = Object.entries(f.glyphs).sort((a, b) => a[1][0] - b[1][0]);
        const wArr = entries.map(([, [gid, w]]) => `${gid} [${w}]`).join(" ");
        const cid = add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Roboto${key} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /DW 600 /W [${wArr}] /CIDToGIDMap /Identity >>`);
        let cm = "/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n";
        for (let i = 0; i < entries.length; i += 100) {
          const chunk = entries.slice(i, i + 100);
          cm += `${chunk.length} beginbfchar
` + chunk.map(([cp, [gid]]) => `<${hex4(gid)}> <${hex4(+cp)}>`).join("\n") + "\nendbfchar\n";
        }
        cm += "endcmap CMapName currentdict /CMap defineresource pop end end";
        const tu = add("<<", enc2.encode(cm));
        fontRefs[res] = add(`<< /Type /Font /Subtype /Type0 /BaseFont /Roboto${key} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${tu} 0 R >>`);
      }
      const L = ASSETS.logo;
      const smask = add(`<< /Type /XObject /Subtype /Image /Width ${L.w} /Height ${L.h} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode`, b64bytes(L.alpha));
      const logo = add(`<< /Type /XObject /Subtype /Image /Width ${L.w} /Height ${L.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /SMask ${smask} 0 R`, b64bytes(L.rgb));
      const resources = `<< /Font << ${Object.entries(fontRefs).map(([k, n]) => `/${k} ${n} 0 R`).join(" ")} >> /XObject << /Im1 ${logo} 0 R >> >>`;
      const pageRefs = pages.map((pg) => {
        const content = add("<<", enc2.encode(pg.ops.join("\n")));
        return add(`<< /Type /Page /Parent ${pagesRoot} 0 R /MediaBox [0 0 ${f2(W)} ${f2(H)}] /Resources ${resources} /Contents ${content} 0 R >>`);
      });
      set(pagesRoot, `<< /Type /Pages /Kids [${pageRefs.map((n) => n + " 0 R").join(" ")}] /Count ${pageRefs.length} >>`);
      const info3 = add(`<< /Title <FEFF${[...String(title2 || "Kartheek Photography")].map((ch) => hex4(ch.charCodeAt(0))).join("")}> /Producer (Kartheek Photography) >>`);
      set(catalog, `<< /Type /Catalog /Pages ${pagesRoot} 0 R >>`);
      const parts = [enc2.encode("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n")];
      let offset = parts[0].length;
      const offsets = [];
      objs.forEach((o, i) => {
        offsets.push(offset);
        let bytes;
        if (o.stream) {
          const head = o.dict.endsWith("<<") ? `<< /Length ${o.stream.length} >>` : `${o.dict} /Length ${o.stream.length} >>`;
          bytes = concat([enc2.encode(`${i + 1} 0 obj
${head}
stream
`), o.stream, enc2.encode("\nendstream\nendobj\n")]);
        } else bytes = enc2.encode(`${i + 1} 0 obj
${o.dict}
endobj
`);
        parts.push(bytes);
        offset += bytes.length;
      });
      let xref = `xref
0 ${objs.length + 1}
0000000000 65535 f 
` + offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
      xref += `trailer
<< /Size ${objs.length + 1} /Root ${catalog} 0 R /Info ${info3} 0 R >>
startxref
${offset}
%%EOF
`;
      parts.push(enc2.encode(xref));
      return concat(parts);
    }
    __name(writePdf, "writePdf");
    function buildQuotationPdf({ client, quote, date = /* @__PURE__ */ new Date() }) {
      const pages = layoutQuotation(client, quote, date);
      return writePdf(pages, "Quotation");
    }
    __name(buildQuotationPdf, "buildQuotationPdf");
    function buildInvoicePdf({ invoice, booking, client }) {
      const pages = layoutInvoice(invoice, booking, client);
      return writePdf(pages, "Invoice " + invoice.number);
    }
    __name(buildInvoicePdf, "buildInvoicePdf");
    module.exports = { buildQuotationPdf, buildInvoicePdf, buildTermSheetPdf, fmtDate, inr: inr4, width, wrap };
  }
});

// _lib/webpush.js
async function hkdf(ikm, salt, info3, length) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info: info3 }, key, length * 8));
}
async function encryptPayload({ p256dh, auth }, plaintext, fixed = null) {
  const uaPublic = unb64u(p256dh), authSecret = unb64u(auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4) throw new Error("bad_p256dh");
  const data = typeof plaintext === "string" ? enc.encode(plaintext) : plaintext;
  let asPublic, asPrivateKey;
  if (fixed) {
    asPublic = unb64u(fixed.asPublic);
    asPrivateKey = await crypto.subtle.importKey("jwk", jwkFor(asPublic, fixed.asPrivate), { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  } else {
    const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
    asPrivateKey = kp.privateKey;
  }
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asPrivateKey, 256));
  const salt = fixed ? unb64u(fixed.salt) : crypto.getRandomValues(new Uint8Array(16));
  const ikm = await hkdf(ecdh, authSecret, cat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const cek = await hkdf(ikm, salt, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(ikm, salt, enc.encode("Content-Encoding: nonce\0"), 12);
  if (data.length > 3800) throw new Error("payload_too_large");
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(data, new Uint8Array([2]))));
  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = 65;
  return cat(header, asPublic, cipher);
}
async function vapidAuthorization(endpoint, { publicKey, privateKey, subject }, now = Date.now()) {
  const aud = new URL(endpoint).origin;
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(now / 1e3) + 12 * 3600, sub: subject || "mailto:admin@example.com" })));
  const key = await crypto.subtle.importKey("jwk", jwkFor(unb64u(publicKey), privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${head}.${body}`)));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${publicKey}`;
}
async function sendPush(env2, sub, payload, { ttl = 86400, urgency = "normal", topic } = {}) {
  const vapid = vapidFromEnv(env2);
  if (!vapid) return { ok: false, status: 0, error: "vapid_not_configured" };
  try {
    const body = await encryptPayload({ p256dh: sub.p256dh, auth: sub.auth }, JSON.stringify(payload));
    const headers = { Authorization: await vapidAuthorization(sub.endpoint, vapid), TTL: String(ttl), Urgency: urgency, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream" };
    if (topic) headers.Topic = String(topic).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32);
    const res = await fetch(sub.endpoint, { method: "POST", headers, body });
    return { ok: res.status >= 200 && res.status < 300, status: res.status, gone: res.status === 404 || res.status === 410 };
  } catch (e) {
    return { ok: false, status: 0, error: String(e && e.message || e) };
  }
}
var enc, b64u, unb64u, cat, jwkFor, vapidFromEnv;
var init_webpush = __esm({
  "_lib/webpush.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    enc = new TextEncoder();
    b64u = /* @__PURE__ */ __name((bytes) => {
      let s = "";
      const a = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768));
      return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }, "b64u");
    unb64u = /* @__PURE__ */ __name((str) => {
      const s = String(str).replace(/-/g, "+").replace(/_/g, "/"), pad = s.length % 4 ? "=".repeat(4 - s.length % 4) : "";
      const bin = atob(s + pad), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }, "unb64u");
    cat = /* @__PURE__ */ __name((...parts) => {
      const n = parts.reduce((s, p) => s + p.length, 0), out = new Uint8Array(n);
      let o = 0;
      for (const p of parts) {
        out.set(p, o);
        o += p.length;
      }
      return out;
    }, "cat");
    __name(hkdf, "hkdf");
    jwkFor = /* @__PURE__ */ __name((pubRaw, d) => ({ kty: "EC", crv: "P-256", x: b64u(pubRaw.slice(1, 33)), y: b64u(pubRaw.slice(33, 65)), ...d ? { d } : {}, ext: true }), "jwkFor");
    __name(encryptPayload, "encryptPayload");
    __name(vapidAuthorization, "vapidAuthorization");
    vapidFromEnv = /* @__PURE__ */ __name((env2) => env2 && env2.VAPID_PUBLIC_KEY && env2.VAPID_PRIVATE_KEY ? { publicKey: env2.VAPID_PUBLIC_KEY, privateKey: env2.VAPID_PRIVATE_KEY, subject: env2.VAPID_SUBJECT || "mailto:kartheekphotography@gmail.com" } : null, "vapidFromEnv");
    __name(sendPush, "sendPush");
  }
});

// _lib/notify.js
async function getPrefs(env2) {
  try {
    const r = await env2.DB.prepare(`SELECT value FROM crm_settings WHERE key='notify_prefs'`).first();
    return { ...DEFAULT_PREFS, ...r ? JSON.parse(r.value) : {} };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
async function setPrefs(env2, patch) {
  const cur = await getPrefs(env2), next = { ...cur };
  for (const k of Object.keys(DEFAULT_PREFS)) if (typeof patch[k] === "boolean") next[k] = patch[k];
  await env2.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES ('notify_prefs', ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`).bind(JSON.stringify(next), stamp()).run();
  return next;
}
async function notify(env2, { kind, title: title2, body = "", url = "/crm/#/overview", dedupe = null, urgency = "normal", force = false }) {
  try {
    if (!force) {
      const prefs = await getPrefs(env2);
      if (prefs[kind] === false) return { skipped: "off" };
    }
    const id = uid2();
    const ins = await env2.DB.prepare(`INSERT OR IGNORE INTO notifications (id, kind, title, body, url, dedupe_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(id, kind, title2, body, url, dedupe, stamp()).run();
    if (ins && ins.meta && ins.meta.changes === 0) return { skipped: "duplicate" };
    if (!vapidFromEnv(env2)) return { id, sent: 0, failed: 0, note: "vapid_not_configured" };
    const subs = (await env2.DB.prepare(`SELECT id, endpoint, p256dh, auth FROM push_subscriptions`).all()).results || [];
    let sent = 0, failed = 0;
    await Promise.all(subs.map(async (s) => {
      const r = await sendPush(env2, s, { id, kind, title: title2, body, url, tag: dedupe || id }, { urgency, topic: kind });
      if (r.ok) {
        sent++;
        await env2.DB.prepare(`UPDATE push_subscriptions SET last_ok_at=?, fail_count=0 WHERE id=?`).bind(stamp(), s.id).run();
      } else {
        failed++;
        if (r.gone) await env2.DB.prepare(`DELETE FROM push_subscriptions WHERE id=?`).bind(s.id).run();
        else await env2.DB.prepare(`UPDATE push_subscriptions SET fail_count=fail_count+1 WHERE id=?`).bind(s.id).run();
      }
    }));
    return { id, sent, failed };
  } catch (e) {
    console.error("notify failed", e);
    return { error: String(e && e.message || e) };
  }
}
async function notifyBackOnline(env2, sessionId) {
  try {
    const l = await env2.DB.prepare(`SELECT qs.customer_name, qs.customer_phone, COALESCE(lc.lead_status,'New') AS st, lc.last_contacted_date AS lcd,
        (SELECT b.id FROM clients c JOIN bookings b ON b.client_id=c.id WHERE c.source_session_id=qs.session_id LIMIT 1) AS booking_id
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id WHERE qs.session_id=?`).bind(sessionId).first();
    if (!l || l.booking_id || !["Contacted", "Follow-up", "Negotiation", "Lost"].includes(l.st)) return { skipped: "stage" };
    const today = istNow().ymd;
    if (l.lcd && String(l.lcd).slice(0, 10) >= today) return { skipped: "contacted_today" };
    return await notify(env2, {
      kind: "back_online",
      title: `${l.customer_name || "A lead"} is back on the website`,
      body: `${l.st} \xB7 ${l.customer_phone || ""} \xB7 good time to call`.replace(/ · $/, ""),
      url: "/crm/#/leads?open=" + encodeURIComponent(sessionId),
      dedupe: `back:${sessionId}:${Math.floor(Date.now() / (6 * 36e5))}`,
      urgency: "high"
    });
  } catch (e) {
    console.error("back online check failed", e);
    return { error: String(e) };
  }
}
async function buildDigest(env2, today) {
  const q = /* @__PURE__ */ __name((sql, ...b) => env2.DB.prepare(sql).bind(...b).all().then((r) => r.results || []).catch(() => []), "q");
  const [follow, pay, shoots, dv, leads24] = await Promise.all([
    q(`SELECT qs.customer_name AS n FROM quote_sessions qs JOIN lead_crm lc ON lc.session_id=qs.session_id
       WHERE COALESCE(lc.next_follow_up, lc.next_contact_date) IS NOT NULL AND COALESCE(lc.next_follow_up, lc.next_contact_date) != ''
         AND substr(COALESCE(lc.next_follow_up, lc.next_contact_date),1,10) <= ? AND lc.lead_status NOT IN ('Booked','Lost','Not Interested') LIMIT 30`, today),
    q(`SELECT m.label, m.amount, c.name AS n,
         (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid,
         (SELECT COALESCE(SUM(x.amount),0) FROM payment_milestones x WHERE x.booking_id=m.booking_id AND (x.sort_order < m.sort_order OR (x.sort_order = m.sort_order AND x.rowid < m.rowid))) AS before_amt
       FROM payment_milestones m JOIN bookings b ON b.id=m.booking_id JOIN clients c ON c.id=b.client_id
       WHERE m.due_date IS NOT NULL AND m.due_date <= ? AND b.status!='cancelled' LIMIT 50`, today),
    q(`SELECT e.title, c.name AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id JOIN clients c ON c.id=b.client_id
       WHERE e.event_date = ? AND e.status!='cancelled' AND b.status!='cancelled'`, today),
    q(`SELECT d.title FROM deliverables d JOIN bookings b ON b.id=d.booking_id WHERE d.status!='delivered' AND d.due_date IS NOT NULL AND d.due_date <= ? AND b.status!='cancelled' LIMIT 30`, today),
    q(`SELECT COUNT(*) AS n FROM quote_sessions WHERE first_seen_at >= datetime('now','-1 day')`)
  ]);
  const payDue = pay.map((m) => ({ ...m, due: Math.max(0, m.amount - Math.max(0, m.paid - m.before_amt)) })).filter((m) => m.due > 0);
  return { follow, payDue, shoots, dv, newLeads: leads24[0] && leads24[0].n || 0 };
}
async function runReminders(env2, now = /* @__PURE__ */ new Date(), force = false) {
  const { ymd, hour } = istNow(now), out = [];
  if (force || hour >= 9 && hour < 21 && await getFlag(env2, "reminder_digest_day") !== ymd) {
    await setFlag(env2, "reminder_digest_day", ymd);
    const d = await buildDigest(env2, ymd), parts = [];
    if (d.shoots.length) parts.push(`${d.shoots.length} shoot${d.shoots.length > 1 ? "s" : ""} today (${names(d.shoots, "n")})`);
    if (d.follow.length) parts.push(`${d.follow.length} follow-up${d.follow.length > 1 ? "s" : ""} (${names(d.follow, "n")})`);
    if (d.payDue.length) parts.push(`${d.payDue.length} payment${d.payDue.length > 1 ? "s" : ""} due, ${inr3(d.payDue.reduce((s, m) => s + m.due, 0))} (${names(d.payDue, "n")})`);
    if (d.dv.length) parts.push(`${d.dv.length} deliverable${d.dv.length > 1 ? "s" : ""} due`);
    if (d.newLeads) parts.push(`${d.newLeads} new lead${d.newLeads > 1 ? "s" : ""} in 24 hrs`);
    if (parts.length) out.push(await notify(env2, { kind: "digest", title: "Today on your list", body: parts.join(" \xB7 "), url: "/crm/#/overview", dedupe: "digest:" + ymd }));
  }
  if (force || hour >= 18 && hour < 23 && await getFlag(env2, "reminder_tomorrow_day") !== ymd) {
    await setFlag(env2, "reminder_tomorrow_day", ymd);
    const tmr = addDays2(ymd, 1);
    const ev = (await env2.DB.prepare(`SELECT e.title, e.start_time, e.venue, e.city, c.name AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id JOIN clients c ON c.id=b.client_id
      WHERE e.event_date=? AND e.status!='cancelled' AND b.status!='cancelled'`).bind(tmr).all().catch(() => ({ results: [] }))).results || [];
    if (ev.length) out.push(await notify(env2, {
      kind: "tomorrow",
      title: `Tomorrow: ${ev.length} shoot${ev.length > 1 ? "s" : ""}`,
      body: ev.map((e) => `${e.n} \xB7 ${e.title}${e.start_time ? " " + e.start_time : ""}${e.venue || e.city ? " \xB7 " + (e.venue || e.city) : ""}`).join("  |  "),
      url: "/crm/#/bookings",
      dedupe: "tomorrow:" + tmr,
      urgency: "high"
    }));
  }
  return out;
}
var stamp, uid2, inr3, istNow, addDays2, fshort, DEFAULT_PREFS, notifyNewLead, notifySubmitted, names, getFlag, setFlag;
var init_notify = __esm({
  "_lib/notify.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_webpush();
    stamp = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, ""), "stamp");
    uid2 = /* @__PURE__ */ __name(() => crypto.randomUUID(), "uid");
    inr3 = /* @__PURE__ */ __name((n) => "\u20B9" + Math.round(Number(n) || 0).toLocaleString("en-IN"), "inr");
    istNow = /* @__PURE__ */ __name((d = /* @__PURE__ */ new Date()) => {
      const z = new Date(d.getTime() + 330 * 6e4);
      return { ymd: z.toISOString().slice(0, 10), hour: z.getUTCHours(), minute: z.getUTCMinutes() };
    }, "istNow");
    addDays2 = /* @__PURE__ */ __name((ymd, n) => new Date((/* @__PURE__ */ new Date(ymd + "T00:00:00Z")).getTime() + n * 864e5).toISOString().slice(0, 10), "addDays");
    fshort = /* @__PURE__ */ __name((ymd) => {
      const [y, m, d] = String(ymd).slice(0, 10).split("-");
      return `${+d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+m - 1]}`;
    }, "fshort");
    DEFAULT_PREFS = { new_lead: true, back_online: true, submitted: true, digest: true, tomorrow: true };
    __name(getPrefs, "getPrefs");
    __name(setPrefs, "setPrefs");
    __name(notify, "notify");
    notifyNewLead = /* @__PURE__ */ __name((env2, { sessionId, name, phone, city, eventDate, total }) => notify(env2, {
      kind: "new_lead",
      title: `New lead \xB7 ${name || "Website visitor"}`,
      body: [total ? inr3(total) : "", eventDate ? "event " + fshort(eventDate) : "date not set", city, phone].filter(Boolean).join(" \xB7 "),
      url: "/crm/#/leads?open=" + encodeURIComponent(sessionId),
      dedupe: "lead:" + sessionId,
      urgency: "high"
    }), "notifyNewLead");
    notifySubmitted = /* @__PURE__ */ __name((env2, { sessionId, quoteId, revision, name, total }) => notify(env2, {
      kind: "submitted",
      title: `${name || "A client"} submitted their quotation`,
      body: total ? `${inr3(total)} \xB7 revision ${revision}` : `revision ${revision}`,
      url: "/crm/#/leads?open=" + encodeURIComponent(sessionId),
      dedupe: `submitted:${quoteId}:${revision}`,
      urgency: "high"
    }), "notifySubmitted");
    __name(notifyBackOnline, "notifyBackOnline");
    __name(buildDigest, "buildDigest");
    names = /* @__PURE__ */ __name((arr, key, max = 3) => {
      const u = [...new Set(arr.map((x) => x[key]).filter(Boolean))];
      return u.slice(0, max).join(", ") + (u.length > max ? ` +${u.length - max}` : "");
    }, "names");
    getFlag = /* @__PURE__ */ __name(async (env2, key) => {
      try {
        return (await env2.DB.prepare(`SELECT value FROM crm_settings WHERE key=?`).bind(key).first())?.value || "";
      } catch {
        return "";
      }
    }, "getFlag");
    setFlag = /* @__PURE__ */ __name((env2, key, v) => env2.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`).bind(key, v, stamp()).run().catch(() => {
    }), "setFlag");
    __name(runReminders, "runReminders");
  }
});

// _lib/crm-api.js
function toBase64(bytes) {
  let s = "";
  const CH = 32768;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(s);
}
function cleanFields(cfg, body, creating) {
  const out = {};
  for (const [k, fn] of Object.entries(cfg.fields)) {
    if (body[k] === void 0) continue;
    const v = fn(body[k]);
    if (v === void 0) throw Object.assign(new Error("invalid_" + k), { code: "invalid_" + k });
    out[k] = v;
  }
  if (creating) {
    for (const r of cfg.required) if (out[r] === void 0 || out[r] === "" || out[r] === null) throw Object.assign(new Error("missing_" + r), { code: "missing_" + r });
  }
  return out;
}
async function childCrud(env2, bookingId, name, method, childId, body) {
  const cfg = COLLECTIONS[name];
  if (!cfg) return fail(404, "not_found");
  const booking = await one(env2, `SELECT id FROM bookings WHERE id=?`, bookingId);
  if (!booking) return fail(404, "booking_not_found");
  const cap = /* @__PURE__ */ __name(async (amount, excludeId) => {
    if (name !== "payments" && name !== "milestones") return null;
    if (name === "milestones") {
      const bt = await one(env2, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId);
      return amount > bt.agreed_total ? fail(400, "exceeds_total", `A payment stage cannot be more than the agreed total of \u20B9${bt.agreed_total.toLocaleString("en-IN")}.`) : null;
    }
    const b = await one(env2, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId);
    const used = await one(env2, `SELECT COALESCE(SUM(amount),0) AS s FROM ${cfg.table} WHERE booking_id=? AND (? IS NULL OR id!=?)`, bookingId, excludeId || null, excludeId || null);
    const left = Math.max(0, b.agreed_total - used.s);
    if (amount > left) return fail(400, "exceeds_total", `${name === "payments" ? "Payments" : "Payment stages"} can't add up to more than the agreed total of \u20B9${b.agreed_total.toLocaleString("en-IN")}. You can add up to \u20B9${left.toLocaleString("en-IN")} more.`);
    return null;
  }, "cap");
  if (method === "POST") {
    const f = cleanFields(cfg, body, true);
    if (name === "payments" && f.amount <= 0) return fail(400, "invalid_amount", "Enter an amount above zero.");
    if (name === "costs" && f.component === "other" && !f.label) return fail(400, "missing_label", "Give this cost a name.");
    const over = await cap(f.amount);
    if (over) return over;
    if (name === "milestones" && f.sort_order === void 0) f.sort_order = (await one(env2, `SELECT COALESCE(MAX(sort_order),-1)+1 AS n FROM payment_milestones WHERE booking_id=?`, bookingId))?.n || 0;
    const id = uid(), cols = ["id", "booking_id", ...Object.keys(f)];
    if (name === "deliverables") {
      cols.push("updated_at");
      f.updated_at = nowText2();
    }
    await run(env2, `INSERT INTO ${cfg.table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, id, bookingId, ...Object.keys(f).map((k) => f[k]));
    if (name === "payments") await audit(env2, "record_payment", "booking", bookingId, { amount: f.amount });
    if (name === "milestones") {
      const bt = await one(env2, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId);
      await rebalanceAround(env2, bookingId, bt.agreed_total, id);
    }
    return ok({ id });
  }
  const row = await one(env2, `SELECT id FROM ${cfg.table} WHERE id=? AND booking_id=?`, childId, bookingId);
  if (!row) return fail(404, "not_found");
  if (method === "PATCH") {
    const f = cleanFields(cfg, body, false);
    if (f.amount !== void 0) {
      const over = await cap(f.amount, childId);
      if (over) return over;
    }
    if (name === "deliverables") f.updated_at = nowText2();
    const keys = Object.keys(f);
    if (!keys.length) return fail(400, "no_valid_fields");
    await run(env2, `UPDATE ${cfg.table} SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`, ...keys.map((k) => f[k]), childId);
    if (name === "milestones" && f.amount !== void 0) {
      const bt = await one(env2, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId);
      await rebalanceAround(env2, bookingId, bt.agreed_total, childId);
    }
    return ok();
  }
  if (method === "DELETE") {
    if (name === "milestones") {
      const n = await one(env2, `SELECT COUNT(*) AS c FROM payment_milestones WHERE booking_id=?`, bookingId);
      if (n.c <= 1) return fail(400, "last_milestone", "At least one payment stage must remain. Edit it instead.");
    }
    await run(env2, `DELETE FROM ${cfg.table} WHERE id=?`, childId);
    if (name === "milestones") {
      const b = await one(env2, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId);
      await rebalanceMilestones(env2, bookingId, b.agreed_total);
    }
    if (name === "payments") await audit(env2, "delete_payment", "booking", bookingId, {});
    return ok();
  }
  return fail(405, "method_not_allowed");
}
async function listBookings(env2) {
  const rows = await all(env2, `SELECT b.id, b.title, b.event_type, b.status, b.booked_on, b.agreed_total, b.discount_total, b.client_id,
      c.name AS client_name, c.partner_name, c.phone, c.email, c.city,
      (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid,
      (SELECT COALESCE(SUM(COALESCE(actual_amount,planned_amount)),0) FROM booking_costs k WHERE k.booking_id=b.id) AS cost,
      (SELECT MIN(event_date) FROM booking_events e WHERE e.booking_id=b.id AND e.event_date >= date('now','+5 hours','+30 minutes') AND e.status!='cancelled') AS next_event,
      (SELECT title FROM booking_events e WHERE e.booking_id=b.id AND e.event_date >= date('now','+5 hours','+30 minutes') AND e.status!='cancelled' ORDER BY e.event_date LIMIT 1) AS next_event_title,
      (SELECT MIN(event_date) FROM booking_events e WHERE e.booking_id=b.id) AS first_event,
      (SELECT MAX(event_date) FROM booking_events e WHERE e.booking_id=b.id) AS last_event,
      (SELECT COUNT(*) FROM deliverables d WHERE d.booking_id=b.id) AS dv_total,
      (SELECT COUNT(*) FROM deliverables d WHERE d.booking_id=b.id AND d.status='delivered') AS dv_done
    FROM bookings b JOIN clients c ON c.id=b.client_id ORDER BY COALESCE(next_event, first_event, b.created_at) ASC LIMIT 2000`);
  return ok({ bookings: rows.map((r) => ({
    ...r,
    due: Math.max(0, r.agreed_total - r.paid),
    profit: r.agreed_total - r.cost,
    margin: r.agreed_total > 0 ? Math.round((r.agreed_total - r.cost) / r.agreed_total * 100) : 0
  })) });
}
async function ensureCostRows(env2, bookingId, costs) {
  const have = new Set(costs.map((c) => c.component));
  const missing = COST_COMPONENTS.filter(([k]) => !have.has(k));
  if (!missing.length) return costs;
  await env2.DB.batch(missing.map(([k, label]) => env2.DB.prepare(
    `INSERT INTO booking_costs (id, booking_id, component, label, planned_amount) VALUES (?, ?, ?, ?, 0)`
  ).bind(uid(), bookingId, k, label)));
  return all(env2, `SELECT * FROM booking_costs WHERE booking_id=? ORDER BY rowid`, bookingId);
}
async function bookingDetail(env2, id) {
  const booking = await one(env2, `SELECT * FROM bookings WHERE id=?`, id);
  if (!booking) return null;
  const client = await one(env2, `SELECT * FROM clients WHERE id=?`, booking.client_id);
  const [events, costs0, milestones, payments, invoices, deliverables, quotes, notes] = await Promise.all([
    all(env2, `SELECT * FROM booking_events WHERE booking_id=? ORDER BY sort_order, event_date`, id),
    all(env2, `SELECT * FROM booking_costs WHERE booking_id=? ORDER BY rowid`, id),
    all(env2, `SELECT * FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date`, id),
    all(env2, `SELECT * FROM payments WHERE booking_id=? ORDER BY received_on DESC, created_at DESC`, id),
    all(env2, `SELECT id, number, issued_on, due_date, invoice_amount, total_amount, paid_amount, amount_due, status, sent_at, billed_email FROM invoices WHERE booking_id=? ORDER BY issued_on DESC, number DESC`, id),
    all(env2, `SELECT * FROM deliverables WHERE booking_id=? ORDER BY due_date, created_at`, id),
    all(env2, `SELECT id, version, status, event_date, subtotal, discount_amount, total, sent_at, created_at, notes FROM crm_quotes WHERE client_id=? OR booking_id=? ORDER BY version DESC, created_at DESC`, booking.client_id, id),
    all(env2, `SELECT * FROM crm_notes WHERE entity_type='booking' AND entity_id=? ORDER BY created_at DESC`, id)
  ]);
  const costs = await ensureCostRows(env2, id, costs0);
  const websiteQuotes = client.source_session_id ? (await all(env2, `SELECT id, revision, status, event_date, quote_json, created_at, updated_at FROM quotes WHERE session_id=? ORDER BY updated_at DESC`, client.source_session_id)).map((q) => ({ id: q.id, revision: q.revision, status: q.status, event_date: q.event_date, total: Number(parse(q.quote_json, {}).total) || 0, created_at: q.created_at, updated_at: q.updated_at })) : [];
  const emails = await all(env2, `SELECT id, to_email, kind, subject, status, error, created_at FROM email_log
      WHERE (related_type='booking' AND related_id=?) OR (related_type='invoice' AND related_id IN (SELECT id FROM invoices WHERE booking_id=?))
         OR (related_type='quote' AND related_id IN (SELECT id FROM crm_quotes WHERE booking_id=? OR client_id=?))
      ORDER BY id DESC LIMIT 100`, id, id, id, booking.client_id);
  const money2 = bookingMoney(booking, payments, costs);
  const wLatest = websiteQuotes[0], applied = wLatest ? await one(env2, `SELECT id FROM crm_quotes WHERE source_quote_id=? AND booking_id=?`, wLatest.id, id) : null;
  const pendingWebsiteQuote = wLatest && !applied && wLatest.total > 0 && wLatest.total !== booking.agreed_total ? wLatest : null;
  return {
    booking,
    client,
    events,
    costs,
    milestones: allocateMilestones(milestones, money2.paid),
    payments,
    invoices,
    deliverables,
    quotes,
    websiteQuotes,
    pendingWebsiteQuote,
    notes,
    emails,
    money: money2,
    termPreview: termStages(milestones.map((m) => ({ label: m.label, terms: m.terms, amount: m.amount })), money2.total)
  };
}
function deliverablesForLine(l) {
  const key = String(l.key || ""), name = String(l.name || ""), txt = `${name} ${(l.services || []).join(" ")}`;
  const P = /* @__PURE__ */ __name((t) => ["photos", t], "P"), V = /* @__PURE__ */ __name((t) => ["video", t], "V");
  if (key === "prewedding") {
    const vid = /cinematic video song|save[- ]the[- ]date|cinematic video/i.test(txt), pho = /edited photo|slideshow|magazine|invitation image|photos?\b/i.test(txt.replace(/cinematic video/ig, ""));
    const wantV = vid, wantP = pho || !vid;
    return [...wantP ? [P("Edited photos"), V("Slide show video"), ["other", "Magazine"], P("Wedding invitation image")] : [], ...wantV ? [V("Cinematic video"), V("Save the date video")] : []];
  }
  if (key === "engagement" || key === "reception") {
    const ev = key === "engagement" ? "Engagement" : "Reception", four = /\b4\b|four/i.test(name) || /highlights/i.test(txt);
    return four ? [P("Edited pictures"), V(`${ev} highlights video`), V(`${ev} full video`)] : [V(`${ev} full video`), P("Edited pictures")];
  }
  if (["pellikuthuru", "pellikoduku", "vratham"].includes(key)) return [P("Edited pictures")];
  if (key === "haldi" || key.startsWith("haldi")) return [P("Edited pictures"), V("Haldi video")];
  if (key === "wedding") return [V("Wedding highlights video"), P("Edited pictures"), V("Full wedding video")];
  if (key === "mehandi" || key === "sangeeth") return [V("Cinematic video"), P("Edited pictures")];
  if (key === "albums") {
    const n = /three|\b3\b/i.test(txt) ? 3 : /two|\b2\b/i.test(txt) ? 2 : 1;
    return [["album", `${n} ${n > 1 ? "Albums" : "Album"}`]];
  }
  return [];
}
async function bookFromQuote(env2, quoteId, { title: title2 } = {}) {
  const q = await one(env2, `SELECT * FROM crm_quotes WHERE id=?`, quoteId);
  if (!q) throw Object.assign(new Error("quote_not_found"), { code: "quote_not_found", status: 404 });
  if (q.booking_id) return { booking_id: q.booking_id, existing: true };
  const payload = parse(q.lines_json, {});
  const lines = Array.isArray(payload) ? payload : payload.lines || [];
  let client = q.client_id ? await one(env2, `SELECT * FROM clients WHERE id=?`, q.client_id) : null;
  if (!client && q.session_id) client = await one(env2, `SELECT * FROM clients WHERE source_session_id=?`, q.session_id);
  if (!client) throw Object.assign(new Error("client_missing"), { code: "client_missing", status: 400 });
  const today = istParts().ymd, bookingId = uid();
  const eventDate = isoDate(q.event_date);
  const evLines = lines.filter((l) => l.key !== "albums");
  const wedIdx = Math.max(0, evLines.findIndex((l) => l.key === "wedding"));
  const total = int(q.total), a = Math.round(total * 0.3), b = Math.round(total * 0.4);
  const st = [];
  st.push(env2.DB.prepare(`INSERT INTO bookings (id, client_id, title, event_type, status, booked_on, final_quote_id, agreed_total, discount_total, created_at, updated_at)
      VALUES (?, ?, ?, 'Wedding', 'booked', ?, ?, ?, ?, ?, ?)`).bind(bookingId, client.id, text(title2 || client.name + " \xB7 Wedding", 160), today, q.id, total, int(q.discount_amount), nowText2(), nowText2()));
  const evIds = evLines.map(() => uid());
  evLines.forEach((l, i) => st.push(env2.DB.prepare(`INSERT INTO booking_events (id, booking_id, event_key, title, event_date, city, status, sort_order) VALUES (?, ?, ?, ?, ?, ?, 'planned', ?)`).bind(evIds[i], bookingId, l.key || "", text(l.name, 160), i === wedIdx ? eventDate : null, client.city || "", i)));
  COST_COMPONENTS.forEach(([k, label]) => st.push(env2.DB.prepare(`INSERT INTO booking_costs (id, booking_id, component, label, planned_amount) VALUES (?, ?, ?, ?, 0)`).bind(uid(), bookingId, k, label)));
  [["Advance", today, a], ["Second payment", eventDate ? addDays(eventDate, -14) : null, b], ["Final payment", eventDate, total - a - b]].forEach(([label, due, amt], i) => st.push(env2.DB.prepare(`INSERT INTO payment_milestones (id, booking_id, label, due_date, amount, sort_order) VALUES (?, ?, ?, ?, ?, ?)`).bind(uid(), bookingId, label, due, amt, i)));
  lines.forEach((l) => {
    const evId = evLines.indexOf(l) >= 0 ? evIds[evLines.indexOf(l)] : null;
    deliverablesForLine(l).forEach(([kind, label]) => st.push(env2.DB.prepare(`INSERT INTO deliverables (id, booking_id, kind, title, status, event_id, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?)`).bind(uid(), bookingId, kind, label, evId, nowText2())));
  });
  st.push(env2.DB.prepare(`UPDATE crm_quotes SET booking_id=?, client_id=?, status='accepted', updated_at=? WHERE id=?`).bind(bookingId, client.id, nowText2(), q.id));
  st.push(env2.DB.prepare(`UPDATE crm_quotes SET status='superseded', updated_at=? WHERE client_id=? AND id!=? AND status IN ('draft','sent')`).bind(nowText2(), client.id, q.id));
  if (client.source_session_id) {
    st.push(env2.DB.prepare(`INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES (?, 'New')`).bind(client.source_session_id));
    st.push(env2.DB.prepare(`UPDATE lead_crm SET lead_status='Booked', booking_value=?, client_id=?, updated_at=? WHERE session_id=?`).bind(total, client.id, nowText2(), client.source_session_id));
  }
  await env2.DB.batch(st);
  await audit(env2, "create_booking", "booking", bookingId, { total });
  return { booking_id: bookingId };
}
async function rebalanceAround(env2, bookingId, total, editedId) {
  const ms = await all(env2, `SELECT id, amount FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date, rowid`, bookingId);
  const idx = ms.findIndex((m) => m.id === editedId);
  if (idx < 0 || ms.length < 2) return;
  const a = ms.map((m) => m.amount);
  const diff = total - a.reduce((x, y) => x + y, 0);
  if (!diff) return;
  const later = a.map((_, i) => i).filter((i) => i > idx), earlier = a.map((_, i) => i).filter((i) => i < idx).reverse();
  if (diff > 0) {
    if (later.length) {
      const w = later.reduce((x, i) => x + a[i], 0);
      let left = diff;
      later.forEach((i, k) => {
        const add = k === later.length - 1 ? left : Math.floor(diff * (w ? a[i] / w : 1 / later.length));
        a[i] += add;
        left -= add;
      });
    } else a[earlier[0]] += diff;
  } else {
    let need = -diff;
    for (const i of [...later.reverse(), ...earlier]) {
      const t = Math.min(a[i], need);
      a[i] -= t;
      need -= t;
      if (!need) break;
    }
  }
  await env2.DB.batch(ms.map((m, i) => env2.DB.prepare(`UPDATE payment_milestones SET amount=? WHERE id=?`).bind(a[i], m.id)));
}
async function rebalanceMilestones(env2, bookingId, total) {
  const ms = await all(env2, `SELECT id, amount FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date`, bookingId);
  if (!ms.length) return;
  const sum = ms.reduce((s, m) => s + m.amount, 0);
  if (sum === total) return;
  let amounts;
  if (sum > 0) {
    amounts = ms.map((m) => Math.round(m.amount * total / sum));
  } else {
    amounts = ms.map(() => 0);
  }
  amounts[amounts.length - 1] += total - amounts.reduce((a, x) => a + x, 0);
  if (amounts[amounts.length - 1] < 0) {
    amounts = ms.map(() => 0);
    amounts[amounts.length - 1] = total;
  }
  await env2.DB.batch(ms.map((m, i) => env2.DB.prepare(`UPDATE payment_milestones SET amount=? WHERE id=?`).bind(amounts[i], m.id)));
}
async function ensureClientForSession(env2, sessionId) {
  let client = await one(env2, `SELECT * FROM clients WHERE source_session_id=?`, sessionId);
  if (client) return client;
  const s = await one(env2, `SELECT session_id, customer_name, customer_phone, customer_email, event_location FROM quote_sessions WHERE session_id=?`, sessionId);
  if (!s) return null;
  const id = uid();
  await run(
    env2,
    `INSERT INTO clients (id, name, phone, email, city, source_session_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    s.customer_name || "Unnamed",
    s.customer_phone || "",
    s.customer_email || null,
    s.event_location || "",
    sessionId,
    nowText2(),
    nowText2()
  );
  return one(env2, `SELECT * FROM clients WHERE id=?`, id);
}
async function createQuote(env2, body) {
  const sessionId = text(body.session_id, 80);
  let client = null;
  if (body.client_id) client = await one(env2, `SELECT * FROM clients WHERE id=?`, body.client_id);
  else if (sessionId) client = await ensureClientForSession(env2, sessionId);
  if (!client) return fail(404, "client_not_found");
  const count3 = await one(env2, `SELECT COUNT(*) AS c FROM crm_quotes WHERE client_id=?`, client.id);
  let lines = [], terms = [], installments = null, eventDate = null, sourceId = null;
  const src = client.source_session_id ? await one(env2, `SELECT id, event_date, quote_json FROM quotes WHERE session_id=? ORDER BY updated_at DESC LIMIT 1`, client.source_session_id) : null;
  if (body.copy_from) {
    const prev = await one(env2, `SELECT * FROM crm_quotes WHERE id=?`, body.copy_from);
    if (prev) {
      const p = parse(prev.lines_json, {});
      lines = p.lines || [];
      terms = p.terms || [];
      installments = p.installments ?? null;
      eventDate = prev.event_date;
      sourceId = prev.source_quote_id;
    }
  } else if (src) {
    const q = parse(src.quote_json, {});
    lines = (q.lines || []).map((l) => ({ key: l.key || "", name: l.name, services: l.services || [], amount: int(l.amount) }));
    terms = q.terms || [];
    installments = q.installments ?? null;
    eventDate = isoDate(src.event_date);
    sourceId = src.id;
  }
  if (Array.isArray(body.lines) && body.lines.length) lines = body.lines.map((l) => ({ key: text(l.key, 40), name: text(l.name, 160), services: (l.services || []).map((s) => text(s, 200)).slice(0, 30), amount: int(l.amount) }));
  if (!lines.length) return fail(400, "no_lines", "This lead has no quotation lines yet.");
  const price = priceQuote(lines, "none", 0), id = uid();
  await run(
    env2,
    `INSERT INTO crm_quotes (id, client_id, session_id, source_quote_id, version, status, event_date, lines_json, subtotal, discount_type, discount_value, discount_amount, total, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?, 'none', 0, 0, ?, ?, ?)`,
    id,
    client.id,
    client.source_session_id || null,
    sourceId,
    (count3?.c || 0) + 1,
    eventDate,
    JSON.stringify({ lines, terms, installments }),
    price.subtotal,
    price.total,
    nowText2(),
    nowText2()
  );
  return ok({ id, client_id: client.id });
}
async function getQuote(env2, id) {
  const q = await one(env2, `SELECT * FROM crm_quotes WHERE id=?`, id);
  if (!q) return null;
  const p = parse(q.lines_json, {});
  const client = q.client_id ? await one(env2, `SELECT * FROM clients WHERE id=?`, q.client_id) : null;
  return { ...q, lines: p.lines || [], terms: p.terms || [], installments: p.installments ?? null, client, lines_json: void 0 };
}
async function patchQuote(env2, id, body) {
  const q = await getQuote(env2, id);
  if (!q) return fail(404, "quote_not_found");
  const lines = Array.isArray(body.lines) ? body.lines.map((l) => ({ key: text(l.key, 40), name: text(l.name, 160), services: (l.services || []).map((s) => text(s, 200)).slice(0, 30), amount: Math.max(0, int(l.amount)) })).filter((l) => l.name) : q.lines;
  if (!lines.length) return fail(400, "no_lines", "A quotation needs at least one line.");
  const dt = ["none", "flat", "percent"].includes(body.discount_type) ? body.discount_type : q.discount_type;
  const dv = body.discount_value !== void 0 ? int(body.discount_value) : q.discount_value;
  const price = priceQuote(lines, dt, dv);
  const reason = body.discount_reason !== void 0 ? text(body.discount_reason, 200) : q.discount_reason;
  const notes = body.notes !== void 0 ? text(body.notes, 1e3) : q.notes;
  const eventDate = body.event_date !== void 0 ? isoDate(body.event_date) : q.event_date;
  await run(
    env2,
    `UPDATE crm_quotes SET lines_json=?, subtotal=?, discount_type=?, discount_value=?, discount_amount=?, discount_reason=?, total=?, notes=?, event_date=?, updated_at=? WHERE id=?`,
    JSON.stringify({ lines, terms: q.terms, installments: q.installments }),
    price.subtotal,
    price.discount_type,
    price.discount_value,
    price.discount_amount,
    reason,
    price.total,
    notes,
    eventDate,
    nowText2(),
    id
  );
  if (q.booking_id) {
    const b = await one(env2, `SELECT final_quote_id FROM bookings WHERE id=?`, q.booking_id);
    if (b && b.final_quote_id === id) {
      await run(env2, `UPDATE bookings SET agreed_total=?, discount_total=?, updated_at=? WHERE id=?`, price.total, price.discount_amount, nowText2(), q.booking_id);
      await rebalanceMilestones(env2, q.booking_id, price.total);
    }
  }
  return ok({ total: price.total, subtotal: price.subtotal, discount_amount: price.discount_amount });
}
function quoteForPdf(q) {
  return {
    lines: q.lines.map((l) => ({ ...l, services: l.services?.length ? l.services : [""] })),
    terms: q.terms || [],
    total: q.total,
    subtotal: q.subtotal,
    discount_amount: q.discount_amount,
    discount_label: q.discount_type === "percent" ? `${q.discount_value}%` : "",
    installments: q.installments
  };
}
async function quotePdfBytes(env2, q) {
  const c = q.client || {};
  return import_pdf.default.buildQuotationPdf({ client: { name: c.name || "Client", phone: c.phone || "", city: c.city || "", email: c.email || "" }, quote: quoteForPdf(q), date: /* @__PURE__ */ new Date(q.created_at.replace(" ", "T") + "Z") });
}
async function mail(env2, { to, kind, relatedType, relatedId, tpl, attachments }) {
  if (!env2.RESEND_API_KEY) throw Object.assign(new Error("no_api_key"), { code: "email_not_configured", status: 503 });
  try {
    return await sendEmail(env2, { to, subject: tpl.subject, html: tpl.html, text: tpl.text, attachments, kind, relatedType, relatedId });
  } catch (e) {
    await logFailedEmail(env2, { to, kind, subject: tpl.subject, relatedType, relatedId, error: String(e.message).slice(0, 400) }).catch(() => {
    });
    throw Object.assign(e, { code: "email_failed", status: 502 });
  }
}
async function sendQuote(env2, id, body) {
  const q = await getQuote(env2, id);
  if (!q) return fail(404, "quote_not_found");
  const to = text(body.to || q.client?.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email. Download the PDF and send it yourself.");
  const bytes = await quotePdfBytes(env2, q);
  const filename = `Quotation_${safeName(q.client?.name)}_${dmy(istParts().ymd)}.pdf`;
  const tpl = quotationEmail({
    clientName: q.client?.name || "there",
    quote: { lines: q.lines, total: q.total, installments: q.installments },
    discount: q.discount_amount > 0 ? { type: q.discount_type, value: q.discount_value, amount: q.discount_amount } : null,
    pdfFilename: filename
  });
  await mail(env2, { to, kind: "quotation", relatedType: "quote", relatedId: id, tpl, attachments: [{ filename, content: toBase64(bytes) }] });
  await run(env2, `UPDATE crm_quotes SET status=CASE WHEN status='draft' THEN 'sent' ELSE status END, sent_at=?, updated_at=? WHERE id=?`, nowText2(), nowText2(), id);
  await audit(env2, "send_quotation", "quotation", id, {});
  return ok({ sent_to: to });
}
async function createInvoice(env2, body) {
  const d = await bookingDetail(env2, text(body.booking_id, 60));
  if (!d) return fail(404, "booking_not_found");
  const { booking, client, money: money2 } = d;
  const { ymd, ddmm } = istParts();
  const nextMs = d.milestones.find((m) => m.due > 0);
  const invoiceAmount = body.invoice_amount !== void 0 && body.invoice_amount !== "" ? int(body.invoice_amount) : nextMs ? nextMs.due : money2.due;
  if (invoiceAmount <= 0) return fail(400, "invalid_amount", "Enter the amount this invoice is for.");
  const number = await nextInvoiceNumber(env2, ddmm);
  const id = uid();
  const evLabel = text(body.event_label, 160) || booking.event_type || "Wedding";
  const due = body.due_date === "" ? null : isoDate(body.due_date) || nextMs?.due_date || null;
  const snapshot = { items: [{ label: "Total Amount", amount: money2.total + int(booking.discount_total) }, ...booking.discount_total ? [{ label: "Discount", amount: -int(booking.discount_total) }] : [], { label: "Paid Amount", amount: money2.paid }], created_from_booking: booking.id };
  await run(
    env2,
    `INSERT INTO invoices (id, number, booking_id, client_id, issued_on, due_date, event_label, billed_name, billed_city, billed_phone, billed_email,
      total_amount, discount_amount, paid_amount, amount_due, invoice_amount, notes, status, snapshot_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
    id,
    number,
    booking.id,
    client.id,
    ymd,
    due,
    evLabel,
    client.name,
    client.city || "",
    client.phone || "",
    client.email || null,
    money2.total + int(booking.discount_total),
    int(booking.discount_total),
    money2.paid,
    money2.due,
    invoiceAmount,
    text(body.notes, 500),
    JSON.stringify(snapshot),
    nowText2(),
    nowText2()
  );
  await audit(env2, "create_invoice", "invoice", id, { number });
  return ok({ id, number });
}
async function invoicePdfBytes(env2, inv) {
  const client = { name: inv.billed_name, city: inv.billed_city || "", phone: inv.billed_phone || "", email: inv.billed_email || "" };
  const invoice = { ...inv, total_amount: inv.total_amount, discount_amount: inv.discount_amount };
  return import_pdf.default.buildInvoicePdf({ invoice, client, booking: {} });
}
async function patchInvoice(env2, id, body) {
  const inv = await one(env2, `SELECT * FROM invoices WHERE id=?`, id);
  if (!inv) return fail(404, "invoice_not_found");
  const f = {};
  if (body.due_date !== void 0) f.due_date = body.due_date === "" ? null : isoDate(body.due_date);
  if (body.issued_on !== void 0 && isoDate(body.issued_on)) f.issued_on = isoDate(body.issued_on);
  if (body.invoice_amount !== void 0) {
    const n = int(body.invoice_amount);
    if (n <= 0) return fail(400, "invalid_amount");
    f.invoice_amount = n;
  }
  if (body.event_label !== void 0) f.event_label = text(body.event_label, 160);
  if (body.notes !== void 0) f.notes = text(body.notes, 500);
  if (body.billed_email !== void 0) {
    const e = text(body.billed_email, 254).toLowerCase();
    if (e && !isValidEmail(e)) return fail(400, "invalid_email");
    f.billed_email = e || null;
  }
  if (body.refresh === true) {
    const d = await bookingDetail(env2, inv.booking_id);
    if (d) {
      f.total_amount = d.money.total + int(d.booking.discount_total);
      f.discount_amount = int(d.booking.discount_total);
      f.paid_amount = d.money.paid;
      f.amount_due = d.money.due;
    }
  }
  if (["draft", "sent", "paid", "void"].includes(body.status)) f.status = body.status;
  const keys = Object.keys(f);
  if (!keys.length) return fail(400, "no_valid_fields");
  f.updated_at = nowText2();
  keys.push("updated_at");
  await run(env2, `UPDATE invoices SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`, ...keys.map((k) => f[k]), id);
  return ok();
}
async function sendInvoice(env2, id, body) {
  const inv = await one(env2, `SELECT * FROM invoices WHERE id=?`, id);
  if (!inv) return fail(404, "invoice_not_found");
  const to = text(body.to || inv.billed_email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email. Download the PDF and send it yourself.");
  const settings = await getSettings(env2);
  const bytes = await invoicePdfBytes(env2, inv);
  const filename = `Invoice_${inv.number}.pdf`;
  const tpl = invoiceEmail({ clientName: inv.billed_name, invoice: { ...inv, issued_on: dmy(inv.issued_on), due_date: dmy(inv.due_date) }, pdfFilename: filename, payment: settings });
  await mail(env2, { to, kind: "invoice", relatedType: "invoice", relatedId: id, tpl, attachments: [{ filename, content: toBase64(bytes) }] });
  await run(env2, `UPDATE invoices SET status=CASE WHEN status='draft' THEN 'sent' ELSE status END, sent_at=?, billed_email=COALESCE(billed_email, ?), updated_at=? WHERE id=?`, nowText2(), to, nowText2(), id);
  await audit(env2, "send_invoice", "invoice", id, { number: inv.number });
  return ok({ sent_to: to });
}
async function termSheetBytes(env2, bookingId) {
  const d = await bookingDetail(env2, bookingId);
  if (!d) return null;
  const dates = d.events.map((e) => e.event_date).filter(Boolean).sort();
  const total = d.money.total;
  const bytes = import_pdf.default.buildTermSheetPdf({
    client: { name: d.client.name + (d.client.partner_name ? " & " + d.client.partner_name : ""), city: d.client.city || "", phone: d.client.phone || "", email: d.client.email || "" },
    event_label: d.booking.event_type || "Wedding",
    issued_on: istParts().ymd,
    event_date: dates[0] || "",
    total,
    stages: termStages(d.milestones.map((m) => ({ label: m.label, terms: m.terms, amount: m.amount, due_date: m.due_date })), total)
  });
  return { bytes, d, filename: `Payment_Schedule_Terms_${safeName(d.client.name)}.pdf` };
}
async function sendTermSheet(env2, bookingId, body) {
  const t = await termSheetBytes(env2, bookingId);
  if (!t) return fail(404, "booking_not_found");
  const to = text(body.to || t.d.client.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email. Download the PDF and send it yourself.");
  const sum = t.d.milestones.reduce((n, m) => n + m.amount, 0);
  if (sum !== t.d.money.total) return fail(400, "schedule_mismatch", "The payment stages do not add up to the agreed total yet. Tap Balance stages first.");
  const tpl = termSheetEmail({ clientName: t.d.client.name, eventLabel: t.d.booking.event_type || "event", total: t.d.money.total, stages: termStages(t.d.milestones.map((m) => ({ label: m.label, terms: m.terms, amount: m.amount, due_date: m.due_date })), t.d.money.total), pdfFilename: t.filename });
  await mail(env2, { to, kind: "term_sheet", relatedType: "booking", relatedId: bookingId, tpl, attachments: [{ filename: t.filename, content: toBase64(t.bytes) }] });
  await audit(env2, "send_term_sheet", "booking", bookingId, { to, total: t.d.money.total, stages: t.d.termPreview.map((x) => ({ title: x.title, amount: x.amount, sentence: x.sentence })) });
  return ok({ sent_to: to });
}
async function applyStandardSchedule(env2, bookingId) {
  const d = await bookingDetail(env2, bookingId);
  if (!d) return fail(404, "booking_not_found");
  if (!detectCase(d.events).wed) return fail(400, "no_wedding", "The standard schedule needs a Wedding event on this booking. Add one under Timeline first (Pre-Wedding and Engagement are optional).");
  const stages = standardStages({ events: d.events, deliverables: d.deliverables, bookedOn: d.booking.booked_on });
  const amounts = splitByPct(stages.map((x) => x.pct), d.money.total);
  const st = [env2.DB.prepare(`UPDATE payments SET milestone_id=NULL WHERE booking_id=?`).bind(bookingId), env2.DB.prepare(`DELETE FROM payment_milestones WHERE booking_id=?`).bind(bookingId)];
  stages.forEach((x, i) => st.push(env2.DB.prepare(`INSERT INTO payment_milestones (id, booking_id, label, due_date, amount, sort_order, terms) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(uid(), bookingId, x.label, x.due_date, amounts[i], i, x.terms)));
  await env2.DB.batch(st);
  await audit(env2, "standard_schedule", "booking", bookingId, { stages: stages.length });
  return ok({ stages: stages.length });
}
async function sendReminder(env2, bookingId, body) {
  const d = await bookingDetail(env2, bookingId);
  if (!d) return fail(404, "booking_not_found");
  const to = text(body.to || d.client.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email address.");
  const m = body.all ? null : (body.milestone_id ? d.milestones.find((x) => x.id === body.milestone_id) : null) || d.milestones.find((x) => x.due > 0);
  if (body.milestone_id && !body.all && (!m || m.id !== body.milestone_id)) return fail(404, "stage_not_found");
  if (m && m.due <= 0) return fail(400, "stage_paid", "This stage is already paid in full.");
  if (!m && d.money.due <= 0) return fail(400, "nothing_due", "Nothing is due on this booking.");
  const settings = await getSettings(env2);
  const lastInv = d.invoices[0];
  const tpl = paymentReminderEmail({
    clientName: d.client.name,
    eventLabel: d.booking.event_type || "event",
    milestoneLabel: m ? m.label : "Balance",
    amountDue: m ? m.due : d.money.due,
    dueDate: m?.due_date ? dmy(m.due_date) : "As soon as possible",
    balance: d.money.due,
    invoiceNumber: lastInv?.number || "",
    payment: settings
  });
  await mail(env2, { to, kind: "reminder", relatedType: "booking", relatedId: bookingId, tpl });
  await audit(env2, "send_reminder", "booking", bookingId, { stage: m ? m.label : "Total balance", amount: m ? m.due : d.money.due });
  return ok({ sent_to: to });
}
async function sendDriveLink(env2, bookingId, body) {
  const d = await bookingDetail(env2, bookingId);
  if (!d) return fail(404, "booking_not_found");
  const to = text(body.to || d.client.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email address.");
  const links = (Array.isArray(body.links) ? body.links : []).map((l) => text(l, 500)).filter((l) => /^https?:\/\/\S+$/i.test(l)).slice(0, 12);
  if (!links.length) return fail(400, "no_links", "Add at least one https link.");
  const tpl = driveLinkEmail({ clientName: d.client.name, eventLabel: d.booking.event_type || "event", links, note: text(body.note, 800) });
  await mail(env2, { to, kind: "drive_link", relatedType: "booking", relatedId: bookingId, tpl });
  const ids = Array.isArray(body.deliverable_ids) ? body.deliverable_ids : [];
  if (ids.length) await env2.DB.batch(ids.slice(0, 20).map((x) => env2.DB.prepare(`UPDATE deliverables SET status='delivered', delivered_on=?, updated_at=? WHERE id=? AND booking_id=?`).bind(istParts().ymd, nowText2(), x, bookingId)));
  await audit(env2, "send_drive_link", "booking", bookingId, { links: links.length });
  return ok({ sent_to: to });
}
async function overview(env2, range = "all") {
  const { ymd } = istParts();
  const since = range === "today" ? ymd : range === "month" ? ymd.slice(0, 8) + "01" : "0000-01-01";
  const in30 = addDays(ymd, 30), in7 = addDays(ymd, 7);
  const [bk, pays, leadsByStatus, upcoming, months, followups, overdue, dvDue, recent, leadCounts] = await Promise.all([
    all(env2, `SELECT b.id, b.agreed_total, b.status,
        (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid,
        (SELECT COALESCE(SUM(COALESCE(actual_amount,planned_amount)),0) FROM booking_costs k WHERE k.booking_id=b.id) AS cost
      FROM bookings b WHERE b.status!='cancelled'`),
    one(env2, `SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE received_on >= ?`, ymd.slice(0, 8) + "01"),
    all(env2, `SELECT COALESCE(lc.lead_status,'New') AS status, COUNT(*) AS n, COALESCE(SUM(lc.booking_value),0) AS v
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id GROUP BY COALESCE(lc.lead_status,'New')`),
    all(env2, `SELECT e.id, e.title, e.event_date, e.start_time, e.venue, e.city, b.id AS booking_id, b.title AS booking_title, c.name AS client_name
      FROM booking_events e JOIN bookings b ON b.id=e.booking_id JOIN clients c ON c.id=b.client_id
      WHERE e.event_date >= ? AND e.status!='cancelled' AND b.status!='cancelled' ORDER BY e.event_date LIMIT 8`, ymd),
    all(env2, `SELECT substr(received_on,1,7) AS month, SUM(amount) AS total FROM payments WHERE received_on >= date('now','-5 months','start of month') GROUP BY substr(received_on,1,7) ORDER BY month`),
    all(env2, `SELECT qs.session_id, qs.customer_name, qs.customer_phone, COALESCE(lc.next_follow_up, lc.next_contact_date) AS due_on, lc.lead_status
      FROM quote_sessions qs JOIN lead_crm lc ON lc.session_id=qs.session_id
      WHERE COALESCE(lc.next_follow_up, lc.next_contact_date) IS NOT NULL AND COALESCE(lc.next_follow_up, lc.next_contact_date) != ''
        AND substr(COALESCE(lc.next_follow_up, lc.next_contact_date),1,10) <= ? AND lc.lead_status NOT IN ('Booked','Lost','Not Interested')
      ORDER BY due_on LIMIT 8`, ymd),
    all(env2, `SELECT m.id, m.label, m.due_date, m.amount, m.booking_id, b.title, c.name AS client_name,
        (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid,
        (SELECT COALESCE(SUM(x.amount),0) FROM payment_milestones x WHERE x.booking_id=m.booking_id AND (x.sort_order < m.sort_order OR (x.sort_order = m.sort_order AND x.rowid < m.rowid))) AS before_amt
      FROM payment_milestones m JOIN bookings b ON b.id=m.booking_id JOIN clients c ON c.id=b.client_id
      WHERE m.due_date IS NOT NULL AND m.due_date <= ? AND b.status!='cancelled' ORDER BY m.due_date LIMIT 50`, in7),
    all(env2, `SELECT d.id, d.title, d.due_date, d.booking_id, b.title AS booking_title FROM deliverables d JOIN bookings b ON b.id=d.booking_id
      WHERE d.status!='delivered' AND d.due_date IS NOT NULL AND d.due_date <= ? ORDER BY d.due_date LIMIT 8`, in7),
    all(env2, `SELECT at, action, entity, entity_id FROM audit_log ORDER BY id DESC LIMIT 8`),
    one(env2, `SELECT COUNT(*) AS total, SUM(CASE WHEN date(first_seen_at) >= date('now','-7 days') THEN 1 ELSE 0 END) AS new7 FROM quote_sessions`)
  ]);
  const safe = /* @__PURE__ */ __name((p, d, label) => p.catch((e) => {
    console.error("overview " + label, e);
    return d;
  }), "safe");
  const [rng, series, costMix, outstanding, evMonths, leadsDaily, hotLeads, eventDays, dvStats] = await Promise.all([
    safe(one(env2, `SELECT
        (SELECT COUNT(*) FROM quote_sessions WHERE substr(first_seen_at,1,10) >= ?) AS leads,
        (SELECT COUNT(*) FROM crm_quotes WHERE sent_at IS NOT NULL AND substr(sent_at,1,10) >= ?) AS quotes_sent,
        (SELECT COUNT(*) FROM bookings WHERE status!='cancelled' AND booked_on >= ?) AS booked_n,
        (SELECT COALESCE(SUM(agreed_total),0) FROM bookings WHERE status!='cancelled' AND booked_on >= ?) AS booked_v,
        (SELECT COALESCE(SUM(amount),0) FROM payments WHERE received_on >= ?) AS received,
        (SELECT COUNT(*) FROM invoices WHERE issued_on >= ? AND status!='void') AS invoices_n`, since, since, since, since, since, since), {}, "range"),
    safe((async () => {
      const [y0, m0] = ymd.split("-").map(Number);
      const keys = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(Date.UTC(y0, m0 - 1 - i, 1));
        keys.push(d.toISOString().slice(0, 7));
      }
      const from = keys[0] + "-01";
      const bk2 = await all(env2, `SELECT substr(booked_on,1,7) AS m, SUM(agreed_total) AS v FROM bookings WHERE status!='cancelled' AND booked_on >= ? GROUP BY substr(booked_on,1,7)`, from);
      const pm2 = await all(env2, `SELECT substr(received_on,1,7) AS m, SUM(amount) AS v FROM payments WHERE received_on >= ? GROUP BY substr(received_on,1,7)`, from);
      return keys.map((k) => ({ month: k, booked: bk2.find((x) => x.m === k)?.v || 0, received: pm2.find((x) => x.m === k)?.v || 0 }));
    })(), [], "series"),
    safe(all(env2, `SELECT k.component, SUM(COALESCE(k.actual_amount,k.planned_amount)) AS total FROM booking_costs k JOIN bookings b ON b.id=k.booking_id WHERE b.status!='cancelled' GROUP BY k.component HAVING total>0 ORDER BY total DESC`), [], "costmix"),
    safe(all(env2, `SELECT b.id, c.name AS client_name, b.agreed_total AS total, (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid FROM bookings b JOIN clients c ON c.id=b.client_id WHERE b.status!='cancelled' ORDER BY (b.agreed_total - (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id)) DESC LIMIT 6`), [], "outstanding"),
    safe(all(env2, `SELECT substr(e.event_date,1,7) AS month, COUNT(*) AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id WHERE e.event_date >= ? AND e.status!='cancelled' AND b.status!='cancelled' GROUP BY substr(e.event_date,1,7) ORDER BY month LIMIT 6`, ymd), [], "events"),
    safe(all(env2, `SELECT substr(first_seen_at,1,10) AS d, COUNT(*) AS n FROM quote_sessions WHERE substr(first_seen_at,1,10) >= ? GROUP BY substr(first_seen_at,1,10)`, addDays(ymd, -13)), [], "leadsdaily"),
    safe((async () => {
      const q = /* @__PURE__ */ __name((cols) => `SELECT qs.session_id, qs.customer_name, qs.customer_phone, qs.last_activity_at, COALESCE(lc.lead_status,'New') AS lead_status, lc.last_contacted_date${cols} AS interest_cols,
        (SELECT CAST(json_extract(q.quote_json,'$.total') AS REAL) FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS value,
        (SELECT q.event_date FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS event_date
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id WHERE COALESCE(lc.lead_status,'New') NOT IN ('Booked','Not Interested') ORDER BY qs.last_activity_at DESC LIMIT 300`, "q");
      try {
        return await all(env2, q(", lc.interest, lc.interest_note").replace(" AS interest_cols", ""));
      } catch (e) {
        if (!/interest/i.test(String(e && e.message))) throw e;
        return await all(env2, q("").replace(" AS interest_cols", ""));
      }
    })(), [], "hot"),
    safe(all(env2, `SELECT e.event_date AS d, COUNT(*) AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id WHERE e.event_date >= ? AND e.event_date <= ? AND e.status!='cancelled' AND b.status!='cancelled' GROUP BY e.event_date`, ymd, addDays(ymd, 83)), [], "eventdays"),
    safe(one(env2, `SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN d.status='delivered' THEN 1 ELSE 0 END),0) AS done FROM deliverables d JOIN bookings b ON b.id=d.booking_id WHERE b.status!='cancelled'`), { total: 0, done: 0 }, "dv")
  ]);
  const booked = bk.reduce((s, b) => s + b.agreed_total, 0), received = bk.reduce((s, b) => s + b.paid, 0), cost = bk.reduce((s, b) => s + b.cost, 0);
  const dueMilestones = overdue.map((m) => {
    const leftover = Math.max(0, m.paid - m.before_amt);
    const due = Math.max(0, m.amount - leftover);
    return { id: m.id, label: m.label, due_date: m.due_date, amount: m.amount, due, booking_id: m.booking_id, title: m.title, client_name: m.client_name, overdue: m.due_date < ymd };
  }).filter((m) => m.due > 0);
  const upcoming30 = upcoming.filter((e) => e.event_date <= in30).length;
  return ok({
    today: ymd,
    kpis: {
      bookings: bk.length,
      booked_value: booked,
      received,
      pending: Math.max(0, booked - received),
      cost,
      profit: booked - cost,
      margin: booked ? Math.round((booked - cost) / booked * 100) : 0,
      received_this_month: pays?.total || 0,
      leads_total: leadCounts?.total || 0,
      leads_new_7d: leadCounts?.new7 || 0,
      events_30d: upcoming30
    },
    range: { key: range, leads: 0, quotes_sent: 0, booked_n: 0, booked_v: 0, received: 0, invoices_n: 0, ...rng },
    series,
    cost_mix: costMix,
    leads_daily: leadsDaily,
    hot_leads: hotLeads,
    event_days: eventDays,
    dv_stats: dvStats || { total: 0, done: 0 },
    outstanding: outstanding.filter((o) => o.total - o.paid > 0),
    events_by_month: evMonths,
    pipeline: leadsByStatus,
    upcoming,
    months,
    followups,
    due_milestones: dueMilestones,
    deliverables_due: dvDue,
    recent
  });
}
async function ensureDeliverables(env2, bookingId) {
  const b = await one(env2, `SELECT final_quote_id FROM bookings WHERE id=?`, bookingId);
  if (!b) return { added: 0 };
  const quotes = await all(env2, `SELECT lines_json FROM crm_quotes WHERE booking_id=? AND status='accepted' ORDER BY created_at`, bookingId);
  const lines = [], seen = /* @__PURE__ */ new Set();
  for (const q of quotes) {
    const pl = parse(q.lines_json, {});
    for (const l of Array.isArray(pl) ? pl : pl.lines || []) {
      const k = l.key + "|" + l.name;
      if (!seen.has(k)) {
        seen.add(k);
        lines.push(l);
      }
    }
  }
  if (!lines.length) {
    const fq = b.final_quote_id ? await one(env2, `SELECT lines_json FROM crm_quotes WHERE id=?`, b.final_quote_id) : null;
    const pl = parse(fq?.lines_json, {});
    lines.push(...Array.isArray(pl) ? pl : pl.lines || []);
  }
  const evs = await all(env2, `SELECT id, event_key, title, status FROM booking_events WHERE booking_id=?`, bookingId);
  const have = await all(env2, `SELECT event_id, title FROM deliverables WHERE booking_id=?`, bookingId);
  const has2 = new Set(have.map((d) => (d.event_id || "") + "|" + String(d.title).toLowerCase()));
  const st = [];
  const guessKey = /* @__PURE__ */ __name((e) => {
    const k = String(e.event_key || "").toLowerCase(), t = String(e.title || "").toLowerCase();
    if (["prewedding", "engagement", "reception", "pellikuthuru", "pellikoduku", "vratham", "haldi", "wedding", "mehandi", "sangeeth"].includes(k)) return k;
    if (/pre[\s-]?wedding/.test(t)) return "prewedding";
    for (const [re, key] of [[/engagement/, "engagement"], [/reception/, "reception"], [/pellikuthuru/, "pellikuthuru"], [/pellikoduku/, "pellikoduku"], [/vratham/, "vratham"], [/haldi/, "haldi"], [/mehandi|mehendi/, "mehandi"], [/sangeet/, "sangeeth"], [/wedding/, "wedding"]]) if (re.test(t)) return key;
    return "";
  }, "guessKey");
  const add = /* @__PURE__ */ __name((ev, l) => {
    for (const [kind, title2] of deliverablesForLine(l)) {
      const k = (ev?.id || "") + "|" + title2.toLowerCase();
      if (has2.has(k)) continue;
      has2.add(k);
      st.push(env2.DB.prepare(`INSERT INTO deliverables (id, booking_id, kind, title, status, event_id, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?)`).bind(uid(), bookingId, kind, title2, ev?.id || null, nowText2()));
    }
  }, "add");
  for (const ev of evs) {
    if (ev.status === "cancelled") continue;
    const line = lines.find((l) => l.key !== "albums" && (l.key && ev.event_key === l.key || String(ev.title).toLowerCase() === String(l.name || "").toLowerCase()));
    const key = guessKey(ev);
    if (!line && !key) continue;
    add(ev, line ? { ...line, key: line.key || key } : { key, name: ev.title });
  }
  for (const l of lines) if (l.key === "albums") add(null, l);
  if (st.length) await env2.DB.batch(st);
  return { added: st.length };
}
async function applyWebsiteQuote(env2, bookingId, { wqId = "", sessionId = "", mode = "replace" } = {}) {
  const b = await one(env2, `SELECT * FROM bookings WHERE id=?`, bookingId);
  if (!b) return fail(404, "booking_not_found");
  const client = await one(env2, `SELECT * FROM clients WHERE id=?`, b.client_id);
  const sid = sessionId || client?.source_session_id;
  const wq = wqId ? await one(env2, `SELECT id, session_id, event_date, quote_json FROM quotes WHERE id=?`, wqId) : sid ? await one(env2, `SELECT id, session_id, event_date, quote_json FROM quotes WHERE session_id=? ORDER BY updated_at DESC LIMIT 1`, sid) : null;
  if (!wq) return fail(404, "quote_not_found", "No website quotation found for this lead.");
  const lines = (parse(wq.quote_json, {}).lines || []).map((l) => ({ key: l.key || "", name: l.name, services: l.services || [], amount: int(l.amount) })).filter((l) => l.name);
  if (!lines.length) return fail(400, "no_lines", "That website quotation has no lines.");
  const r = await (await createQuote(env2, { client_id: b.client_id, lines })).json();
  if (!r.success) return json2(400, r);
  const qid = r.id, eventDate = isoDate(wq.event_date), total = lines.reduce((n, l) => n + l.amount, 0);
  await run(env2, `UPDATE crm_quotes SET source_quote_id=?, event_date=? WHERE id=?`, wq.id, eventDate, qid);
  if (mode === "new") {
    const nb = await bookFromQuote(env2, qid, {});
    return ok({ booking_id: nb.booking_id, mode });
  }
  const evs = await all(env2, `SELECT id, event_key, title, status FROM booking_events WHERE booking_id=?`, bookingId);
  const evLines = lines.filter((l) => l.key !== "albums");
  const wedIdx = Math.max(0, evLines.findIndex((l) => l.key === "wedding"));
  const same = /* @__PURE__ */ __name((e, l) => l.key && e.event_key === l.key || String(e.title || "").toLowerCase() === String(l.name || "").toLowerCase(), "same");
  const st = [], used = /* @__PURE__ */ new Set();
  let order = evs.length;
  evLines.forEach((l, i) => {
    const e = evs.find((x) => same(x, l));
    if (e) {
      used.add(e.id);
      if (e.status === "cancelled") st.push(env2.DB.prepare(`UPDATE booking_events SET status='planned' WHERE id=?`).bind(e.id));
      if (i === wedIdx && eventDate) st.push(env2.DB.prepare(`UPDATE booking_events SET event_date=COALESCE(event_date, ?) WHERE id=?`).bind(eventDate, e.id));
    } else st.push(env2.DB.prepare(`INSERT INTO booking_events (id, booking_id, event_key, title, event_date, city, status, sort_order) VALUES (?, ?, ?, ?, ?, ?, 'planned', ?)`).bind(uid(), bookingId, l.key || "", text(l.name, 160), i === wedIdx ? eventDate : null, client?.city || "", order++));
  });
  let newTotal = total;
  if (mode === "replace") {
    evs.filter((e) => !used.has(e.id) && e.status !== "cancelled").forEach((e) => st.push(env2.DB.prepare(`UPDATE booking_events SET status='cancelled' WHERE id=?`).bind(e.id)));
    if (b.final_quote_id) st.push(env2.DB.prepare(`UPDATE crm_quotes SET status='superseded', updated_at=? WHERE id=? AND id!=?`).bind(nowText2(), b.final_quote_id, qid));
    st.push(env2.DB.prepare(`UPDATE bookings SET final_quote_id=?, agreed_total=?, discount_total=0, updated_at=? WHERE id=?`).bind(qid, total, nowText2(), bookingId));
  } else {
    newTotal = int(b.agreed_total) + total;
    st.push(env2.DB.prepare(`UPDATE bookings SET agreed_total=?, updated_at=? WHERE id=?`).bind(newTotal, nowText2(), bookingId));
  }
  st.push(env2.DB.prepare(`UPDATE crm_quotes SET booking_id=?, status='accepted', updated_at=? WHERE id=?`).bind(bookingId, nowText2(), qid));
  [client?.source_session_id, wq.session_id].filter(Boolean).forEach((sess) => {
    st.push(env2.DB.prepare(`INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES (?, 'New')`).bind(sess));
    st.push(env2.DB.prepare(`UPDATE lead_crm SET lead_status='Booked', booking_value=?, client_id=?, updated_at=? WHERE session_id=?`).bind(newTotal, b.client_id, nowText2(), sess));
  });
  await env2.DB.batch(st);
  await rebalanceMilestones(env2, bookingId, newTotal);
  await ensureDeliverables(env2, bookingId);
  await audit(env2, "apply_website_quote", "booking", bookingId, { mode, total: newTotal });
  return ok({ booking_id: bookingId, mode, total: newTotal });
}
async function bookFromSession(env2, sessionId, { quoteId = "", title: title2 = "", mode = "", bookingId = "" } = {}) {
  const client = await ensureClientForSession(env2, sessionId);
  if (!client) return { error: "lead_not_found", status: 404 };
  const live = await one(env2, `SELECT id FROM bookings WHERE client_id=? AND status!='cancelled' ORDER BY created_at DESC LIMIT 1`, client.id);
  if (live) return { booking_id: live.id, existing: true };
  const ph = String(client.phone || "").replace(/\D/g, "").slice(-10);
  if (ph.length === 10 && !mode) {
    const others = await all(env2, `SELECT b.id, b.title, b.agreed_total, b.booked_on FROM bookings b JOIN clients c ON c.id=b.client_id
      WHERE b.status!='cancelled' AND c.id!=? AND substr(replace(replace(replace(c.phone,' ',''),'-',''),'+',''), -10)=? ORDER BY b.created_at DESC`, client.id, ph);
    if (others.length) return { choice: true, existing: others.map((o) => ({ id: o.id, title: o.title, total: o.agreed_total, booked_on: o.booked_on })) };
  }
  if ((mode === "add" || mode === "replace") && bookingId) {
    const r = await (await applyWebsiteQuote(env2, bookingId, { sessionId, mode })).json();
    return r.success ? { booking_id: bookingId, mode } : { error: r.code || "apply_failed", body: r };
  }
  let qid = quoteId;
  if (!qid) {
    const existing = await one(env2, `SELECT id FROM crm_quotes WHERE client_id=? AND booking_id IS NULL AND status IN ('draft','sent') ORDER BY version DESC LIMIT 1`, client.id);
    if (existing) qid = existing.id;
    else {
      const r = await (await createQuote(env2, { client_id: client.id })).json();
      if (!r.success) return { error: r.code || "quote_failed", body: r };
      qid = r.id;
    }
  }
  return bookFromQuote(env2, qid, { title: title2 });
}
async function handle({ request, env: env2, params }) {
  if (!env2.DB) return fail(503, "d1_not_configured");
  const seg = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean);
  const m = request.method;
  let body = {};
  if (["POST", "PATCH", "PUT"].includes(m)) {
    try {
      body = await request.json();
    } catch {
      body = {};
    }
  }
  const [a, id, b, cid] = seg;
  try {
    if (a === "overview" && m === "GET") return overview(env2, new URL(request.url).searchParams.get("range") || "all");
    if (a === "settings") {
      if (m === "GET") return ok({ settings: await getSettings(env2) });
      if (m === "PUT" || m === "PATCH") {
        const entries = Object.entries({ upi_id: text(body.upi_id, 120), bank_details: text(body.bank_details, 600), payment_note: text(body.payment_note, 400) });
        await env2.DB.batch(entries.map(([k, v]) => env2.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`).bind(k, v, nowText2())));
        return ok({ settings: await getSettings(env2) });
      }
    }
    if (a === "bin") {
      try {
        if (!id && m === "GET") return ok({ items: await all(env2, `SELECT id, kind, label, sub, item_count, deleted_at FROM recycle_bin ORDER BY deleted_at DESC, rowid DESC LIMIT 1000`) });
        const ids = (id && id !== "restore" && id !== "purge" ? [id] : Array.isArray(body.ids) ? body.ids : []).map((x) => text(x, 60)).filter(Boolean).slice(0, 500);
        if (id === "restore" && m === "POST") {
          let n = 0;
          for (const x of ids) if (await restoreBin(env2, x)) n++;
          await audit(env2, "restore_bin", "bin", "", { n });
          return ok({ restored: n });
        }
        if (id === "purge" && m === "POST" || id && id !== "purge" && id !== "restore" && m === "DELETE") {
          if (!ids.length) return fail(400, "nothing_selected");
          await env2.DB.batch(ids.map((x) => env2.DB.prepare(`DELETE FROM recycle_bin WHERE id=?`).bind(x)));
          await audit(env2, "purge_bin", "bin", "", { n: ids.length });
          return ok({ deleted: ids.length });
        }
      } catch (e) {
        if (/no such table/i.test(String(e.message))) return fail(500, "bin_not_ready", "Recycle bin is not set up yet. Run: npx wrangler d1 migrations apply kartheek-quotes --remote");
        throw e;
      }
    }
    if (a === "deliverables" && m === "GET") {
      const bks = await all(env2, `SELECT b.id, b.title, b.event_type, b.status, c.name AS client_name, c.partner_name, c.phone FROM bookings b JOIN clients c ON c.id=b.client_id WHERE b.status!='cancelled' ORDER BY b.created_at DESC`);
      const evs = await all(env2, `SELECT id, booking_id, title, event_date, venue, city FROM booking_events WHERE status!='cancelled' ORDER BY event_date, sort_order`);
      const dvs = await all(env2, `SELECT * FROM deliverables ORDER BY due_date IS NULL, due_date, created_at`);
      return ok({ bookings: bks.map((b2) => ({ ...b2, events: evs.filter((e) => e.booking_id === b2.id), deliverables: dvs.filter((d) => d.booking_id === b2.id) })) });
    }
    if (a === "bookings") {
      if (!id) {
        if (m === "GET") return listBookings(env2);
        if (m === "POST") {
          const r = await bookFromSession(env2, text(body.session_id, 80), { quoteId: text(body.quote_id, 60), title: text(body.title, 160), mode: text(body.mode, 10), bookingId: text(body.booking_id, 60) });
          return r.error ? r.body ? json2(400, r.body) : fail(r.status || 400, r.error) : ok(r);
        }
      } else if (!b) {
        if (m === "GET") {
          const d = await bookingDetail(env2, id);
          return d ? ok(d) : fail(404, "booking_not_found");
        }
        if (m === "PATCH") {
          const f = {};
          if (body.title !== void 0) f.title = text(body.title, 160);
          if (body.event_type !== void 0) f.event_type = text(body.event_type, 60);
          if (["booked", "in_progress", "completed", "cancelled"].includes(body.status)) f.status = body.status;
          if (body.notes !== void 0) f.notes = text(body.notes, 2e3);
          if (body.agreed_total !== void 0) f.agreed_total = Math.max(0, int(body.agreed_total));
          if (body.discount_total !== void 0) f.discount_total = Math.max(0, int(body.discount_total));
          const keys = Object.keys(f);
          if (!keys.length) return fail(400, "no_valid_fields");
          keys.push("updated_at");
          f.updated_at = nowText2();
          await run(env2, `UPDATE bookings SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`, ...keys.map((k) => f[k]), id);
          if (f.agreed_total !== void 0) await rebalanceMilestones(env2, id, f.agreed_total);
          return ok();
        }
        if (m === "DELETE") {
          const bk = await one(env2, `SELECT client_id FROM bookings WHERE id=?`, id);
          if (!bk) return fail(404, "booking_not_found");
          const st = ["booking_events", "booking_costs", "payment_milestones", "payments", "deliverables", "invoices", "crm_quotes"].map((t) => env2.DB.prepare(`DELETE FROM ${t} WHERE booking_id=?`).bind(id));
          st.push(env2.DB.prepare(`DELETE FROM crm_notes WHERE entity_type='booking' AND entity_id=?`).bind(id), env2.DB.prepare(`DELETE FROM bookings WHERE id=?`).bind(id));
          await env2.DB.batch(st);
          await audit(env2, "delete_booking", "booking", id, {});
          return ok();
        }
      } else if (b === "remind" && m === "POST") return sendReminder(env2, id, body);
      else if (b === "apply-quote" && m === "POST") return applyWebsiteQuote(env2, id, { wqId: text(body.quote_id, 80), mode: ["replace", "add", "new"].includes(body.mode) ? body.mode : "replace" });
      else if (b === "standard-deliverables" && m === "POST") {
        const r = await ensureDeliverables(env2, id);
        await audit(env2, "standard_deliverables", "booking", id, r);
        return ok(r);
      } else if (b === "term-sheet" && m === "GET") {
        const t = await termSheetBytes(env2, id);
        return t ? pdfResponse(t.bytes, t.filename) : fail(404, "booking_not_found");
      } else if (b === "term-sheet" && m === "POST") return sendTermSheet(env2, id, body);
      else if (b === "standard-schedule" && m === "POST") return applyStandardSchedule(env2, id);
      else if (b === "drive-link" && m === "POST") return sendDriveLink(env2, id, body);
      else if (b === "notes" && m === "POST") {
        const t = text(body.body, 2e3);
        if (!t) return fail(400, "empty_note");
        const nid = uid();
        await run(env2, `INSERT INTO crm_notes (id, entity_type, entity_id, body) VALUES (?, 'booking', ?, ?)`, nid, id, t);
        return ok({ id: nid });
      } else if (COLLECTIONS[b]) return childCrud(env2, id, b, m, cid, body);
    }
    if (a === "clients" && id) {
      if (m === "GET") {
        const c = await one(env2, `SELECT * FROM clients WHERE id=?`, id);
        return c ? ok({ client: c }) : fail(404, "client_not_found");
      }
      if (m === "PATCH") {
        const f = {};
        for (const [k, max] of [["name", 120], ["partner_name", 120], ["phone", 30], ["city", 160], ["notes", 2e3]]) if (body[k] !== void 0) f[k] = text(body[k], max);
        if (body.email !== void 0) {
          const e = text(body.email, 254).toLowerCase();
          if (e && !isValidEmail(e)) return fail(400, "invalid_email", "Enter a valid email address.");
          f.email = e || null;
        }
        const keys = Object.keys(f);
        if (!keys.length) return fail(400, "no_valid_fields");
        keys.push("updated_at");
        f.updated_at = nowText2();
        await run(env2, `UPDATE clients SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`, ...keys.map((k) => f[k]), id);
        return ok();
      }
      if (m === "DELETE") {
        const withLead = new URL(request.url).searchParams.get("lead") !== "0";
        const r = await binClient(env2, id, { withLead });
        if (!r) return fail(404, "client_not_found");
        await audit(env2, "bin_client", "client", id, { ...r.counts, withLead });
        return ok();
      }
    }
    if (a === "leads" && id && b === "client" && m === "POST") {
      const c = await ensureClientForSession(env2, id);
      return c ? ok({ client_id: c.id }) : fail(404, "lead_not_found");
    }
    if (a === "quotes") {
      if (!id) {
        if (m === "GET") {
          const u = new URL(request.url), cl = u.searchParams.get("client_id"), sid = u.searchParams.get("session_id");
          const rows = await all(env2, `SELECT q.id, q.client_id, q.booking_id, q.version, q.status, q.event_date, q.subtotal, q.discount_amount, q.total, q.sent_at, q.created_at, c.name AS client_name
            FROM crm_quotes q LEFT JOIN clients c ON c.id=q.client_id WHERE (? IS NULL OR q.client_id=?) AND (? IS NULL OR q.session_id=?) ORDER BY q.created_at DESC LIMIT 500`, cl, cl, sid, sid);
          return ok({ quotes: rows });
        }
        if (m === "POST") return createQuote(env2, body);
      } else if (!b) {
        if (m === "GET") {
          const q = await getQuote(env2, id);
          return q ? ok({ quote: q }) : fail(404, "quote_not_found");
        }
        if (m === "PATCH") return patchQuote(env2, id, body);
        if (m === "DELETE") {
          const q = await one(env2, `SELECT q.id, q.total, q.version, q.booking_id, q.status, c.name FROM crm_quotes q LEFT JOIN clients c ON c.id=q.client_id WHERE q.id=?`, id);
          if (!q) return fail(404, "quote_not_found");
          if (q.booking_id) {
            const bk = await one(env2, `SELECT final_quote_id FROM bookings WHERE id=?`, q.booking_id);
            if (bk && bk.final_quote_id === id) return fail(409, "quote_in_use", "This is the accepted quotation for a booking, so it can't be deleted. Delete the booking (or accept a newer version) first.");
          }
          await binSimple(env2, "quotation", "crm_quotes", id, `${q.name || "Client"} \xB7 quotation v${q.version}`, "\u20B9" + Math.round(q.total).toLocaleString("en-IN"));
          await audit(env2, "delete_quote", "quote", id, { version: q.version });
          return ok();
        }
      } else if (b === "send" && m === "POST") return sendQuote(env2, id, body);
      else if (b === "accept" && m === "POST") return ok(await bookFromQuote(env2, id, { title: text(body.title, 160) }));
      else if (b === "pdf" && m === "GET") {
        const q = await getQuote(env2, id);
        if (!q) return fail(404, "quote_not_found");
        return pdfResponse(await quotePdfBytes(env2, q), `Quotation_${safeName(q.client?.name)}_${dmy(istParts().ymd)}.pdf`);
      }
    }
    if (a === "invoices") {
      if (!id) {
        if (m === "GET") {
          const rows = await all(env2, `SELECT id, number, booking_id, issued_on, due_date, billed_name, billed_email, invoice_amount, total_amount, paid_amount, amount_due, status, sent_at FROM invoices ORDER BY issued_on DESC, number DESC LIMIT 1000`);
          return ok({ invoices: rows });
        }
        if (m === "POST") return createInvoice(env2, body);
      } else if (!b) {
        if (m === "GET") {
          const inv = await one(env2, `SELECT * FROM invoices WHERE id=?`, id);
          return inv ? ok({ invoice: inv }) : fail(404, "invoice_not_found");
        }
        if (m === "PATCH") return patchInvoice(env2, id, body);
        if (m === "DELETE") {
          const inv = await one(env2, `SELECT number, billed_name, invoice_amount FROM invoices WHERE id=?`, id);
          if (!inv) return fail(404, "invoice_not_found");
          await binSimple(env2, "invoice", "invoices", id, "Invoice #" + inv.number, `${inv.billed_name} \xB7 \u20B9${Math.round(inv.invoice_amount).toLocaleString("en-IN")}`);
          await audit(env2, "bin_invoice", "invoice", id, {});
          return ok();
        }
      } else if (b === "send" && m === "POST") return sendInvoice(env2, id, body);
      else if (b === "pdf" && m === "GET") {
        const inv = await one(env2, `SELECT * FROM invoices WHERE id=?`, id);
        if (!inv) return fail(404, "invoice_not_found");
        return pdfResponse(await invoicePdfBytes(env2, inv), `Invoice_${inv.number}.pdf`);
      }
    }
    if (a === "push") {
      if (id === "key" && m === "GET") return ok({ key: env2.VAPID_PUBLIC_KEY || null, configured: !!(env2.VAPID_PUBLIC_KEY && env2.VAPID_PRIVATE_KEY) });
      if (id === "subscribe" && m === "POST") {
        const ep = text(body.endpoint, 700), k = body.keys || {};
        if (!/^https:\/\//.test(ep) || !k.p256dh || !k.auth) return fail(400, "bad_subscription");
        await env2.DB.prepare(`INSERT INTO push_subscriptions (id, endpoint, p256dh, auth, label, created_at, fail_count) VALUES (?, ?, ?, ?, ?, ?, 0)
          ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, label=excluded.label, fail_count=0`).bind(uid(), ep, text(k.p256dh, 200), text(k.auth, 100), text(body.label, 80), nowText2()).run();
        return ok({});
      }
      if (id === "unsubscribe" && m === "POST") {
        await env2.DB.prepare(`DELETE FROM push_subscriptions WHERE endpoint=?`).bind(text(body.endpoint, 700)).run();
        return ok({});
      }
      if (id === "devices" && m === "GET") return ok({ devices: await all(env2, `SELECT id, endpoint, label, created_at, last_ok_at, fail_count FROM push_subscriptions ORDER BY created_at DESC`) });
      if (id === "test" && m === "POST") {
        const r = await notify(env2, { kind: "test", title: "Test notification", body: "Notifications are working on this phone.", url: "/crm/#/overview", force: true, urgency: "high" });
        return ok(r);
      }
      if (id === "run-reminders" && m === "POST") return ok({ results: await runReminders(env2, /* @__PURE__ */ new Date(), true) });
    }
    if (a === "notifications") {
      if (!id && m === "GET") {
        const rows = await all(env2, `SELECT id, kind, title, body, url, created_at, read_at FROM notifications ORDER BY created_at DESC, rowid DESC LIMIT 60`);
        const unread = await one(env2, `SELECT COUNT(*) AS n FROM notifications WHERE read_at IS NULL`);
        return ok({ notifications: rows, unread: unread?.n || 0 });
      }
      if (id === "read-all" && m === "POST") {
        await run(env2, `UPDATE notifications SET read_at=? WHERE read_at IS NULL`, nowText2());
        return ok({});
      }
      if (id && b === "read" && m === "POST") {
        await run(env2, `UPDATE notifications SET read_at=COALESCE(read_at, ?) WHERE id=?`, nowText2(), id);
        return ok({});
      }
    }
    if (a === "notify-prefs") {
      if (m === "GET") return ok({ prefs: await getPrefs(env2) });
      if (m === "PUT" || m === "PATCH") return ok({ prefs: await setPrefs(env2, body) });
    }
    if (a === "emails" && m === "GET") return ok({ emails: await all(env2, `SELECT id, to_email, kind, subject, status, error, created_at FROM email_log ORDER BY id DESC LIMIT 200`) });
    return fail(404, "not_found");
  } catch (e) {
    if (e && e.code && !String(e.code).startsWith("SQLITE")) return fail(e.status || 400, e.code, e.message);
    console.error("CRM API error", e);
    return fail(500, "server_error", "Something went wrong. Please try again.");
  }
}
var import_pdf, json2, fail, ok, all, one, run, parse, safeName, dmy, pdfResponse, ENUM, D, T, I, IN, URLV, COLLECTIONS;
var init_crm_api = __esm({
  "_lib/crm-api.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_crm_core();
    init_email();
    init_emailTemplates();
    init_term_sheet();
    import_pdf = __toESM(require_pdf());
    init_notify();
    json2 = /* @__PURE__ */ __name((status, data) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store, private" } }), "json");
    fail = /* @__PURE__ */ __name((status, code, message) => json2(status, { success: false, code, message: message || code }), "fail");
    ok = /* @__PURE__ */ __name((data = {}) => json2(200, { success: true, ...data }), "ok");
    all = /* @__PURE__ */ __name(async (env2, sql, ...b) => (await env2.DB.prepare(sql).bind(...b).all()).results || [], "all");
    one = /* @__PURE__ */ __name((env2, sql, ...b) => env2.DB.prepare(sql).bind(...b).first(), "one");
    run = /* @__PURE__ */ __name((env2, sql, ...b) => env2.DB.prepare(sql).bind(...b).run(), "run");
    parse = /* @__PURE__ */ __name((s, d) => {
      try {
        return JSON.parse(s);
      } catch {
        return d;
      }
    }, "parse");
    __name(toBase64, "toBase64");
    safeName = /* @__PURE__ */ __name((s) => String(s || "client").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "client", "safeName");
    dmy = /* @__PURE__ */ __name((ymd) => ymd ? ymd.split("-").reverse().join("-") : "", "dmy");
    pdfResponse = /* @__PURE__ */ __name((bytes, filename) => new Response(bytes, { status: 200, headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store, private"
    } }), "pdfResponse");
    ENUM = /* @__PURE__ */ __name((...v) => (x) => v.includes(String(x)) ? String(x) : void 0, "ENUM");
    D = /* @__PURE__ */ __name((x) => x === "" || x === null ? null : isoDate(x) || void 0, "D");
    T = /* @__PURE__ */ __name((n) => (x) => text(x, n), "T");
    I = /* @__PURE__ */ __name((x) => x === "" || x === null ? 0 : int(x), "I");
    IN = /* @__PURE__ */ __name((x) => x === "" || x === null ? null : int(x), "IN");
    URLV = /* @__PURE__ */ __name((x) => {
      const s = text(x, 500);
      if (!s) return null;
      return /^https?:\/\/\S+$/i.test(s) ? s : void 0;
    }, "URLV");
    COLLECTIONS = {
      events: { table: "booking_events", order: "sort_order, event_date", fields: {
        title: T(160),
        event_key: T(60),
        event_date: D,
        start_time: T(20),
        venue: T(200),
        city: T(120),
        team_notes: T(1e3),
        status: ENUM("planned", "done", "cancelled"),
        sort_order: I
      }, required: ["title"] },
      costs: { table: "booking_costs", order: "rowid", fields: {
        component: ENUM("albums", "primary_team", "secondary_team", "travelling", "live", "led_screens", "editing", "other"),
        label: T(160),
        planned_amount: I,
        actual_amount: IN,
        paid_amount: I,
        payee: T(160),
        paid_on: D,
        notes: T(500),
        event_id: T(60)
      }, required: ["component"] },
      milestones: { table: "payment_milestones", order: "sort_order, due_date", fields: { label: T(160), due_date: D, amount: I, sort_order: I, terms: T(500) }, required: ["label", "amount"] },
      payments: { table: "payments", order: "received_on, created_at", fields: {
        received_on: D,
        amount: I,
        mode: T(40),
        reference: T(120),
        note: T(500),
        milestone_id: T(60),
        invoice_id: T(60)
      }, required: ["received_on", "amount"] },
      deliverables: { table: "deliverables", order: "due_date, created_at", fields: {
        kind: T(40),
        title: T(160),
        status: ENUM("pending", "in_progress", "ready", "delivered"),
        due_date: D,
        delivered_on: D,
        link_url: URLV,
        assignee: T(80),
        notes: T(500),
        event_id: T(60)
      }, required: ["title"] }
    };
    __name(cleanFields, "cleanFields");
    __name(childCrud, "childCrud");
    __name(listBookings, "listBookings");
    __name(ensureCostRows, "ensureCostRows");
    __name(bookingDetail, "bookingDetail");
    __name(deliverablesForLine, "deliverablesForLine");
    __name(bookFromQuote, "bookFromQuote");
    __name(rebalanceAround, "rebalanceAround");
    __name(rebalanceMilestones, "rebalanceMilestones");
    __name(ensureClientForSession, "ensureClientForSession");
    __name(createQuote, "createQuote");
    __name(getQuote, "getQuote");
    __name(patchQuote, "patchQuote");
    __name(quoteForPdf, "quoteForPdf");
    __name(quotePdfBytes, "quotePdfBytes");
    __name(mail, "mail");
    __name(sendQuote, "sendQuote");
    __name(createInvoice, "createInvoice");
    __name(invoicePdfBytes, "invoicePdfBytes");
    __name(patchInvoice, "patchInvoice");
    __name(sendInvoice, "sendInvoice");
    __name(termSheetBytes, "termSheetBytes");
    __name(sendTermSheet, "sendTermSheet");
    __name(applyStandardSchedule, "applyStandardSchedule");
    __name(sendReminder, "sendReminder");
    __name(sendDriveLink, "sendDriveLink");
    __name(overview, "overview");
    __name(ensureDeliverables, "ensureDeliverables");
    __name(applyWebsiteQuote, "applyWebsiteQuote");
    __name(bookFromSession, "bookFromSession");
    __name(handle, "handle");
  }
});

// api/crm/leads.js
async function onRequestGet({ request, env: env2 }) {
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
  const size = Math.min(100, Math.max(1, parseInt(url.searchParams.get("size") || "25")));
  const q = url.searchParams.get("q") || "";
  const status = url.searchParams.get("status") || "";
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const sort = url.searchParams.get("sort") || "quotation_created";
  const order = url.searchParams.get("order") || "DESC";
  const offset = (page - 1) * size;
  try {
    const conditions = [];
    const params = [];
    if (q) {
      conditions.push(`(
        qs.customer_name LIKE ? OR
        qs.customer_phone LIKE ? OR
        qs.customer_email LIKE ? OR
        qs.event_location LIKE ? OR
        qs.session_id LIKE ?
      )`);
      const searchTerm = `%${q}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }
    if (status) {
      conditions.push(`lc.lead_status = ?`);
      params.push(status);
    }
    if (from) {
      conditions.push(`qs.first_seen_at >= ?`);
      params.push(from + " 00:00:00");
    }
    if (to) {
      conditions.push(`qs.first_seen_at <= ?`);
      params.push(to + " 23:59:59");
    }
    const whereClause = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
    const countQuery = `SELECT COUNT(*) as total FROM quote_sessions qs
      LEFT JOIN lead_crm lc ON qs.session_id = lc.session_id
      ${whereClause}`;
    const totalResult = await env2.DB.prepare(countQuery).bind(...params).first();
    const total = totalResult?.total || 0;
    const dataQuery = `SELECT
      qs.session_id, qs.customer_name, qs.customer_phone, qs.customer_email, qs.event_location,
      qs.first_seen_at as quotation_created, qs.last_activity_at,
      qs.quote_count, qs.build_count, qs.download_count, qs.inactivity_count,
      qs.quote_ids_json,
      lc.lead_status, lc.next_follow_up, lc.next_contact_date, lc.last_contacted_date,
      lc.follow_up_count, lc.follow_up_notes, lc.booking_value, lc.lost_reason,
      (SELECT CAST(json_extract(q.quote_json, '$.total') AS REAL) FROM quotes q WHERE q.session_id = qs.session_id ORDER BY q.updated_at DESC LIMIT 1) as latest_quotation_value,
      (SELECT q.event_date FROM quotes q WHERE q.session_id = qs.session_id ORDER BY q.updated_at DESC LIMIT 1) as event_date
    FROM quote_sessions qs
    LEFT JOIN lead_crm lc ON qs.session_id = lc.session_id
    ${whereClause}
    ORDER BY ${sort === "quotation_created" ? "qs.first_seen_at" : sort} ${order}
    LIMIT ? OFFSET ?`;
    params.push(size, offset);
    const results = await env2.DB.prepare(dataQuery).bind(...params).all();
    return json(200, {
      success: true,
      leads: results.results || [],
      total,
      page,
      size,
      totalPages: Math.ceil(total / size)
    });
  } catch (error3) {
    console.error("Leads GET error:", error3);
    return json(500, { success: false, code: "leads_failed" });
  }
}
async function onRequestPatch({ request, env: env2, params }) {
  const sessionId = params.sessionId;
  if (!sessionId) return json(400, { success: false, code: "missing_session_id" });
  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { success: false, code: "invalid_json" });
  }
  const allowedFields = [
    "lead_status",
    "next_follow_up",
    "next_contact_date",
    "last_contacted_date",
    "follow_up_count",
    "follow_up_notes",
    "booking_value",
    "lost_reason",
    "client_id",
    "interest",
    "interest_note"
  ];
  if ("interest" in body) {
    const v = body.interest;
    if (v === "" || v == null) body.interest = null;
    else if (!["Hot", "Warm", "Cold"].includes(v)) return json(400, { success: false, code: "bad_interest" });
  }
  if (typeof body.interest_note === "string") body.interest_note = body.interest_note.slice(0, 200);
  const updates = [];
  const values = [];
  for (const [key, value] of Object.entries(body)) {
    if (allowedFields.includes(key) && value !== void 0) {
      updates.push(`${key} = ?`);
      values.push(value);
    }
  }
  if (!updates.length) return json(400, { success: false, code: "no_valid_fields" });
  updates.push("updated_at = ?");
  values.push((/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, ""));
  values.push(sessionId);
  try {
    await env2.DB.prepare(`INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES (?, 'New')`).bind(sessionId).run();
    await env2.DB.prepare(`UPDATE lead_crm SET ${updates.join(", ")} WHERE session_id = ?`).bind(...values).run();
    await recordAudit(env2, "owner", "update_lead", "lead", sessionId, { fields: Object.keys(body) });
    let booking_id = null, choice = null;
    if (body.lead_status === "Booked") {
      try {
        const r = await bookFromSession(env2, sessionId);
        booking_id = r.booking_id || null;
        if (r.choice) choice = r;
        if (r.error) console.error("auto-book failed:", r.error);
      } catch (e) {
        console.error("auto-book failed:", e);
      }
    }
    return json(200, { success: true, booking_id, ...choice ? { choice: true, existing: choice.existing } : {} });
  } catch (error3) {
    console.error("Leads PATCH error:", error3);
    const missing = /no such column|interest/i.test(String(error3 && error3.message));
    return json(500, { success: false, code: missing && body.interest !== void 0 ? "migration_needed" : "update_failed", message: missing ? "Apply database migration 0012 (npx.cmd wrangler d1 migrations apply kartheek-quotes --remote)" : void 0 });
  }
}
async function onRequestDelete({ request, env: env2, params }) {
  const sessionId = params.sessionId;
  if (!sessionId) return json(400, { success: false, code: "missing_session_id" });
  try {
    const counts = await Promise.all([
      env2.DB.prepare(`SELECT COUNT(*) as c FROM quotes WHERE session_id = ?`).bind(sessionId).first(),
      env2.DB.prepare(`SELECT COUNT(*) as c FROM quote_revisions WHERE quote_id IN (SELECT id FROM quotes WHERE session_id = ?)`).bind(sessionId).first(),
      env2.DB.prepare(`SELECT COUNT(*) as c FROM quote_session_events WHERE session_id = ?`).bind(sessionId).first(),
      env2.DB.prepare(`SELECT COUNT(*) as c FROM lead_crm WHERE session_id = ?`).bind(sessionId).first()
    ]);
    const binId = await binLead(env2, sessionId);
    await recordAudit(env2, "owner", "delete_lead", "lead", sessionId, {
      quotesDeleted: counts[0]?.c || 0,
      revisionsDeleted: counts[1]?.c || 0,
      eventsDeleted: counts[2]?.c || 0,
      leadCrmDeleted: counts[3]?.c || 0,
      binId
    });
    return json(200, { success: true });
  } catch (error3) {
    console.error("Leads DELETE error:", error3);
    return json(500, { success: false, code: error3.code || "delete_failed", message: error3.message });
  }
}
var init_leads = __esm({
  "api/crm/leads.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_db();
    init_crm_core();
    init_crm_api();
    __name(onRequestGet, "onRequestGet");
    __name(onRequestPatch, "onRequestPatch");
    __name(onRequestDelete, "onRequestDelete");
  }
});

// api/crm/leads/[sessionId].js
var init_sessionId = __esm({
  "api/crm/leads/[sessionId].js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_leads();
  }
});

// _lib/auth.js
function getConfig(env2) {
  return {
    OTP_PEPPER: env2.OTP_PEPPER || "DEV_OTP_PEPPER_CHANGE_IN_PRODUCTION",
    ADMIN_EMAILS: (env2.CRM_ADMIN_EMAILS || "kartheekphotography.kp@gmail.com").split(",").map((e) => e.trim().toLowerCase()),
    SESSION_COOKIE: "crm_session",
    SESSION_DAYS: 30,
    OTP_TTL_MIN: 10,
    MAX_OTP_ATTEMPTS: 5
  };
}
async function sha256hex(str) {
  const bytes = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomToken(bytes = 32) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomCode() {
  return String(Math.floor(1e5 + Math.random() * 9e5));
}
async function hashIp(ip) {
  return await sha256hex("ip:" + ip);
}
async function hashOtp(code, email, pepper) {
  return await sha256hex(code + email + pepper);
}
async function hashSessionToken(token) {
  return await sha256hex("sess:" + token);
}
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() || "unknown";
}
function isAllowedEmail(email, adminEmails) {
  return adminEmails.includes(email.toLowerCase().trim());
}
function nowText3() {
  return (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}
function addDaysText(days) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}
function addMinutesText(minutes) {
  const d = /* @__PURE__ */ new Date();
  d.setMinutes(d.getMinutes() + minutes);
  return d.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}
var init_auth = __esm({
  "_lib/auth.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    __name(getConfig, "getConfig");
    __name(sha256hex, "sha256hex");
    __name(randomToken, "randomToken");
    __name(randomCode, "randomCode");
    __name(hashIp, "hashIp");
    __name(hashOtp, "hashOtp");
    __name(hashSessionToken, "hashSessionToken");
    __name(constantTimeEqual, "constantTimeEqual");
    __name(getClientIp, "getClientIp");
    __name(isAllowedEmail, "isAllowedEmail");
    __name(nowText3, "nowText");
    __name(addDaysText, "addDaysText");
    __name(addMinutesText, "addMinutesText");
  }
});

// api/auth/logout.js
async function onRequestPost({ request, env: env2 }) {
  const config2 = getConfig(env2);
  const cookieHeader = request.headers.get("Cookie") || "";
  const match2 = cookieHeader.match(new RegExp(`${config2.SESSION_COOKIE}=([^;]+)`));
  const sessionToken = match2 ? match2[1] : null;
  if (sessionToken) {
    const sessionHash = await hashSessionToken(sessionToken);
    await env2.DB.prepare(`UPDATE auth_sessions SET revoked_at=? WHERE id=?`).bind(nowText3(), sessionHash).run();
  }
  const cookie = `${config2.SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
  const ipHash = await hashIp(getClientIp(request));
  await recordAudit(env2, "owner", "logout", "auth", null, { ip: ipHash });
  return json(200, { success: true }, { headers: { "Set-Cookie": cookie } });
}
var init_logout = __esm({
  "api/auth/logout.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_auth();
    init_db();
    __name(onRequestPost, "onRequestPost");
  }
});

// api/auth/me.js
async function onRequestGet2({ request, env: env2 }) {
  const config2 = getConfig(env2);
  const cookieHeader = request.headers.get("Cookie") || "";
  const match2 = cookieHeader.match(new RegExp(`${config2.SESSION_COOKIE}=([^;]+)`));
  const sessionToken = match2 ? match2[1] : null;
  if (!sessionToken) {
    return json(401, { success: false, code: "no_session" });
  }
  const sessionHash = await hashSessionToken(sessionToken);
  const session = await env2.DB.prepare(
    `SELECT id, email, created_at, last_seen_at, expires_at, revoked_at
     FROM auth_sessions WHERE id=?`
  ).bind(sessionHash).first();
  if (!session || session.revoked_at || (/* @__PURE__ */ new Date(session.expires_at.replace(" ", "T") + "Z")).getTime() <= Date.now()) {
    return json(401, { success: false, code: "session_expired" });
  }
  const now = nowText3();
  await env2.DB.prepare(`UPDATE auth_sessions SET last_seen_at=? WHERE id=?`).bind(now, sessionHash).run();
  return json(200, { success: true, email: session.email });
}
var init_me = __esm({
  "api/auth/me.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_auth();
    init_db();
    __name(onRequestGet2, "onRequestGet");
  }
});

// api/auth/request-otp.js
async function onRequestPost2({ request, env: env2 }) {
  const config2 = getConfig(env2);
  const ip = getClientIp(request);
  const ipHash = await hashIp(ip);
  const ipRate = await checkRateLimit(env2, `req:ip:${ipHash}`, 10, 60 * 60 * 1e3);
  if (!ipRate.allowed) {
    return json(429, { success: false, code: "rate_limited", message: "Too many requests, try again later." });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { success: false, code: "invalid_json" });
  }
  const email = String(body.email || "").trim().toLowerCase();
  const genericResponse = { success: true, message: "If this email is allowed, a code has been sent." };
  if (!isAllowedEmail(email, config2.ADMIN_EMAILS)) {
    await recordAudit(env2, "system", "login_send", "auth", null, { email: "denied", ip: ipHash });
    return json(200, genericResponse);
  }
  const emailHash = await hashIp(email);
  const emailRate = await checkRateLimit(env2, `req:email:${emailHash}`, 3, 15 * 60 * 1e3);
  if (!emailRate.allowed) {
    await recordAudit(env2, email, "login_send", "auth", null, { rateLimited: true, ip: ipHash });
    return json(200, genericResponse);
  }
  const recent = await env2.DB.prepare(
    `SELECT created_at FROM auth_otps WHERE email=? ORDER BY created_at DESC LIMIT 1`
  ).bind(email).first();
  if (recent && (/* @__PURE__ */ new Date(recent.created_at.replace(" ", "T") + "Z")).getTime() > Date.now() - 60 * 1e3) {
    await recordAudit(env2, email, "login_send", "auth", null, { tooSoon: true, ip: ipHash });
    return json(200, genericResponse);
  }
  const code = randomCode();
  const codeHash = await hashOtp(code, email, config2.OTP_PEPPER);
  const expiresAt = addMinutesText(config2.OTP_TTL_MIN);
  const createdAt = nowText3();
  await env2.DB.prepare(
    `INSERT INTO auth_otps (email, code_hash, created_at, expires_at, attempts, ip_hash)
     VALUES (?, ?, ?, ?, 0, ?)`
  ).bind(email, codeHash, createdAt, expiresAt, ipHash).run();
  try {
    const { subject, html, text: text2 } = await Promise.resolve().then(() => (init_emailTemplates(), emailTemplates_exports)).then((m) => m.otpEmail(code));
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env2.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "Kartheek Photography <enquiries@kartheekphotography.com>", to: [email], subject, html, text: text2 })
    });
  } catch (e) {
    console.error("OTP email send failed:", e);
  }
  await recordAudit(env2, email, "login_send", "auth", null, { ip: ipHash });
  return json(200, genericResponse);
}
var init_request_otp = __esm({
  "api/auth/request-otp.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_auth();
    init_db();
    __name(onRequestPost2, "onRequestPost");
  }
});

// api/auth/verify-otp.js
async function onRequestPost3({ request, env: env2 }) {
  const config2 = getConfig(env2);
  const ip = getClientIp(request);
  const ipHash = await hashIp(ip);
  const ipRate = await checkRateLimit(env2, `enter:ip:${ipHash}`, 10, 60 * 60 * 1e3);
  if (!ipRate.allowed) {
    return json(429, { success: false, code: "rate_limited", message: "Too many attempts. Try again in an hour." });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { success: false, code: "invalid_json" });
  }
  const email = String(body.email || "").trim().toLowerCase();
  const code = String(body.code || "").trim();
  if (!isAllowedEmail(email, config2.ADMIN_EMAILS)) {
    await recordAudit(env2, "system", "login_verify", "auth", null, { email: "denied", ip: ipHash });
    return json(401, { success: false, code: "invalid_credentials" });
  }
  if (!/^\d{6}$/.test(code)) {
    await recordAudit(env2, email, "login_verify", "auth", null, { invalidFormat: true, ip: ipHash });
    return json(400, { success: false, code: "invalid_code", message: "Please enter a 6-digit code." });
  }
  const row = await env2.DB.prepare(
    `SELECT id, code_hash, attempts, expires_at FROM auth_otps
     WHERE email=? AND used_at IS NULL AND expires_at > datetime('now')
     ORDER BY created_at DESC LIMIT 1`
  ).bind(email).first();
  if (!row) {
    await recordAudit(env2, email, "login_verify", "auth", null, { noValidCode: true, ip: ipHash });
    return json(401, { success: false, code: "invalid_credentials" });
  }
  if (row.attempts >= config2.MAX_OTP_ATTEMPTS) {
    await env2.DB.prepare(`UPDATE auth_otps SET used_at=? WHERE id=?`).bind(nowText3(), row.id).run();
    await recordAudit(env2, email, "login_verify", "auth", null, { maxAttempts: true, ip: ipHash });
    return json(401, { success: false, code: "invalid_credentials" });
  }
  await env2.DB.prepare(`UPDATE auth_otps SET attempts=attempts+1 WHERE id=?`).bind(row.id).run();
  const providedHash = await hashOtp(code, email, config2.OTP_PEPPER);
  if (!constantTimeEqual(row.code_hash, providedHash)) {
    await recordAudit(env2, email, "login_verify", "auth", null, { wrongCode: true, attempts: row.attempts + 1, ip: ipHash });
    return json(401, { success: false, code: "invalid_credentials" });
  }
  await env2.DB.prepare(`UPDATE auth_otps SET used_at=? WHERE id=?`).bind(nowText3(), row.id).run();
  const sessionToken = randomToken(32);
  const sessionHash = await hashSessionToken(sessionToken);
  const expiresAt = addDaysText(config2.SESSION_DAYS);
  const sessionId = sessionHash;
  await env2.DB.prepare(
    `INSERT INTO auth_sessions (id, email, created_at, last_seen_at, expires_at, ip_hash, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).bind(sessionId, email, nowText3(), nowText3(), expiresAt, ipHash, request.headers.get("User-Agent") || "").run();
  const cookie = `${config2.SESSION_COOKIE}=${sessionToken}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${config2.SESSION_DAYS * 24 * 60 * 60}`;
  await recordAudit(env2, email, "login_verify", "auth", null, { success: true, sessionId, ip: ipHash });
  return json(200, { success: true, message: "Login successful" }, {
    headers: { "Set-Cookie": cookie }
  });
}
var init_verify_otp = __esm({
  "api/auth/verify-otp.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_auth();
    init_db();
    __name(onRequestPost3, "onRequestPost");
  }
});

// api/crm/dashboard.js
async function onRequestGet3({ request, env: env2 }) {
  const url = new URL(request.url);
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  try {
    let dateFilter = "";
    const params = [];
    if (from && to) {
      dateFilter = "AND created_at BETWEEN ? AND ?";
      params.push(from + " 00:00:00", to + " 23:59:59");
    } else if (from) {
      dateFilter = "AND created_at >= ?";
      params.push(from + " 00:00:00");
    } else if (to) {
      dateFilter = "AND created_at <= ?";
      params.push(to + " 23:59:59");
    }
    const [
      newLeadsToday,
      quotesCreatedToday,
      quotedValueToday,
      bookedLeadsToday,
      bookingValueToday,
      revenueMonth,
      cashReceivedMonth,
      profitMonth,
      marginMonth,
      pendingPayments,
      overduePayments,
      upcomingEvents,
      followupsDue,
      pipeline,
      conversion,
      revenueChart
    ] = await Promise.all([
      // New leads today
      env2.DB.prepare(`SELECT COUNT(*) as count FROM quote_sessions
        WHERE date(first_seen_at) = date('now')`).first(),
      // Quotes created today
      env2.DB.prepare(`SELECT COUNT(*) as count FROM quotes
        WHERE date(created_at) = date('now')`).first(),
      // Quoted value today
      env2.DB.prepare(`SELECT SUM(CAST(json_extract(quote_json, '$.total') AS INTEGER)) as total FROM quotes
        WHERE date(created_at) = date('now')`).first(),
      // Booked leads today (from leads with Lead Status = Booked and first_seen_at today)
      env2.DB.prepare(`SELECT COUNT(*) as count FROM lead_crm lc
        JOIN quote_sessions qs ON lc.session_id = qs.session_id
        WHERE lc.lead_status = 'Booked' AND date(qs.first_seen_at) = date('now')`).first(),
      // Booking value today
      env2.DB.prepare(`SELECT SUM(lc.booking_value) as total FROM lead_crm lc
        JOIN quote_sessions qs ON lc.session_id = qs.session_id
        WHERE lc.lead_status = 'Booked' AND date(qs.first_seen_at) = date('now')`).first(),
      // Revenue this month (invoices paid)
      env2.DB.prepare(`SELECT SUM(paid_amount) as total FROM invoices
        WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now')`).first(),
      // Cash received this month (payments)
      env2.DB.prepare(`SELECT SUM(amount) as total FROM payments
        WHERE strftime('%Y-%m', received_on) = strftime('%Y-%m', 'now')`).first(),
      // Profit this month (revenue - costs)
      env2.DB.prepare(`SELECT
        (SELECT SUM(paid_amount) FROM invoices WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now')) -
        (SELECT SUM(actual_amount) FROM booking_costs WHERE paid_on IS NOT NULL AND strftime('%Y-%m', paid_on) = strftime('%Y-%m', 'now'))
        as profit`).first(),
      // Margin this month
      env2.DB.prepare(`SELECT
        CASE
          WHEN (SELECT SUM(paid_amount) FROM invoices WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now')) > 0
          THEN ((SELECT SUM(paid_amount) FROM invoices WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now')) -
                (SELECT SUM(actual_amount) FROM booking_costs WHERE paid_on IS NOT NULL AND strftime('%Y-%m', paid_on) = strftime('%Y-%m', 'now'))) * 1.0 /
               (SELECT SUM(paid_amount) FROM invoices WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now'))
          ELSE 0
        END as margin`).first(),
      // Pending payments
      env2.DB.prepare(`SELECT SUM(pm.amount - COALESCE((SELECT SUM(amount) FROM payments WHERE milestone_id = pm.id), 0)) as total
        FROM payment_milestones pm
        JOIN bookings b ON pm.booking_id = b.id
        WHERE b.status IN ('booked', 'in_progress')
        AND pm.due_date <= date('now')
        AND pm.amount > COALESCE((SELECT SUM(amount) FROM payments WHERE milestone_id = pm.id), 0)`).first(),
      // Overdue payments
      env2.DB.prepare(`SELECT SUM(pm.amount - COALESCE((SELECT SUM(amount) FROM payments WHERE milestone_id = pm.id), 0)) as total
        FROM payment_milestones pm
        JOIN bookings b ON pm.booking_id = b.id
        WHERE b.status IN ('booked', 'in_progress')
        AND pm.due_date < date('now')
        AND pm.amount > COALESCE((SELECT SUM(amount) FROM payments WHERE milestone_id = pm.id), 0)`).first(),
      // Upcoming events (30 days)
      env2.DB.prepare(`SELECT COUNT(*) as count FROM booking_events
        WHERE event_date BETWEEN date('now') AND date('now', '+30 days')
        AND status = 'planned'`).first(),
      // Follow-ups due
      env2.DB.prepare(`SELECT COUNT(*) as count FROM lead_crm
        WHERE next_follow_up IS NOT NULL
        AND next_follow_up <= date('now')
        AND lead_status NOT IN ('Booked', 'Lost', 'Not Interested')`).first(),
      // Pipeline snapshot
      env2.DB.prepare(`SELECT lead_status, COUNT(*) as count FROM lead_crm GROUP BY lead_status`).all(),
      // Conversion rate
      env2.DB.prepare(`SELECT
        (SELECT COUNT(*) FROM quotes WHERE status = 'submitted') as total_quotes,
        (SELECT COUNT(*) FROM lead_crm WHERE lead_status = 'Booked') as booked_leads`).first(),
      // Revenue chart data (last 12 months)
      env2.DB.prepare(`SELECT strftime('%Y-%m', issued_on) as month,
        SUM(total_amount) as revenue,
        SUM(paid_amount) as cash,
        SUM(total_amount) - SUM(COALESCE((SELECT SUM(actual_amount) FROM booking_costs bc JOIN bookings bk ON bc.booking_id = bk.id WHERE bk.id = i.booking_id AND strftime('%Y-%m', bc.paid_on) = strftime('%Y-%m', i.issued_on)), 0)) as profit
        FROM invoices i
        WHERE status IN ('sent', 'paid') AND issued_on >= date('now', '-12 months')
        GROUP BY strftime('%Y-%m', issued_on)
        ORDER BY month`).all()
    ]);
    return json(200, {
      success: true,
      stats: {
        newLeadsToday: newLeadsToday?.count || 0,
        quotesCreatedToday: quotesCreatedToday?.count || 0,
        quotedValueToday: quotedValueToday?.total || 0,
        bookedLeadsToday: bookedLeadsToday?.count || 0,
        bookingValueToday: bookingValueToday?.total || 0,
        revenueMonth: revenueMonth?.total || 0,
        cashReceivedMonth: cashReceivedMonth?.total || 0,
        profitMonth: profitMonth?.profit || 0,
        marginMonth: marginMonth?.margin || 0,
        pendingPayments: pendingPayments?.total || 0,
        overduePayments: overduePayments?.total || 0,
        upcomingEvents: upcomingEvents?.count || 0,
        followupsDue: followupsDue?.count || 0
      },
      pipeline: Object.fromEntries((pipeline.results || []).map((r) => [r.lead_status, r.count])),
      conversion: {
        totalQuotes: conversion?.total_quotes || 0,
        booked: conversion?.booked_leads || 0,
        rate: conversion?.total_quotes ? conversion.booked_leads / conversion.total_quotes : 0
      },
      revenueChart: revenueChart.results || []
    });
  } catch (error3) {
    console.error("Dashboard error:", error3);
    return json(500, { success: false, code: "dashboard_failed", message: "Failed to load dashboard" });
  }
}
var init_dashboard = __esm({
  "api/crm/dashboard.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_db();
    __name(onRequestGet3, "onRequestGet");
  }
});

// api/crm/workspace.js
async function onRequestGet4({ env: env2 }) {
  try {
    const [sessions, quotes, events] = await Promise.all([
      env2.DB.prepare(LEADS_SQL).all().catch(async (e) => {
        if (!/interest/i.test(String(e && e.message))) throw e;
        return env2.DB.prepare(LEADS_SQL_NO_INTEREST).all();
      }),
      env2.DB.prepare(`SELECT id AS quote_id, session_id, customer_name, customer_phone,
        customer_email, event_location, event_date, comments, revision, status,
        created_at, updated_at, expires_at, quote_json FROM quotes
        ORDER BY updated_at DESC LIMIT 10000`).all(),
      env2.DB.prepare(`SELECT id, session_id, quote_id, event_type, revision, amount, created_at
        FROM quote_session_events
        ORDER BY created_at DESC LIMIT 20000`).all()
    ]);
    const quoteRows = (quotes.results || []).map((q) => {
      let parsed = {};
      try {
        parsed = JSON.parse(q.quote_json || "{}");
      } catch {
      }
      return {
        ...q,
        quote_total: Number(parsed.total) || 0,
        selected_services: Array.isArray(parsed.lines) ? parsed.lines.map((x) => x.name).filter(Boolean).join(", ") : ""
      };
    });
    return json(200, {
      success: true,
      generated_at: (/* @__PURE__ */ new Date()).toISOString(),
      leads: sessions.results || [],
      quotes: quoteRows,
      events: events.results || []
    });
  } catch (error3) {
    console.error("CRM workspace error:", error3);
    return json(500, { success: false, code: "workspace_failed" });
  }
}
var LEADS_SQL, LEADS_SQL_NO_INTEREST;
var init_workspace = __esm({
  "api/crm/workspace.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_db();
    LEADS_SQL = `SELECT
        qs.session_id, qs.customer_name, qs.customer_phone, qs.customer_email,
        qs.event_location, qs.first_seen_at, qs.last_activity_at,
        qs.quote_count, qs.build_count, qs.download_count, qs.inactivity_count,
        qs.quote_ids_json, lc.lead_status, lc.next_follow_up, lc.next_contact_date,
        lc.last_contacted_date, lc.follow_up_count, lc.follow_up_notes,
        lc.booking_value, lc.lost_reason, lc.client_id, lc.interest, lc.interest_note,
        (SELECT b.id FROM clients c JOIN bookings b ON b.client_id=c.id WHERE c.source_session_id=qs.session_id ORDER BY b.created_at DESC LIMIT 1) AS booking_id,
        (SELECT q.event_date FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS event_date,
        (SELECT CAST(json_extract(q.quote_json,'$.total') AS REAL) FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS latest_quotation_value,
        (SELECT q.status FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS latest_quotation_status,
        (SELECT q.comments FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS latest_comments,
        (SELECT COUNT(*) FROM quote_revisions qr JOIN quotes q ON q.id=qr.quote_id WHERE q.session_id=qs.session_id) AS version_count
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id
      ORDER BY qs.first_seen_at DESC LIMIT 5000`;
    LEADS_SQL_NO_INTEREST = LEADS_SQL.replace(", lc.interest, lc.interest_note", "");
    __name(onRequestGet4, "onRequestGet");
  }
});

// api/crm/[[path]].js
var onRequest;
var init_path = __esm({
  "api/crm/[[path]].js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_crm_api();
    onRequest = handle;
  }
});

// api/crm-sync.js
async function onRequestGet5({ request, env: env2 }) {
  if (!env2.DB) return json3(503, { success: false, code: "d1_not_configured" });
  if (!env2.CRM_SYNC_TOKEN) return json3(503, { success: false, code: "crm_sync_not_configured" });
  const authorization = request.headers.get("Authorization") || "";
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!supplied || supplied !== env2.CRM_SYNC_TOKEN) {
    return json3(401, { success: false, code: "unauthorized" });
  }
  try {
    const [sessions, quotes, events] = await Promise.all([
      env2.DB.prepare(`SELECT session_id, customer_name, customer_phone, customer_email, event_location,
          first_seen_at, last_activity_at, quote_count, build_count, download_count,
          inactivity_count, quote_ids_json, created_at, updated_at
        FROM quote_sessions
        ORDER BY last_activity_at DESC LIMIT 5000`).all(),
      env2.DB.prepare(`SELECT id, session_id, customer_name, customer_phone, customer_email, event_location,
          event_date, comments, revision, status, created_at, updated_at, expires_at, quote_json
        FROM quotes
        ORDER BY updated_at DESC LIMIT 10000`).all(),
      env2.DB.prepare(`SELECT id, session_id, quote_id, event_type, revision, amount, created_at
        FROM quote_session_events
        ORDER BY created_at DESC LIMIT 20000`).all()
    ]);
    const quoteRows = (quotes.results || []).map((row) => {
      let quote = {};
      try {
        quote = JSON.parse(row.quote_json || "{}");
      } catch {
      }
      return {
        quote_id: row.id,
        session_id: row.session_id || "",
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        customer_email: row.customer_email,
        event_location: row.event_location,
        event_date: row.event_date,
        comments: row.comments || "",
        revision: row.revision,
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
        expires_at: row.expires_at,
        quote_total: Number.isFinite(Number(quote.total)) ? Number(quote.total) : "",
        items: Array.isArray(quote.lines) ? quote.lines.map((line) => line.name).filter(Boolean).join(", ") : ""
      };
    });
    return json3(200, {
      success: true,
      generated_at: (/* @__PURE__ */ new Date()).toISOString(),
      retention_days: 999999,
      // effectively infinite now
      sessions: sessions.results || [],
      quotes: quoteRows,
      events: events.results || []
    });
  } catch (error3) {
    console.error("CRM export failed:", error3);
    return json3(500, { success: false, code: "crm_export_failed" });
  }
}
var json3;
var init_crm_sync = __esm({
  "api/crm-sync.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    json3 = /* @__PURE__ */ __name((status, data) => new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store, private" }
    }), "json");
    __name(onRequestGet5, "onRequestGet");
  }
});

// api/enquiry.js
async function onRequestPost4({ request, env: env2 }) {
  let activeClaim = null, activeClaimColumn = null, activeQuoteId = null;
  const headers = {
    "Content-Type": "application/json"
  };
  const response = /* @__PURE__ */ __name((status, data) => new Response(JSON.stringify(data), { status, headers }), "response");
  try {
    if (!env2.RESEND_API_KEY) {
      return response(500, {
        success: false,
        code: "no_api_key",
        message: "Email service is not configured."
      });
    }
    const formData = await request.formData();
    if (formData.get("bot-field")) {
      return response(200, { success: true });
    }
    const details = {};
    for (const [key, value] of formData.entries()) {
      if (["bot-field", "quote", "quotation", "email_type", "quote_id", "session_id", "revision"].includes(key) || value === "") continue;
      if (typeof value !== "string") continue;
      if (details[key]) {
        details[key] += ", " + value;
      } else {
        details[key] = value;
      }
    }
    const requiredFields = ["name", "city", "phone", "date", "email"];
    for (const field of requiredFields) {
      if (!details[field]) {
        return response(400, {
          success: false,
          message: `Please provide ${field}.`
        });
      }
    }
    const email = String(details.email || "").trim().toLowerCase();
    const EMAIL_RE = /^(?!\.)(?!.*\.\.)[a-z0-9._%+-]{1,64}(?<!\.)@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
    if (email.length > 254 || !EMAIL_RE.test(email)) {
      return response(400, {
        success: false,
        message: "Please enter a valid email address, for example name@gmail.com."
      });
    }
    if (!formData.has("consent")) {
      return response(400, {
        success: false,
        message: "Please agree to be contacted."
      });
    }
    let quote;
    try {
      quote = JSON.parse(formData.get("quote") || "");
      if (!Array.isArray(quote.lines) || !Number.isFinite(quote.total)) throw new Error("bad quote");
    } catch {
      return response(400, { success: false, message: "Quotation details are missing." });
    }
    const pdfFile = formData.get("quotation");
    if (!pdfFile || typeof pdfFile === "string" || !pdfFile.size) {
      return response(400, { success: false, message: "Quotation PDF is missing." });
    }
    if (pdfFile.size > 2 * 1024 * 1024) {
      return response(413, { success: false, message: "Quotation PDF is too large." });
    }
    const pdfBytes = new Uint8Array(await pdfFile.arrayBuffer());
    if (String.fromCharCode(...pdfBytes.slice(0, 5)) !== "%PDF-") {
      return response(400, { success: false, message: "Quotation PDF is invalid." });
    }
    let binary = "";
    for (let i = 0; i < pdfBytes.length; i += 32768) {
      binary += String.fromCharCode(...pdfBytes.subarray(i, i + 32768));
    }
    const pdfBase64 = btoa(binary);
    const fileName = (pdfFile.name || "Quotation.pdf").replace(/[^\w.\-]+/g, "_").slice(0, 120) || "Quotation.pdf";
    const escapeHtml2 = /* @__PURE__ */ __name((value) => String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]), "escapeHtml");
    const prettyLabel = /* @__PURE__ */ __name((key) => key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase()), "prettyLabel");
    const formatValue = /* @__PURE__ */ __name((key, value) => {
      const safe = escapeHtml2(value).replace(/\n/g, "<br>");
      if (/email/i.test(key)) {
        return `<a href="mailto:${safe}" style="color:#9a6b2f;text-decoration:none;">${safe}</a>`;
      }
      if (/phone|mobile|whatsapp/i.test(key)) {
        const tel = escapeHtml2(String(value).replace(/[^\d+]/g, ""));
        return `<a href="tel:${tel}" style="color:#9a6b2f;text-decoration:none;">${safe}</a>`;
      }
      return safe;
    }, "formatValue");
    const rows = Object.entries(details).filter(([key]) => key !== "consent").sort(([a], [b]) => {
      const order = ["name", "phone", "email", "city", "date", "comments"];
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    }).map(([key, value]) => `
        <tr>
          <td style="padding:14px 0;border-bottom:1px solid #eee6da;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9a8f80;">
            ${escapeHtml2(prettyLabel(key))}
          </td>
          <td style="padding:14px 0 14px 12px;border-bottom:1px solid #eee6da;vertical-align:top;font-size:15px;line-height:1.5;color:#2b2622;">
            ${formatValue(key, value)}
          </td>
        </tr>
      `).join("");
    const customerName = String(details.name || "").trim().replace(/\s+/g, " ");
    const safeName2 = escapeHtml2(customerName);
    const emailType = String(formData.get("email_type") || "first");
    if (!["first", "final"].includes(emailType)) {
      return response(400, { success: false, code: "invalid_email_type" });
    }
    const isFinal = emailType === "final";
    const quoteId = String(formData.get("quote_id") || "").trim();
    const sessionId = String(formData.get("session_id") || "").trim();
    const revision = Math.max(1, Number.parseInt(formData.get("revision") || "1", 10) || 1);
    if (quoteId && env2.DB) {
      const sentColumn = isFinal ? "second_email_sent_at" : "first_email_sent_at";
      const claimColumn = isFinal ? "second_email_claimed_at" : "first_email_claimed_at";
      const emailState = await env2.DB.prepare(
        `SELECT ${sentColumn} AS sent_at, status FROM quotes WHERE id=?`
      ).bind(quoteId).first();
      if (!emailState) return response(404, { success: false, code: "quote_not_found" });
      if (emailState.sent_at) return response(200, { success: true, alreadySent: true });
      if (isFinal && emailState.status !== "submitted") {
        return response(409, { success: false, code: "quote_not_submitted" });
      }
      const claim = (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
      const claimed = await env2.DB.prepare(
        `UPDATE quotes SET ${claimColumn}=? WHERE id=? AND ${sentColumn} IS NULL
          AND (${claimColumn} IS NULL OR ${claimColumn} <= datetime('now', '-5 minutes'))${isFinal ? " AND status='submitted'" : ""}`
      ).bind(claim, quoteId).run();
      if (!(claimed.meta?.changes > 0)) {
        return response(409, { success: false, code: "email_in_progress", message: "This notification is already being processed. Please retry shortly." });
      }
      activeClaim = claim;
      activeClaimColumn = claimColumn;
      activeQuoteId = quoteId;
    }
    const inr4 = /* @__PURE__ */ __name((n) => {
      const str = String(Math.abs(Math.round(Number(n) || 0)));
      const rest = str.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
      return (rest ? rest + "," : "") + str.slice(-3);
    }, "inr");
    const quoteRows = quote.lines.slice(0, 40).map((line) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #eee6da;vertical-align:top;font-size:15px;color:#2b2622;">
            ${escapeHtml2(line.name)}
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #eee6da;vertical-align:top;text-align:right;font-size:15px;color:#2b2622;white-space:nowrap;">
            &#8377; ${inr4(line.amount)}
          </td>
        </tr>`).join("");
    const installmentsLine = quote.installments ? `<p style="margin:10px 0 0;font-size:13px;color:#9a8f80;">Wedding payable in ${escapeHtml2(quote.installments)} installments.</p>` : "";
    const replyButton = email ? `
          <tr>
            <td align="center" style="padding:0 36px 36px;">
              <a href="mailto:${escapeHtml2(email)}?subject=${encodeURIComponent("Re: Your wedding photography enquiry")}"
                 style="display:inline-block;background:#c9a46a;color:#1f1b18;text-decoration:none;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;letter-spacing:.5px;padding:14px 32px;border-radius:999px;">
                Reply to ${safeName2}
              </a>
            </td>
          </tr>` : "";
    const emailHeading = isFinal ? "Final Quotation" : "New Quotation";
    const emailIntro = isFinal ? "The customer has explicitly submitted their latest quotation. The final PDF is attached." : "just built a quotation on your website. Their details and the quotation are below, and the PDF is attached.";
    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
</head>
<body style="margin:0;padding:0;background:#f4efe8;">
  <!-- Preheader (inbox preview text) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${safeName2} just built a quotation on your website.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe8;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0"
               style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Georgia,'Times New Roman',serif;">

          <!-- Header -->
          <tr>
            <td align="center" style="background:#1f1b18;padding:36px 24px 30px;">
              <div style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#c9a46a;">
                Kartheek Photography
              </div>
              <div style="width:40px;height:1px;background:#c9a46a;margin:16px auto;"></div>
              <div style="font-size:26px;line-height:1.3;color:#ffffff;">
                ${emailHeading}
              </div>
            </td>
          </tr>

          <!-- Intro -->
          <tr>
            <td style="padding:32px 36px 8px;font-family:Arial,sans-serif;">
              <p style="margin:0;font-size:15px;line-height:1.6;color:#5a524a;">
                ${isFinal ? `<strong style="color:#2b2622;">${safeName2}</strong> ${emailIntro}` : `<strong style="color:#2b2622;">${safeName2}</strong> ${emailIntro}`}
              </p>
              <p style="margin:14px 0 0;padding:12px 14px;background:#faf7f2;border-radius:8px;font-size:12px;line-height:1.8;color:#81766a;">
                <strong>Session reference:</strong> ${escapeHtml2(sessionId || "Unavailable")}<br>
                <strong>Quote reference:</strong> ${escapeHtml2(quoteId || "Unavailable")}<br>
                <strong>Revision:</strong> ${revision}
              </p>
            </td>
          </tr>

          <!-- Details -->
          <tr>
            <td style="padding:8px 36px 24px;font-family:Arial,sans-serif;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${rows}
              </table>
            </td>
          </tr>

          <!-- Quotation -->
          <tr>
            <td style="padding:0 36px 28px;font-family:Arial,sans-serif;">
              <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9a8f80;padding-bottom:6px;border-bottom:1px solid #eee6da;">Quotation (PDF attached)</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${quoteRows}</table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background:#faf7f2;border-radius:8px;">
                <tr>
                  <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9a6b2f;font-weight:bold;">Total</td>
                  <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2b2622;">&#8377;${inr4(quote.total)}</td>
                </tr>
              </table>
              ${installmentsLine}
            </td>
          </tr>

          ${replyButton}

          <!-- Footer -->
          <tr>
            <td align="center" style="background:#faf7f2;padding:20px 24px;font-family:Arial,sans-serif;font-size:12px;color:#9a8f80;">
              Sent from your website quotation builder &middot; kartheekphotography.com
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body></html>`;
    const emailPayload = {
      from: "Kartheek Photography <enquiries@kartheekphotography.com>",
      to: ["kartheekphotography.kp@gmail.com"],
      subject: `${isFinal ? "Quotation Submitted" : "New Quotation"} - ${customerName.replace(/[\r\n]+/g, " ")} - \u20B9${inr4(quote.total)}`,
      html: emailHtml,
      headers: {
        ...quoteId ? { "X-Quote-ID": quoteId } : {},
        ...sessionId ? { "X-Session-ID": sessionId } : {},
        "X-Quote-Revision": String(revision)
      },
      attachments: [{ filename: fileName, content: pdfBase64 }]
    };
    if (email) {
      emailPayload.reply_to = email;
    }
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env2.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(emailPayload)
    });
    const resendResult = await resendResponse.json();
    if (!resendResponse.ok) {
      console.error("Resend API error:", resendResult);
      if (activeClaim && activeClaimColumn && activeQuoteId && env2.DB) {
        await env2.DB.prepare(`UPDATE quotes SET ${activeClaimColumn}=NULL WHERE id=? AND ${activeClaimColumn}=?`).bind(activeQuoteId, activeClaim).run();
        activeClaim = null;
      }
      return response(502, {
        success: false,
        code: "resend_rejected",
        message: "Unable to send your enquiry. Please try again."
      });
    }
    if (quoteId && env2.DB && activeClaim) {
      const sentAt = (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
      if (isFinal) {
        await env2.DB.prepare(`UPDATE quotes SET second_email_sent_at=?, final_email_sent_at=?, second_email_claimed_at=NULL
          WHERE id=? AND second_email_claimed_at=? AND status='submitted' AND second_email_sent_at IS NULL`).bind(sentAt, sentAt, quoteId, activeClaim).run();
      } else {
        await env2.DB.prepare(`UPDATE quotes SET first_email_sent_at=?, first_email_claimed_at=NULL
          WHERE id=? AND first_email_claimed_at=? AND first_email_sent_at IS NULL`).bind(sentAt, quoteId, activeClaim).run();
      }
      activeClaim = null;
    }
    return response(200, {
      success: true,
      message: "Enquiry sent successfully.",
      emailId: resendResult.id || null
    });
  } catch (error3) {
    console.error("Enquiry function error:", error3);
    if (activeClaim && activeClaimColumn && activeQuoteId && env2.DB) {
      try {
        await env2.DB.prepare(`UPDATE quotes SET ${activeClaimColumn}=NULL WHERE id=? AND ${activeClaimColumn}=?`).bind(activeQuoteId, activeClaim).run();
      } catch (releaseError) {
        console.error("Could not release email claim:", releaseError);
      }
    }
    return response(500, {
      success: false,
      message: "Something went wrong. Please try again."
    });
  }
}
var init_enquiry = __esm({
  "api/enquiry.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    __name(onRequestPost4, "onRequestPost");
  }
});

// api/quote.js
async function hashToken(token) {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeJson(value, max = 5e4) {
  const s = JSON.stringify(value);
  if (!s || s.length > max) throw new Error("payload_too_large");
  return s;
}
function deadlineMs() {
  return Date.now() + 10 * 60 * 1e3;
}
function isValidEmail2(v) {
  const EMAIL_RE = /^(?!\.)(?!.*\.\.)[a-z0-9._%+-]{1,64}(?<!\.)@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
  v = String(v || "").trim().toLowerCase();
  return v.length <= 254 && EMAIL_RE.test(v);
}
async function onRequestPost5({ request, env: env2, waitUntil }) {
  const bg = /* @__PURE__ */ __name((p) => {
    try {
      const q = Promise.resolve(p).catch(() => {
      });
      waitUntil ? waitUntil(q) : null;
    } catch {
    }
  }, "bg");
  if (!env2.DB) return json4(503, { success: false, code: "d1_not_configured", message: "Quotation storage is not connected yet." });
  try {
    const body = await request.json();
    const action = body.action || "save";
    const client = body.client || {};
    const name = asText(client.name, 120);
    const phone = asText(client.phone, 30);
    const city = asText(client.city, 160);
    const email = asText(client.email, 254).toLowerCase();
    const eventDate = asText(body.eventDate, 30);
    const comments = asText(body.comments, 3e3);
    const sessionId = asText(body.sessionId, 80);
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(sessionId)) {
      return json4(400, { success: false, code: "invalid_session", message: "Session reference is missing. Please refresh and try again." });
    }
    if (!name || !phone || !city || !eventDate) {
      return json4(400, { success: false, code: "invalid_customer", message: "Please provide your name, contact number, location and event date." });
    }
    if (email && !isValidEmail2(email)) {
      return json4(400, { success: false, code: "invalid_email", message: "Please enter a valid email address, for example name@gmail.com." });
    }
    if (!body.selection || !body.quote || !Array.isArray(body.quote.lines) || !Number.isFinite(body.quote.total)) {
      return json4(400, { success: false, code: "invalid_quote", message: "Quotation details are incomplete." });
    }
    const selectionJson = safeJson(body.selection);
    const quoteJson = safeJson(body.quote);
    const now = (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
    if (action === "create") {
      const wasNew = !await env2.DB.prepare(`SELECT 1 AS x FROM quote_sessions WHERE session_id=?`).bind(sessionId).first();
      const id2 = crypto.randomUUID();
      const token2 = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const tokenHash2 = await hashToken(token2);
      await env2.DB.prepare(`INSERT INTO quotes
        (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, comments,
         selection_json, quote_json, revision, status, created_at, updated_at, expires_at, last_activity_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'generated', ?, ?, ?, ?)`).bind(id2, tokenHash2, sessionId, name, phone, email || null, city, eventDate, comments, selectionJson, quoteJson, now, now, FAR_FUTURE, now).run();
      await env2.DB.prepare(`INSERT INTO quote_revisions (quote_id, revision, selection_json, quote_json, created_at) VALUES (?, 1, ?, ?, ?)`).bind(id2, selectionJson, quoteJson, now).run();
      await env2.DB.prepare(`INSERT INTO quote_sessions
        (session_id, customer_name, customer_phone, customer_email, event_location, first_seen_at, last_activity_at,
         quote_count, build_count, quote_ids_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
        ON CONFLICT(session_id) DO UPDATE SET customer_name=excluded.customer_name,
          customer_phone=excluded.customer_phone, customer_email=excluded.customer_email, event_location=excluded.event_location,
          last_activity_at=excluded.last_activity_at, quote_count=quote_sessions.quote_count+1,
          build_count=quote_sessions.build_count+1,
          quote_ids_json=CASE WHEN EXISTS (SELECT 1 FROM json_each(quote_sessions.quote_ids_json) WHERE value=?)
            THEN quote_sessions.quote_ids_json ELSE json_insert(quote_sessions.quote_ids_json, '$[#]', ?) END,
          updated_at=excluded.updated_at`).bind(sessionId, name, phone, email || null, city, now, now, JSON.stringify([id2]), now, id2, id2).run();
      await env2.DB.prepare(`INSERT INTO quote_session_events (session_id, quote_id, event_type, revision, amount, created_at)
        VALUES (?, ?, 'build', 1, ?, ?)`).bind(sessionId, id2, Math.round(body.quote.total), now).run();
      bg(wasNew ? notifyNewLead(env2, { sessionId, name, phone, city, eventDate, total: body.quote.total }) : notifyBackOnline(env2, sessionId));
      return json4(200, { success: true, id: id2, token: token2, sessionId, revision: 1, status: "generated", inactivityDeadline: deadlineMs() });
    }
    if (!["save", "submit"].includes(action)) return json4(400, { success: false, code: "invalid_action" });
    const id = asText(body.id, 80), token = asText(body.token, 128);
    if (!id || !token) return json4(400, { success: false, code: "missing_access" });
    const tokenHash = await hashToken(token);
    const existing = await env2.DB.prepare(`SELECT id, access_token_hash, session_id, revision, status,
        customer_name, customer_phone, customer_email, event_location, event_date, comments,
        selection_json, quote_json, inactivity_email_sent_at
      FROM quotes WHERE id = ? AND expires_at > datetime('now')`).bind(id).first();
    if (!existing || existing.access_token_hash !== tokenHash) return json4(404, { success: false, code: "quote_not_found" });
    if (existing.session_id !== sessionId) return json4(409, { success: false, code: "session_mismatch", message: "This quotation belongs to a different browser session." });
    const changed = existing.customer_name !== name || existing.customer_phone !== phone || existing.customer_email !== (email || null) || existing.event_location !== city || existing.event_date !== eventDate || (existing.comments || "") !== comments || existing.selection_json !== selectionJson || existing.quote_json !== quoteJson;
    const status = action === "submit" ? "submitted" : existing.status;
    let revision = existing.revision;
    if (changed) {
      revision += 1;
      await env2.DB.prepare(`UPDATE quotes SET customer_name=?, customer_phone=?, customer_email=?, event_location=?, event_date=?, comments=?,
          selection_json=?, quote_json=?, revision=?, status=?, updated_at=?, last_activity_at=?,
          expires_at=?, inactivity_email_claimed_at=CASE WHEN inactivity_email_sent_at IS NULL THEN NULL ELSE inactivity_email_claimed_at END,
          second_email_claimed_at=CASE WHEN second_email_sent_at IS NULL THEN NULL ELSE second_email_claimed_at END
        WHERE id=?`).bind(name, phone, email || null, city, eventDate, comments, selectionJson, quoteJson, revision, status, now, now, FAR_FUTURE, id).run();
      await env2.DB.prepare(`INSERT INTO quote_revisions (quote_id, revision, selection_json, quote_json, created_at) VALUES (?, ?, ?, ?, ?)`).bind(id, revision, selectionJson, quoteJson, now).run();
    } else {
      await env2.DB.prepare(`UPDATE quotes SET status=?, updated_at=?, last_activity_at=?,
          expires_at=?, inactivity_email_claimed_at=CASE WHEN inactivity_email_sent_at IS NULL THEN NULL ELSE inactivity_email_claimed_at END,
          second_email_claimed_at=CASE WHEN second_email_sent_at IS NULL THEN NULL ELSE second_email_claimed_at END
        WHERE id=?`).bind(status, now, now, FAR_FUTURE, id).run();
    }
    await env2.DB.prepare(`UPDATE quote_sessions SET customer_name=?, customer_phone=?, customer_email=?, event_location=?,
        last_activity_at=?, build_count=build_count+?, download_count=download_count+?,
        updated_at=? WHERE session_id=?`).bind(name, phone, email || null, city, now, action === "save" ? 1 : 0, action === "submit" ? 1 : 0, now, sessionId).run();
    await env2.DB.prepare(`INSERT INTO quote_session_events (session_id, quote_id, event_type, revision, amount, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`).bind(sessionId, id, action === "submit" ? "download" : "build", revision, Math.round(body.quote.total), now).run();
    if (action === "submit") bg(notifySubmitted(env2, { sessionId, quoteId: id, revision, name, total: body.quote.total }));
    else bg(notifyBackOnline(env2, sessionId));
    return json4(200, {
      success: true,
      id,
      sessionId,
      revision,
      status,
      unchanged: !changed,
      inactivityDeadline: action === "submit" ? null : deadlineMs()
    });
  } catch (error3) {
    console.error("Quote storage error:", error3);
    return json4(500, { success: false, code: error3.message === "payload_too_large" ? "payload_too_large" : "storage_failed", message: "We couldn't save your quotation. Please try again." });
  }
}
var json4, asText, FAR_FUTURE;
var init_quote = __esm({
  "api/quote.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_notify();
    json4 = /* @__PURE__ */ __name((status, data) => new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    }), "json");
    asText = /* @__PURE__ */ __name((v, max = 2e3) => String(v ?? "").trim().slice(0, max), "asText");
    FAR_FUTURE = "9999-12-31 00:00:00";
    __name(hashToken, "hashToken");
    __name(safeJson, "safeJson");
    __name(deadlineMs, "deadlineMs");
    __name(isValidEmail2, "isValidEmail");
    __name(onRequestPost5, "onRequestPost");
  }
});

// api/quote-pdf.js
async function hashToken2(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function onRequestPut({ request, env: env2 }) {
  if (!env2.DB) return json5(503, { success: false, code: "d1_not_configured", message: "Quotation storage is not connected." });
  if (!env2.QUOTE_PDFS) return json5(503, { success: false, code: "pdf_storage_not_configured", message: "Quotation PDF storage is not connected yet." });
  try {
    const id = String(request.headers.get("X-Quote-ID") || "").trim();
    const token = String(request.headers.get("X-Quote-Token") || "").trim();
    if (!id || !token) return json5(400, { success: false, code: "missing_access" });
    const row = await env2.DB.prepare("SELECT access_token_hash FROM quotes WHERE id=? AND expires_at > datetime('now')").bind(id).first();
    if (!row || row.access_token_hash !== await hashToken2(token)) return json5(404, { success: false, code: "quote_not_found" });
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length < 5 || bytes.length > 2 * 1024 * 1024 || String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") {
      return json5(400, { success: false, code: "invalid_pdf", message: "The quotation PDF is invalid or too large." });
    }
    await env2.QUOTE_PDFS.put(`quotes/${id}.pdf`, bytes, {
      httpMetadata: { contentType: "application/pdf", cacheControl: "private, no-store" },
      customMetadata: { quoteId: id }
    });
    return json5(200, { success: true });
  } catch (error3) {
    console.error("Quote PDF storage error:", error3);
    return json5(500, { success: false, code: "pdf_storage_failed", message: "We couldn't save the latest quotation PDF. Please try again." });
  }
}
var json5;
var init_quote_pdf = __esm({
  "api/quote-pdf.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    json5 = /* @__PURE__ */ __name((status, data) => new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    }), "json");
    __name(hashToken2, "hashToken");
    __name(onRequestPut, "onRequestPut");
  }
});

// _middleware.js
function isBlockedPath(path) {
  if (/^\/src\/(logo|effects|qr)\//.test(path)) return false;
  return BLOCKED_PATHS.some((p) => path.startsWith(p));
}
function securityHeaders(headers, isCrmHost) {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isCrmHost) {
    headers.set("X-Robots-Tag", "noindex");
    headers.set("Cache-Control", "no-store, private");
  }
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://images.kartheekphotography.com https://i.ytimg.com; frame-src https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self' https://api.resend.com;"
  );
}
async function onRequest2(context2) {
  const { request, next, env: env2 } = context2;
  const config2 = getConfig(env2);
  const url = new URL(request.url);
  const host = url.hostname;
  const path = url.pathname;
  const isCrmHost = host === CRM_HOST;
  const isPublicHost = host === PUBLIC_HOST || host.endsWith(".pages.dev") || host.includes("kartheek-photography.pages.dev");
  if (isCrmHost && (path === "/" || path === "/crm")) {
    const redirectHeaders = new Headers();
    securityHeaders(redirectHeaders, true);
    redirectHeaders.set("Location", new URL(path === "/" ? "/crm/" : "/crm/", url).toString());
    return new Response(null, { status: 302, headers: redirectHeaders });
  }
  const response = await next();
  const headers = new Headers(response.headers);
  securityHeaders(headers, isCrmHost);
  if (isCrmHost && path.startsWith("/crm/img/")) headers.set("Cache-Control", "private, max-age=604800");
  if (isBlockedPath(path)) {
    return new Response("Not Found", { status: 404, headers });
  }
  if (isCrmHost) {
    const allowedPrefixes = ["/crm/", "/src/effects/", "/api/auth/", "/api/crm/", "/_static/", "/favicon", "/logo", "/assets/"];
    const isAllowed = allowedPrefixes.some((p) => path.startsWith(p)) || path === "/";
    if (!isAllowed) {
      return new Response("Not Found", { status: 404, headers });
    }
    if (path === "/" || path.startsWith("/crm") && !path.startsWith("/api/") && !path.includes(".")) {
    }
    if (path.startsWith("/api/crm/")) {
      const cookieHeader = request.headers.get("Cookie") || "";
      const match2 = cookieHeader.match(new RegExp(`${config2.SESSION_COOKIE}=([^;]+)`));
      const sessionToken = match2 ? match2[1] : null;
      if (!sessionToken) {
        return new Response(JSON.stringify({ success: false, code: "unauthenticated" }), {
          status: 401,
          headers: { ...Object.fromEntries(headers), "Content-Type": "application/json" }
        });
      }
      const sessionHash = await hashSessionToken(sessionToken);
      const session = await env2.DB.prepare(
        `SELECT id, email, expires_at, revoked_at FROM auth_sessions WHERE id=?`
      ).bind(sessionHash).first();
      if (!session || session.revoked_at || (/* @__PURE__ */ new Date(session.expires_at.replace(" ", "T") + "Z")).getTime() <= Date.now()) {
        return new Response(JSON.stringify({ success: false, code: "session_expired" }), {
          status: 401,
          headers: { ...Object.fromEntries(headers), "Content-Type": "application/json" }
        });
      }
      if (["POST", "PATCH", "PUT", "DELETE"].includes(request.method)) {
        const crmHeader = request.headers.get("X-CRM");
        const origin = request.headers.get("Origin");
        if (!crmHeader || origin !== `https://${CRM_HOST}`) {
          return new Response(JSON.stringify({ success: false, code: "csrf_failed" }), {
            status: 403,
            headers: { ...Object.fromEntries(headers), "Content-Type": "application/json" }
          });
        }
      }
    }
  }
  if (isPublicHost) {
    const blockedPrefixes = ["/crm", "/api/crm", "/api/auth"];
    if (blockedPrefixes.some((p) => path.startsWith(p))) {
      return new Response("Not Found", { status: 404, headers });
    }
  }
  return new Response(response.body, { status: response.status, headers });
}
var CRM_HOST, PUBLIC_HOST, BLOCKED_PATHS;
var init_middleware = __esm({
  "_middleware.js"() {
    init_functionsRoutes_0_37159439005661377();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
    init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
    init_performance2();
    init_auth();
    CRM_HOST = "crm.kartheekphotography.com";
    PUBLIC_HOST = "kartheekphotography.com";
    BLOCKED_PATHS = [
      "/migrations/",
      "/cleanup-worker.js",
      "/google-apps-script/",
      "/tests/",
      "/.wrangler/",
      "/wrangler.toml",
      "/wrangler.",
      "/README.md",
      "/src/"
    ];
    __name(isBlockedPath, "isBlockedPath");
    __name(securityHeaders, "securityHeaders");
    __name(onRequest2, "onRequest");
  }
});

// ../.wrangler/tmp/pages-UZJ1UV/functionsRoutes-0.37159439005661377.mjs
var routes;
var init_functionsRoutes_0_37159439005661377 = __esm({
  "../.wrangler/tmp/pages-UZJ1UV/functionsRoutes-0.37159439005661377.mjs"() {
    init_sessionId();
    init_sessionId();
    init_logout();
    init_me();
    init_request_otp();
    init_verify_otp();
    init_dashboard();
    init_leads();
    init_leads();
    init_leads();
    init_workspace();
    init_path();
    init_crm_sync();
    init_enquiry();
    init_quote();
    init_quote_pdf();
    init_middleware();
    routes = [
      {
        routePath: "/api/crm/leads/:sessionId",
        mountPath: "/api/crm/leads",
        method: "DELETE",
        middlewares: [],
        modules: [onRequestDelete]
      },
      {
        routePath: "/api/crm/leads/:sessionId",
        mountPath: "/api/crm/leads",
        method: "PATCH",
        middlewares: [],
        modules: [onRequestPatch]
      },
      {
        routePath: "/api/auth/logout",
        mountPath: "/api/auth",
        method: "POST",
        middlewares: [],
        modules: [onRequestPost]
      },
      {
        routePath: "/api/auth/me",
        mountPath: "/api/auth",
        method: "GET",
        middlewares: [],
        modules: [onRequestGet2]
      },
      {
        routePath: "/api/auth/request-otp",
        mountPath: "/api/auth",
        method: "POST",
        middlewares: [],
        modules: [onRequestPost2]
      },
      {
        routePath: "/api/auth/verify-otp",
        mountPath: "/api/auth",
        method: "POST",
        middlewares: [],
        modules: [onRequestPost3]
      },
      {
        routePath: "/api/crm/dashboard",
        mountPath: "/api/crm",
        method: "GET",
        middlewares: [],
        modules: [onRequestGet3]
      },
      {
        routePath: "/api/crm/leads",
        mountPath: "/api/crm",
        method: "DELETE",
        middlewares: [],
        modules: [onRequestDelete]
      },
      {
        routePath: "/api/crm/leads",
        mountPath: "/api/crm",
        method: "GET",
        middlewares: [],
        modules: [onRequestGet]
      },
      {
        routePath: "/api/crm/leads",
        mountPath: "/api/crm",
        method: "PATCH",
        middlewares: [],
        modules: [onRequestPatch]
      },
      {
        routePath: "/api/crm/workspace",
        mountPath: "/api/crm",
        method: "GET",
        middlewares: [],
        modules: [onRequestGet4]
      },
      {
        routePath: "/api/crm/:path*",
        mountPath: "/api/crm",
        method: "",
        middlewares: [],
        modules: [onRequest]
      },
      {
        routePath: "/api/crm-sync",
        mountPath: "/api",
        method: "GET",
        middlewares: [],
        modules: [onRequestGet5]
      },
      {
        routePath: "/api/enquiry",
        mountPath: "/api",
        method: "POST",
        middlewares: [],
        modules: [onRequestPost4]
      },
      {
        routePath: "/api/quote",
        mountPath: "/api",
        method: "POST",
        middlewares: [],
        modules: [onRequestPost5]
      },
      {
        routePath: "/api/quote-pdf",
        mountPath: "/api",
        method: "PUT",
        middlewares: [],
        modules: [onRequestPut]
      },
      {
        routePath: "/",
        mountPath: "/",
        method: "",
        middlewares: [onRequest2],
        modules: []
      }
    ];
  }
});

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/templates/pages-template-worker.ts
init_functionsRoutes_0_37159439005661377();
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
init_performance2();

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/path-to-regexp/dist.es2015/index.js
init_functionsRoutes_0_37159439005661377();
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_process();
init_virtual_unenv_global_polyfill_cloudflare_unenv_preset_node_console();
init_performance2();
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count3 = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count3--;
          if (count3 === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count3++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count3)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse2(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse2, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse2(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// C:/Users/karth/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env2, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context2 = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env: env2,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context2);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error3) {
      if (isFailOpen) {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error3;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
