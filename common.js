// Shared GNB: every app page has <header id="gnb" data-active="dashboard|expenses|budget|payments"></header>
const NAV = [
  ["dashboard", "대시보드", "index.html"],
  ["expenses", "지출 내역", "expenses.html"],
  ["budget", "예산 관리", "budget.html"],
  ["payments", "결제수단", "payments.html"],
];

const gnb = document.getElementById("gnb");
if (gnb) {
  const active = gnb.dataset.active;
  gnb.className = "gnb";
  gnb.innerHTML = `
    <div class="gnb-left">
      <a class="gnb-logo" href="index.html" aria-label="Keep(it) 홈"><img src="assets/logo.svg" alt=""></a>
      <nav class="gnb-menu">
        ${NAV.map(([k, label, href]) => `<a href="${href}" class="${k === active ? "active" : ""}">${label}</a>`).join("")}
      </nav>
    </div>
    <div class="gnb-right">
      <a class="gnb-icon" href="search.html" aria-label="검색"><img src="assets/gnb-search.svg" alt=""></a>
      <a class="gnb-icon gnb-bell" href="notifications.html" aria-label="알림"><img src="assets/gnb-bell.svg" alt=""></a>
      <a class="gnb-profile" href="mypage.html">
        <span class="gnb-avatar"></span>
        <span><span class="gnb-name" style="display:block"></span><span class="gnb-mail"></span></span>
        <img src="assets/gnb-chevron.svg" alt="">
      </a>
    </div>`;
}

// ---------- Page transitions ----------
const root = document.documentElement;
if (window.self !== window.top) root.classList.add("embedded"); // dashboard behind overlays: no animation
try {
  if (sessionStorage.getItem("kp-skip-enter")) { root.classList.add("no-enter"); sessionStorage.removeItem("kp-skip-enter"); }
} catch {}

const OVERLAYS = /(search|notifications)\.html$/;
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.getAttribute("href").startsWith("#")) return;
  const url = new URL(a.href, location.href);
  if (url.protocol !== location.protocol || !url.pathname.endsWith(".html")) return;
  e.preventDefault();
  const fromOverlay = document.body.classList.contains("overlay");
  const toOverlay = OVERLAYS.test(url.pathname);
  if (fromOverlay && !toOverlay) {
    // closing back to the dashboard that is already visible underneath: don't replay its enter animation
    if (url.pathname.endsWith("/index.html")) try { sessionStorage.setItem("kp-skip-enter", "1"); } catch {}
    root.classList.add("overlay-leaving");
    setTimeout(() => location.assign(url.href), 160);
  } else if (toOverlay) {
    location.assign(url.href); // overlay page renders the current dashboard behind itself
  } else {
    root.classList.add("leaving");
    setTimeout(() => location.assign(url.href), 160);
  }
});
// back/forward cache restores the page in its "leaving" state
window.addEventListener("pageshow", (e) => { if (e.persisted) root.classList.remove("leaving", "overlay-leaving"); });

// ---------- Motion shared by every page ----------
// db.js calls this after the data is rendered.
// Amounts with data-count count up (1.2s, ease-out cubic, 120ms delay) — same as the deployed site
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
window.kpMotion = () => {
  document.querySelectorAll(".bar i").forEach((el, i) => el.style.setProperty("--i", i));
  if (reduceMotion || root.classList.contains("no-enter") || root.classList.contains("embedded")) return;
  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = +el.dataset.count, dur = 1200, start = performance.now() + 120;
    el.removeAttribute("data-count"); // count up once
    const fmt = (n) => n.toLocaleString("ko-KR") + "원";
    el.textContent = fmt(0);
    const tick = (t) => {
      const p = Math.min(Math.max((t - start) / dur, 0), 1);
      el.textContent = fmt(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
};
