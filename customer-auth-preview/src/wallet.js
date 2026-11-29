(() => {
  const params = new URLSearchParams(location.search);
  const STORE_URL = "https://arazvera-technologies.github.io/buyer-lab/store-demo/";
  const $ = id => document.getElementById(id);
  const profile = $("profile");
  let redirecting = false;
  let ratesLoaded = false;
  let cartAutoStarted = false;

  function returnToStoreIfVerified() {
    if (redirecting || params.get("return") !== "store" || !profile || profile.hidden) return;
    redirecting = true;
    const destination = new URL(STORE_URL);
    destination.searchParams.set("account", "1");
    const focus = params.get("focus") || params.get("sku");
    if (focus && /^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]{1,85}$/.test(focus)) {
      destination.searchParams.set("focus", focus);
    }
    location.replace(destination.href);
  }

  function formatUsd(value) {
    const number = Number(value);
    return Number.isFinite(number)
      ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 8 }).format(number)
      : "Unavailable";
  }

  function renderRates(snapshot) {
    const root = $("rateGrid");
    if (!root) return;
    root.replaceChildren();
    const assets = ["BTC", "ETH", "USDT", "USDC", "TRX"];
    const entries = assets
      .filter(asset => snapshot.rates && snapshot.rates[asset] && Number(snapshot.rates[asset].usd) > 0)
      .map(asset => [asset, snapshot.rates[asset]]);
    if (!entries.length) throw new Error("No fresh reference rates");
    for (const [asset, rate] of entries) {
      const tile = document.createElement("article");
      tile.className = "rateTile";
      const label = document.createElement("small");
      label.textContent = asset + " / USD";
      const value = document.createElement("strong");
      value.textContent = formatUsd(rate.usd);
      const unit = document.createElement("span");
      unit.textContent = "per 1 " + asset;
      tile.append(label, value, unit);
      root.append(tile);
    }
    const newest = Math.max(...entries.map(([, rate]) => Number(rate.last_updated_at) || 0));
    const meta = $("rateMeta");
    if (meta) {
      const when = newest ? new Date(newest * 1000).toLocaleString() : "time unavailable";
      meta.textContent = "Source: " + (snapshot.source || "market data") + " · Updated: " + when + " · Indicative only.";
    }
  }

  async function loadRates() {
    if (!profile || profile.hidden || params.get("return") === "store") return;
    const button = $("refreshRates");
    const meta = $("rateMeta");
    if (button) button.disabled = true;
    if (meta) meta.textContent = "Refreshing current reference rates…";
    try {
      const response = await fetch("/api/demo/crypto-rates", { cache: "no-store", credentials: "omit" });
      const snapshot = await response.json();
      if (!response.ok || snapshot.payment_enabled !== false || snapshot.mode !== "informational") {
        throw new Error("Fresh market data unavailable");
      }
      renderRates(snapshot);
      ratesLoaded = true;
    } catch {
      const root = $("rateGrid");
      if (root) {
        root.replaceChildren();
        const note = document.createElement("p");
        note.className = "fine";
        note.textContent = "Fresh rates are temporarily unavailable. No stale estimate is shown.";
        root.append(note);
      }
      if (meta) meta.textContent = "Rate service unavailable. Try refreshing later.";
    } finally {
      if (button) button.disabled = false;
    }
  }

  function setNetworkOptions() {
    const asset = $("quote-asset");
    const network = $("quote-network");
    if (!asset || !network) return;
    const options = {
      BTC: ["Bitcoin"],
      ETH: ["Ethereum (ERC-20)"],
      USDT: ["Tron (TRC-20)", "Ethereum (ERC-20)"],
      USDC: ["Ethereum (ERC-20)"],
      TRX: ["Tron (TRC-20)"]
    }[asset.value] || [];
    const previous = network.value;
    network.replaceChildren();
    for (const value of options) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      network.append(option);
    }
    if (options.includes(previous)) network.value = previous;
  }

  function syncCartNetwork() {
    const select = $("cart-network");
    if (!select) return;
    const [asset, network] = select.value.split("|");
    if ($("quote-asset")) $("quote-asset").value = asset;
    setNetworkOptions();
    const names = { Tron: "Tron (TRC-20)", Ethereum: "Ethereum (ERC-20)", Bitcoin: "Bitcoin" };
    if ($("quote-network") && names[network]) $("quote-network").value = names[network];
  }

  function startCartEstimate() {
    if (cartAutoStarted || params.get("return") !== "checkout") return;
    const panel = $("checkout-panel");
    const button = $("cart-estimate");
    const skus = [...new Set(params.getAll("sku").filter(sku =>
      /^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]{1,85}$/.test(sku)
    ))].slice(0, 44);
    if (!panel || panel.hidden || !button || !$("checkout-items")?.children.length) return;
    cartAutoStarted = true;
    syncCartNetwork();
    window.setTimeout(() => {
      if (button.isConnected && !button.disabled) button.click();
      panel.scrollIntoView?.({block:"start"});
    }, 0);
  }

  function activateProfile() {
    returnToStoreIfVerified();
    if (!profile || profile.hidden || params.get("return") === "store") return;
    if (!ratesLoaded) loadRates();
    startCartEstimate();
  }

  if (profile) {
    const observer = new MutationObserver(activateProfile);
    observer.observe(profile, { attributes: true, attributeFilter: ["hidden"] });
    const checkout = $("checkout-panel");
    if (checkout) observer.observe(checkout, { attributes: true, attributeFilter: ["hidden"] });
    activateProfile();
  }

  $("refreshRates")?.addEventListener("click", loadRates);
  $("quote-asset")?.addEventListener("change", () => {
    setNetworkOptions();
    const amount = $("estimatedAmount");
    if (amount) amount.textContent = "—";
  });
  $("cart-network")?.addEventListener("change", () => {
    syncCartNetwork();
    const button = $("cart-estimate");
    if (params.get("return") === "checkout" && profile && !profile.hidden && button && !button.disabled) button.click();
  });
  $("cart-estimate")?.addEventListener("click", syncCartNetwork, true);
  setNetworkOptions();
})();