"use strict";

// Count a visible page opening at most once per browser per clock hour.
// No identifier, referrer, quiz progress or answer is included in the request.
(() => {
  if (location.origin !== "https://sigmacarrytheflame67.github.io" ||
      !location.pathname.startsWith("/hsr-quizzer/") ||
      navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;

  const key = "hsr-quizzer.visit-hour";
  const endpoint = "https://docs.google.com/forms/d/e/1FAIpQLSeqLU09iE1e5sVYYoaBmb05OY8jTasNvXIG1zRBTzd5nnegXw/formResponse";

  function count() {
    const hour = String(Math.floor(Date.now() / 3600000));
    if (localStorage.getItem(key) === hour) return;
    localStorage.setItem(key, hour);
    fetch(endpoint, {
      method: "POST",
      body: new URLSearchParams({ "entry.1786705345": "visit" }),
      keepalive: true,
      mode: "no-cors",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    }).catch(() => {
      // Permit a later page load to retry if the network was unavailable.
      if (localStorage.getItem(key) === hour) localStorage.removeItem(key);
    }).catch(() => {});
  }

  async function onVisible() {
    if (document.visibilityState !== "visible") return;
    document.removeEventListener("visibilitychange", onVisible);
    try {
      if (navigator.locks) await navigator.locks.request(key, count);
      else count();
    } catch { /* A blocked storage API must never interfere with the quiz. */ }
  }

  document.addEventListener("visibilitychange", onVisible);
  onVisible();
})();
