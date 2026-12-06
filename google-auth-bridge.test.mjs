import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("./google-auth-bridge.js", import.meta.url), "utf8");
const html = readFileSync(new URL("./google-auth-bridge.html", import.meta.url), "utf8");
const nonce = "a".repeat(64);
const target = "https://arazvera-customer.onrender.com";
const clientId = "123456789012-example.apps.googleusercontent.com";
const jwt = "a".repeat(100) + "." + "b".repeat(100) + "." + "c".repeat(100);

function runBridge({ search, client = clientId, hasOpener = true } = {}) {
  if (!search) search = "?nonce=" + nonce + "&target=" + encodeURIComponent(target);
  const status = { textContent: "" };
  const button = {};
  const posts = [];
  let script = null;
  let closed = false;
  let initialized = null;
  const window = {
    location: { search },
    opener: hasOpener ? { postMessage: (...args) => posts.push(args) } : null,
    close: () => { closed = true; },
    ARAZVERA_GOOGLE_AUTH_CONFIG: { clientId: client }
  };
  const document = {
    getElementById(id) { return id === "status" ? status : id === "google-button" ? button : null; },
    createElement(tag) {
      return { tagName: tag, handlers: {}, addEventListener(name, fn) { this.handlers[name] = fn; } };
    },
    head: { appendChild(node) { script = node; } }
  };
  vm.runInNewContext(source, { window, document, URLSearchParams, Set });
  return {
    status, button, posts, get script() { return script; }, get closed() { return closed; },
    loadGis() {
      window.google = { accounts: { id: {
        initialize(config) { initialized = config; },
        renderButton(targetElement, options) { assert.equal(targetElement, button); this.options = options; }
      } } };
      script.handlers.load();
      return initialized;
    }
  };
}

test("rejects an unapproved target without posting a credential", () => {
  const search = "?nonce=" + nonce + "&target=" + encodeURIComponent("https://evil.example");
  const h = runBridge({ search });
  assert.equal(h.script, null);
  assert.equal(h.posts.length, 0);
  assert.match(h.status.textContent, /not ready/);
});

test("fails closed and reports a missing owner client ID", () => {
  const h = runBridge({ client: "" });
  assert.equal(h.script, null);
  assert.equal(h.posts.length, 1);
  assert.equal(h.posts[0][0].type, "ARAZVERA_GOOGLE_ERROR");
  assert.equal(h.posts[0][0].code, "client_id_missing");
  assert.equal(h.posts[0][1], target);
});

test("loads GIS with the one-time nonce and returns a valid ID token to the exact opener origin", () => {
  const h = runBridge();
  const init = h.loadGis();
  assert.equal(init.client_id, clientId);
  assert.equal(init.nonce, nonce);
  assert.equal(init.auto_select, false);
  assert.equal(init.use_fedcm_for_button, true);
  init.callback({ credential: jwt });
  assert.equal(h.posts.length, 1);
  assert.equal(h.posts[0][0].type, "ARAZVERA_GOOGLE_CREDENTIAL");
  assert.equal(h.posts[0][0].credential, jwt);
  assert.equal(h.posts[0][0].nonce, nonce);
  assert.equal(h.posts[0][1], target);
  assert.equal(h.closed, true);
});

test("rejects malformed ID tokens and never sends them to the opener", () => {
  const h = runBridge();
  const init = h.loadGis();
  init.callback({ credential: "not-a-jwt" });
  assert.equal(h.posts.length, 1);
  assert.equal(h.posts[0][0].type, "ARAZVERA_GOOGLE_ERROR");
  assert.equal(h.posts[0][0].code, "invalid_credential");
  assert.equal(h.closed, false);
});

test("does not initialize Google when opened without an ARAZVERA opener", () => {
  const h = runBridge({ hasOpener: false });
  assert.equal(h.script, null);
  assert.equal(h.posts.length, 0);
  assert.match(h.status.textContent, /must be opened/);
});


test("uses a restrictive CSP with the documented Google GIS style origin", () => {
  assert.match(html, /script-src 'self' https:\/\/accounts\.google\.com\/gsi\/client/);
  assert.match(html, /style-src 'self' https:\/\/accounts\.google\.com\/gsi\/style/);
  assert.match(html, /frame-src https:\/\/accounts\.google\.com\/gsi\//);
  assert.doesNotMatch(html, /unsafe-inline/);
});
