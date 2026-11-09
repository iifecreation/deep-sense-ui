/*!
 * DeepSense browser collector v1
 *
 * Reports a device fingerprint and, with the visitor's consent, behavioural signals (keystroke
 * timing, mouse movement, copy/paste) to DeepSense. It never reads what is typed: keystrokes are
 * reported as timings only, and fields are identified by name or id, never by value.
 *
 *   <script src="https://<your DeepSense dashboard host>/sdk/v1/collector.js"></script>
 *   <script>
 *     DeepSense.init({
 *       siteKey: "dspk_...",                       // Dashboard > Integrations > Device collector
 *       apiBase: "https://<your DeepSense API host>/api/v1",
 *       externalSessionId: "checkout-123",            // optional: your own session/checkout id
 *       consent: true                                 // the visitor accepted behavioural analytics
 *     }).then(function (s) {
 *       // Send s.sessionId (and s.deviceId) to your server with the login or checkout request.
 *     });
 *   </script>
 *
 * Your server then calls POST /collector/sessions/{sessionId}/score with its own credentials.
 */
(function (window, document) {
  "use strict";

  if (window.DeepSense && window.DeepSense.VERSION) return;

  var VERSION = "1.0.0";
  var FLUSH_MS = 5000;
  var MAX_BATCH = 200;
  var MAX_QUEUE = 1000;
  var MOUSE_WINDOW_MS = 500;
  var AUTOMATION_GLOBALS = [
    "__nightmare", "_phantom", "callPhantom", "__selenium_unwrapped", "__webdriver_evaluate",
    "__driver_evaluate", "__webdriver_script_fn", "domAutomation", "domAutomationController",
    "__playwright__binding__", "__pwInitScripts", "cdc_adoQpoasnfa76pfcZLmcfl_Array"
  ];

  var state = null;

  function now() { return Date.now(); }

  function warn(message) {
    if (window.console && console.warn) console.warn("[DeepSense] " + message);
  }

  // --- device signals ------------------------------------------------------------------

  function fnv1a(text) {
    var hash = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return ("0000000" + hash.toString(16)).slice(-8);
  }

  function canvasHash() {
    try {
      var canvas = document.createElement("canvas");
      canvas.width = 240;
      canvas.height = 60;
      var ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.textBaseline = "top";
      ctx.font = "16px 'Arial'";
      ctx.fillStyle = "#f60";
      ctx.fillRect(100, 1, 62, 20);
      ctx.fillStyle = "#069";
      ctx.fillText("DeepSense ❤ fp", 2, 15);
      ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
      ctx.fillText("DeepSense ❤ fp", 4, 17);
      ctx.beginPath();
      ctx.arc(50, 30, 20, 0, Math.PI * 2, true);
      ctx.stroke();
      var data = canvas.toDataURL();
      return fnv1a(data) + fnv1a(data.split("").reverse().join(""));
    } catch {
      return null;
    }
  }

  function webgl() {
    try {
      var canvas = document.createElement("canvas");
      var gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) return {};
      var info = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        vendor: String(gl.getParameter(info ? info.UNMASKED_VENDOR_WEBGL : gl.VENDOR)).slice(0, 256),
        renderer: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 256)
      };
    } catch {
      return {};
    }
  }

  function automationGlobals() {
    var found = [];
    for (var i = 0; i < AUTOMATION_GLOBALS.length && found.length < 10; i++) {
      try {
        if (AUTOMATION_GLOBALS[i] in window) found.push(AUTOMATION_GLOBALS[i]);
      } catch { /* ignore */ }
    }
    var root = document.documentElement;
    ["webdriver", "selenium", "driver"].forEach(function (attr) {
      if (root && root.getAttribute(attr) !== null && found.length < 10) found.push("attr:" + attr);
    });
    return found;
  }

  function deviceSignals() {
    var nav = window.navigator || {};
    var scr = window.screen || {};
    var gl = webgl();
    var tz = null;
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { /* ignore */ }
    return {
      platform: nav.platform ? String(nav.platform).slice(0, 64) : null,
      languages: (nav.languages || (nav.language ? [nav.language] : [])).slice(0, 10).map(function (l) { return String(l).slice(0, 35); }),
      timezone: tz,
      timezone_offset: new Date().getTimezoneOffset(),
      screen_width: typeof scr.width === "number" ? scr.width : null,
      screen_height: typeof scr.height === "number" ? scr.height : null,
      color_depth: typeof scr.colorDepth === "number" ? scr.colorDepth : null,
      pixel_ratio: typeof window.devicePixelRatio === "number" ? Math.round(window.devicePixelRatio * 100) / 100 : null,
      hardware_concurrency: typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null,
      device_memory: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
      max_touch_points: typeof nav.maxTouchPoints === "number" ? nav.maxTouchPoints : null,
      canvas_hash: canvasHash(),
      webgl_vendor: gl.vendor || null,
      webgl_renderer: gl.renderer || null,
      cookies_enabled: typeof nav.cookieEnabled === "boolean" ? nav.cookieEnabled : null,
      webdriver: nav.webdriver === true,
      headless: /HeadlessChrome/.test(nav.userAgent || ""),
      automation_globals: automationGlobals()
    };
  }

  // --- transport -----------------------------------------------------------------------

  function post(path, body, useBeacon) {
    var url = state.apiBase + path;
    var payload = JSON.stringify(body);
    // text/plain keeps this a "simple" request: no CORS preflight from the merchant's page.
    if (useBeacon && window.navigator && navigator.sendBeacon) {
      try {
        if (navigator.sendBeacon(url, new Blob([payload], { type: "text/plain" }))) return Promise.resolve(null);
      } catch { /* fall back to fetch */ }
    }
    return window.fetch(url, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      keepalive: payload.length < 60000,
      headers: { "Content-Type": "text/plain" },
      body: payload
    }).then(function (resp) {
      return resp.json().catch(function () { return {}; }).then(function (data) {
        return { status: resp.status, data: data };
      });
    });
  }

  function flush(useBeacon) {
    if (!state || !state.sessionId || state.stopped || !state.queue.length) return Promise.resolve();
    var batch = state.queue.splice(0, MAX_BATCH);
    var request = post("/collect/events", { site_key: state.siteKey, session_id: state.sessionId, events: batch }, useBeacon);
    return request.then(function (result) {
      // Session scored, consent missing or key revoked: stop sending for this session.
      if (result && (result.status === 409 || result.status === 403 || result.status === 404 || result.status === 401)) {
        state.stopped = true;
        state.queue.length = 0;
      } else if (state.queue.length) {
        return flush(useBeacon);
      }
    }).catch(function () { /* network errors: drop the batch, keep collecting */ });
  }

  function enqueue(event) {
    if (!state || state.stopped) return;
    if (state.queue.length >= MAX_QUEUE) state.queue.shift();
    state.queue.push(event);
    if (state.queue.length >= MAX_BATCH) flush(false);
  }

  // --- behaviour -----------------------------------------------------------------------

  function fieldName(target) {
    if (!target || !target.getAttribute) return null;
    var name = target.getAttribute("name") || target.id || target.getAttribute("data-deepsense-field");
    return name ? String(name).slice(0, 64) : null;
  }

  function isTypingTarget(target) {
    if (!target || !target.tagName) return false;
    var tag = target.tagName.toLowerCase();
    return tag === "input" || tag === "textarea" || target.isContentEditable === true;
  }

  function attachBehaviour() {
    var down = {};          // key code -> keydown time (the code is never sent)
    var lastUp = null;
    var mouse = { start: 0, last: null, distance: 0, bins: [0, 0, 0, 0, 0, 0, 0, 0], moves: 0 };

    function onKeyDown(e) {
      if (e.repeat || !isTypingTarget(e.target)) return;
      down[e.code || e.keyCode] = now();
    }

    function onKeyUp(e) {
      if (!isTypingTarget(e.target)) return;
      var key = e.code || e.keyCode;
      var start = down[key];
      if (start === undefined) return;
      delete down[key];
      var t = now();
      enqueue({
        type: "keystroke_timing",
        t: start,
        field: fieldName(e.target),
        hold_ms: t - start,
        flight_ms: lastUp === null ? null : Math.max(0, start - lastUp)
      });
      lastUp = t;
    }

    function emitMouse() {
      if (mouse.moves >= 3) {
        var elapsed = Math.max(1, mouse.last.t - mouse.start);
        var total = mouse.bins.reduce(function (a, b) { return a + b; }, 0);
        var entropy = 0;
        mouse.bins.forEach(function (count) {
          if (count) { var p = count / total; entropy -= p * Math.log(p) / Math.LN2; }
        });
        enqueue({
          type: "mouse_movement",
          t: mouse.start,
          speed: Math.round((mouse.distance / elapsed) * 1000),
          entropy: Math.round(entropy * 1000) / 1000
        });
      }
      mouse.start = 0;
      mouse.distance = 0;
      mouse.bins = [0, 0, 0, 0, 0, 0, 0, 0];
      mouse.moves = 0;
    }

    function onMouseMove(e) {
      var t = now();
      var point = { x: e.clientX, y: e.clientY, t: t };
      if (!mouse.start) {
        mouse.start = t;
        mouse.last = point;
        return;
      }
      var dx = point.x - mouse.last.x;
      var dy = point.y - mouse.last.y;
      if (dx || dy) {
        mouse.distance += Math.sqrt(dx * dx + dy * dy);
        var angle = Math.atan2(dy, dx) + Math.PI;
        mouse.bins[Math.min(7, Math.floor(angle / (Math.PI / 4)))] += 1;
        mouse.moves += 1;
      }
      mouse.last = point;
      if (t - mouse.start >= MOUSE_WINDOW_MS) emitMouse();
    }

    function onPaste(e) {
      enqueue({ type: "copy_paste", t: now(), field: fieldName(e.target) });
    }

    function onHide() {
      if (document.visibilityState === "hidden") flush(true);
    }

    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("keyup", onKeyUp, true);
    document.addEventListener("mousemove", onMouseMove, { capture: true, passive: true });
    document.addEventListener("paste", onPaste, true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", function () { flush(true); });
    var timer = window.setInterval(function () { flush(false); }, FLUSH_MS);

    return function detach() {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("keyup", onKeyUp, true);
      document.removeEventListener("mousemove", onMouseMove, true);
      document.removeEventListener("paste", onPaste, true);
      document.removeEventListener("visibilitychange", onHide);
      window.clearInterval(timer);
    };
  }

  // --- public API ----------------------------------------------------------------------

  function init(options) {
    options = options || {};
    if (!options.siteKey || !options.apiBase) {
      return Promise.reject(new Error("DeepSense.init needs siteKey and apiBase"));
    }
    if (state && state.detach) state.detach();
    state = {
      siteKey: String(options.siteKey),
      apiBase: String(options.apiBase).replace(/\/+$/, ""),
      consent: options.consent === true,
      queue: [],
      sessionId: null,
      deviceId: null,
      stopped: false,
      detach: null
    };
    var current = state;
    var body = {
      site_key: current.siteKey,
      external_session_id: options.externalSessionId ? String(options.externalSessionId).slice(0, 255) : null,
      consent: current.consent,
      page: (window.location && window.location.pathname ? window.location.pathname : "").slice(0, 255),
      device: deviceSignals()
    };
    // Listen straight away so the first keystrokes are not lost while the session starts.
    if (current.consent) current.detach = attachBehaviour();
    return post("/collect/session", body, false).then(function (result) {
      if (!result || result.status !== 201) {
        current.stopped = true;
        var error = (result && result.data && result.data.error) || "collector_unavailable";
        warn("could not start a session: " + error);
        throw new Error(error);
      }
      current.sessionId = result.data.session_id;
      current.deviceId = result.data.device_id;
      return { sessionId: current.sessionId, deviceId: current.deviceId };
    });
  }

  window.DeepSense = {
    VERSION: VERSION,
    init: init,
    /** Send queued events now, e.g. just before submitting a login or checkout form. */
    flush: function () { return flush(false); },
    getSession: function () {
      return state && state.sessionId ? { sessionId: state.sessionId, deviceId: state.deviceId } : null;
    },
    /** Stop collecting (for example when the visitor withdraws consent). */
    stop: function () {
      if (!state) return;
      if (state.detach) state.detach();
      state.stopped = true;
      state.queue.length = 0;
    }
  };
})(window, document);
