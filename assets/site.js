/* Shared by every page that /links/ opens: share, copy, fold, and the bar at the thumb. */
(() => {
"use strict";
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const hinglish = document.documentElement.lang === "hi-Latn";
const say = hinglish
  ? {copied: "Copy ho gaya", link: "Link copy ho gaya. Ise apne laptop par kholo.", pick: "Text select ho gaya hai. Ab Copy dabao.", more: "Poora padho", less: "Band karo"}
  : {copied: "Copied", link: "Link copied. Send it to yourself and open it there.", pick: "The text is selected. Now choose Copy.", more: "Read it all", less: "Fold it up"};

const toast = document.body.appendChild(Object.assign(document.createElement("div"), {className: "toast"}));
toast.setAttribute("role", "status");
let hide;
function tell(text) {
  toast.textContent = text;
  toast.classList.add("up");
  clearTimeout(hide);
  hide = setTimeout(() => toast.classList.remove("up"), 3200);
}
const tick = ms => { try { navigator.vibrate?.(ms); } catch {} };

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  // Some in-app browsers refuse the clipboard. The box is read-only, so that no keyboard opens.
  const box = Object.assign(document.createElement("textarea"), {value: text, readOnly: true, inputMode: "none"});
  box.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";
  document.body.append(box);
  const back = document.activeElement;
  box.select();
  box.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand("copy"); } catch {}
  box.remove();
  back?.focus?.({preventScroll: true});
  return ok;
}

const label = b => $("[data-label]", b) || b;
function done(button) {
  const el = label(button);
  button.dataset.was ??= el.textContent;
  el.textContent = say.copied;
  button.classList.add("done");
  clearTimeout(button.reset);
  button.reset = setTimeout(() => { el.textContent = button.dataset.was; delete button.dataset.was; button.classList.remove("done"); }, 2200);
}

document.addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.copy) {
    const from = document.getElementById(button.dataset.copy);
    if (await copy(from.textContent.trim() + "\n")) {
      tick(12);
      done(button);
      if (button.dataset.then) tell(button.dataset.then);
    } else {
      open(from.closest(".sheet"), true);
      getSelection().selectAllChildren(from);
      tell(say.pick);
    }
  } else if ("send" in button.dataset) {
    const url = new URL(button.dataset.send || "", $('link[rel="canonical"]').href).href;
    if (navigator.share) {
      try { await navigator.share({title: document.title, url}); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    tick(12);
    tell(await copy(url) ? say.link : url);
  } else if (button.classList.contains("unfold")) {
    const sheet = button.closest(".sheet"), wasOpen = sheet.classList.contains("open");
    open(sheet, !wasOpen);
    // Folding a long text would leave the reader far down the page.
    if (wasOpen) (sheet.closest("section") || sheet).scrollIntoView({block: "start"});
  }
});
function open(sheet, yes) {
  if (!sheet?.classList.contains("fold")) return;
  sheet.classList.toggle("open", yes);
  const b = $(".unfold", sheet);
  b.textContent = yes ? say.less : say.more;
  b.setAttribute("aria-expanded", yes);
}

// The bar at the bottom of a phone: up only while no other main button can be seen.
const dock = $(".dock");
if (dock) {
  const seen = new Set(), start = $("[data-dock-from]") || $(".stage");
  const update = () => {
    const past = start.getBoundingClientRect()[start.hasAttribute("data-dock-from") ? "top" : "bottom"] < innerHeight * .6;
    dock.classList.toggle("up", past && !seen.size);
  };
  const watch = new IntersectionObserver(list => {
    for (const e of list) seen[e.isIntersecting ? "add" : "delete"](e.target);
    update();
  }, {rootMargin: "-56px 0px -8px"});
  $$("[data-main]").forEach(b => watch.observe(b));
  let waiting;
  addEventListener("scroll", () => { waiting ||= requestAnimationFrame(() => { waiting = 0; update(); }); }, {passive: true});
}

// Loops run only while they can be seen.
if (!matchMedia("(prefers-reduced-motion:reduce)").matches && !navigator.connection?.saveData) {
  const play = new IntersectionObserver(list => {
    for (const {target, isIntersecting} of list) isIntersecting ? target.play().catch(() => {}) : target.pause();
  });
  $$("video[loop]").forEach(v => play.observe(v));
}
window.site = {tell, tick};
})();
