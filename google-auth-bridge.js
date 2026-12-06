(() => {
  "use strict";
  const status = document.getElementById("status");
  const button = document.getElementById("google-button");
  const params = new URLSearchParams(window.location.search);
  const nonce = params.get("nonce") || "";
  const target = params.get("target") || "";
  const allowedTargets = new Set([
    "https://arazvera-customer.onrender.com",
    "https://arazvera-customer-qa-20261203.onrender.com"
  ]);
  const fail = code => {
    status.textContent = "Google sign-in is not ready. Return to ARAZVERA and use email sign-in.";
    if (window.opener && allowedTargets.has(target) && /^[a-f0-9]{64}$/.test(nonce)) {
      window.opener.postMessage({ type: "ARAZVERA_GOOGLE_ERROR", code, nonce }, target);
    }
  };
  if (!/^[a-f0-9]{64}$/.test(nonce) || !allowedTargets.has(target)) {
    fail("invalid_bridge_request");
    return;
  }
  if (!window.opener) {
    status.textContent = "This sign-in window must be opened from an ARAZVERA account page.";
    return;
  }
  const config = window.ARAZVERA_GOOGLE_AUTH_CONFIG || {};
  const clientId = typeof config.clientId === "string" ? config.clientId.trim() : "";
  if (!/^[0-9]+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
    fail("client_id_missing");
    return;
  }
  status.textContent = "Loading secure Google sign-in…";
  const script = document.createElement("script");
  script.src = "https://accounts.google.com/gsi/client";
  script.async = true;
  script.defer = true;
  script.addEventListener("load", () => {
    if (!window.google || !window.google.accounts || !window.google.accounts.id) {
      fail("gis_unavailable");
      return;
    }
    window.google.accounts.id.initialize({
      client_id: clientId,
      nonce,
      auto_select: false,
      use_fedcm_for_button: true,
      cancel_on_tap_outside: true,
      callback(response) {
        const credential = response && response.credential;
        if (typeof credential !== "string" || credential.length < 100 ||
            credential.length > 12000 ||
            !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(credential)) {
          fail("invalid_credential");
          return;
        }
        try {
          window.opener.postMessage({
            type: "ARAZVERA_GOOGLE_CREDENTIAL",
            credential,
            nonce
          }, target);
          status.textContent = "Google sign-in complete. Closing this window…";
          window.close();
        } catch {
          fail("credential_delivery_failed");
        }
      }
    });
    window.google.accounts.id.renderButton(button, {
      type: "standard",
      theme: "outline",
      size: "large",
      shape: "pill",
      text: "continue_with",
      width: 320
    });
    status.textContent = "Choose your Google account to continue.";
  }, { once: true });
  script.addEventListener("error", () => fail("gis_load_failed"), { once: true });
  document.head.appendChild(script);
})();
