/*! GT94 link: ties an app to its page on diyargt94.github.io and to its repository.
   <script src="gt94-link.js" data-page="https://diyargt94.github.io/p/…/" data-repo="https://github.com/DiyarGT94/…" data-lang="en|tr"></script>
   It sits in <span data-gt94></span> if the page has one, otherwise in a corner (data-corner="bl|br|tl|tr", or "none").
   An app that redraws its screens calls GT94Link() after each one.
   No request leaves the page; the satellite stands still and only moves while the pointer is on the link. MIT, Diyar Öztürk */
(() => {
  const me = document.currentScript, o = (me && me.dataset) || {};
  const home = "https://diyargt94.github.io/", page = o.page || home, repo = o.repo || "";
  const T = { en: ["Portfolio", "Code", "Project page on GT94, the portfolio of Diyar Öztürk", "Source code on GitHub"], tr: ["Portfolyo", "Kod", "GT94'teki proje sayfası, Diyar Öztürk'ün portfolyosu", "GitHub'daki kaynak kod"] };
  const lang = () => (o.lang || document.documentElement.lang || "en").slice(0, 2) === "tr" ? "tr" : "en";
  const safe = (u) => /^https:\/\//.test(u) ? u : home;
  const MARK = '<svg viewBox="-5 -5 74 74" aria-hidden="true" fill="none" stroke="currentColor"><path class="ring" d="M58.9 32.0L58.8 32.8L58.5 33.6L58.1 34.4L57.7 35.2L57.2 35.9L56.9 36.6L56.6 37.4L56.5 38.2L56.4 39.1L56.2 40.1L56.0 41.1L55.7 42.0L55.1 42.8L54.3 43.4L53.3 43.8L52.2 44.0L51.1 44.2L50.1 44.4L49.3 44.9L48.5 45.6L47.9 46.5L47.3 47.6L46.6 48.6L45.7 49.3L44.6 49.7L43.4 49.8L42.2 49.5L40.9 49.2L39.8 49.0L38.7 49.2L37.6 49.6L36.6 50.3L35.5 50.9L34.4 51.4L33.2 51.5L32.0 51.4L30.8 51.0L29.7 50.6L28.6 50.3L27.4 50.1L26.3 50.0L25.2 50.0L24.0 50.0L22.9 49.8L21.8 49.5L20.8 49.2L19.7 48.8L18.7 48.3L17.8 47.8L16.8 47.4L15.9 46.9L15.0 46.4L14.1 45.9L13.3 45.3L12.5 44.7L11.7 44.1L11.0 43.4L10.3 42.8L9.7 42.1L9.1 41.4L8.5 40.7L8.0 40.0L7.5 39.2L7.1 38.4L6.7 37.6L6.4 36.9L6.1 36.1L5.9 35.3L5.7 34.5L5.6 33.6L5.5 32.8L5.5 32.0L5.5 31.2L5.6 30.4L5.7 29.6L5.9 28.7L6.1 27.9L6.4 27.1L6.7 26.4L7.1 25.6L7.5 24.8L8.0 24.1L8.5 23.3L9.1 22.6L9.7 21.9L10.3 21.2L11.0 20.6L11.7 19.9L12.5 19.3L13.3 18.7L14.1 18.1L15.0 17.6L15.9 17.1L16.8 16.6L17.8 16.1L18.8 15.7L19.8 15.3L20.8 15.0L21.9 14.6L22.9 14.3L24.0 14.1L25.1 13.8L26.3 13.7L27.4 13.5L28.5 13.4L29.7 13.3L30.8 13.2L32.0 13.2L33.2 13.2L34.3 13.3L35.5 13.4L36.6 13.5L37.7 13.7L38.9 13.8L40.0 14.1L41.1 14.3L42.1 14.6L43.2 15.0L44.2 15.3L45.3 15.7L46.2 16.1L47.2 16.6L48.1 17.1L49.0 17.6L49.9 18.1L50.7 18.7L51.5 19.3L52.3 19.9L53.0 20.5L53.7 21.2L54.4 21.9L55.0 22.6L55.5 23.3L55.9 24.1L56.4 24.9L56.7 25.6L57.1 26.4L57.5 27.2L57.9 27.9L58.2 28.7L58.5 29.5L58.8 30.3L58.9 31.1Z" stroke-width="2.3" stroke-linejoin="round"/><circle cx="32.0" cy="32.8" r="10.6" stroke-width="1.9"/><path d="M32.00 25.20 L38.58 36.60 L25.42 36.60 Z" stroke-width="2.1" stroke-linejoin="round"/><circle cx="32.0" cy="32.8" r="1.75" fill="currentColor" stroke="none"/><g class="s"><g class="still" transform="translate(9.5 7.5) rotate(-24)"><g class="sat"><rect x="-2.1" y="-2.1" width="4.2" height="4.2" rx=".6" fill="currentColor" stroke="none"/><path d="M-2.1 0H-3.1M2.1 0H3.1" stroke-width="1"/><rect x="-7.6" y="-1.7" width="4.5" height="3.4" rx=".3" class="panel" stroke-width=".9"/><rect x="3.1" y="-1.7" width="4.5" height="3.4" rx=".3" class="panel" stroke-width=".9"/><path d="M-5.35 -1.7V1.7M5.35 -1.7V1.7" stroke-width=".7"/><path d="M0 -2.1V-3.6M-1.3 -4.4Q0 -3.2 1.3 -4.4" stroke-width=".8" stroke-linecap="round"/></g></g></g></svg>';
  const CSS = ':host{all:initial;display:inline-block}:host(.fix){position:fixed;z-index:60}:host(.bl){left:14px;bottom:14px}:host(.br){right:14px;bottom:14px}:host(.tl){left:14px;top:14px}:host(.tr){right:14px;top:14px}'
    + 'nav{display:inline-flex;align-items:center;height:34px;padding:0 5px 0 7px;border-radius:17px;background:rgba(13,34,38,.86);color:#e2c98f;font:600 13px/1 Archivo,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.01em;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 0 0 1px rgba(226,201,143,.26)}'
    + 'a{display:inline-flex;align-items:center;gap:7px;height:26px;padding:0 9px 0 4px;border-radius:13px;color:inherit;text-decoration:none;white-space:nowrap}a+a{padding:0 9px;color:#d5e1dd;font-weight:500}a:hover{background:rgba(226,201,143,.14)}a:focus-visible{outline:2px solid #e2c98f;outline-offset:1px}'
    + 'svg{width:26px;height:26px;overflow:visible}.s{transform-origin:32px 32px}b{font-weight:700}i{font-style:normal;color:#d5e1dd;font-weight:500}@media (prefers-reduced-motion:no-preference){a:hover .s,a:focus-visible .s{animation:o 3.2s cubic-bezier(.45,0,.55,1)}}@keyframes o{to{transform:rotate(360deg)}}@media (max-width:480px){i{display:none}}@media print{:host{display:none}}';
  function build() {
    const slot = document.querySelector("[data-gt94]"), host = slot || document.createElement("span");
    if (host.shadowRoot || (!slot && o.corner === "none")) return;
    if (!slot) { host.className = "fix " + (/^(bl|br|tl|tr)$/.test(o.corner) ? o.corner : "bl"); document.body.appendChild(host); }
    const r = host.attachShadow({ mode: "open" }), t = T[lang()], st = document.createElement("style"), n = document.createElement("nav"); st.textContent = CSS;
    n.setAttribute("aria-label", "GT94");
    const a = document.createElement("a"); a.href = safe(page); a.title = t[2]; a.innerHTML = MARK + "<b>GT94</b><i>" + t[0] + "</i>"; n.append(a);
    if (repo) { const b = document.createElement("a"); b.href = safe(repo); b.title = t[3]; b.textContent = t[1]; n.append(b); }
    for (const x of n.children) { x.rel = "author"; if (window.top !== window) x.target = "_blank"; }
    r.append(st, n);
  }
  window.GT94Link = build;
  document.body ? build() : addEventListener("DOMContentLoaded", build);
})();
