// Compatibility shim for running Next.js 16 on Node.js >= 27.
//
// Node 27 creates `IncomingMessage.headers` with a `null` prototype, so
// `headers.hasOwnProperty` is `undefined`. Next.js internals call
// `headers.hasOwnProperty(...)`, which throws
// `TypeError: headers.hasOwnProperty is not a function` and turns every
// request into an HTTP 500.
//
// This preload restores a normal prototype on the incoming headers object.
// It is loaded with `node --require` from the `dev`/`start` scripts. Next.js
// already forwards `process.execArgv` to its dev-server child process, so the
// shim does not need to touch `NODE_OPTIONS` itself.

const http = require("node:http");
const https = require("node:https");

function normalize(headers) {
  if (headers && typeof headers === "object" && Object.getPrototypeOf(headers) === null) {
    Object.setPrototypeOf(headers, Object.prototype);
  }
}

function wrapListener(listener) {
  return function (req, res) {
    normalize(req.headers);
    normalize(req.rawHeaders);
    return listener.call(this, req, res);
  };
}

function patchServer(mod) {
  const original = mod.createServer;
  if (typeof original !== "function" || original.__headersCompatPatched) {
    return;
  }
  const patched = function (...args) {
    const index = args.findIndex((arg) => typeof arg === "function");
    if (index === -1) {
      args.push(wrapListener(() => {}));
    } else {
      args[index] = wrapListener(args[index]);
    }
    return original.apply(this, args);
  };
  patched.__headersCompatPatched = true;
  mod.createServer = patched;
}

patchServer(http);
patchServer(https);
