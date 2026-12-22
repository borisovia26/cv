"use strict";

const root = document.documentElement;
const themeButton = document.querySelector("#theme");
const themeColor = document.querySelector('meta[name="theme-color"]');

function getTheme() {
  try {
    const saved = localStorage.getItem("ivan-portfolio-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === "dark";
  themeButton.setAttribute("aria-pressed", String(dark));
  themeButton.setAttribute("aria-label", dark ? "Включить светлую тему" : "Включить тёмную тему");
  themeColor.content = dark ? "#171b20" : "#f6f3ed";
  try { localStorage.setItem("ivan-portfolio-theme", theme); } catch {}
}

setTheme(getTheme());
themeButton.addEventListener("click", () => {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark");
});

const passport = document.querySelector("#passport");
const front = document.querySelector("#front");
const back = document.querySelector("#back");
const flip = document.querySelector("#flip");
const flipLabel = document.querySelector("#flip-label");
const sideIndicator = document.querySelector("#side-indicator");

flip.addEventListener("click", () => {
  const flipped = passport.classList.toggle("flipped");
  flip.setAttribute("aria-pressed", String(flipped));
  front.setAttribute("aria-hidden", String(flipped));
  back.setAttribute("aria-hidden", String(!flipped));
  front.inert = flipped;
  back.inert = !flipped;
  flipLabel.textContent = flipped ? "Вернуть лицевую сторону" : "Перевернуть карточку";
  sideIndicator.textContent = flipped ? "Оборотная сторона" : "Лицевая сторона";
});

document.querySelector("#print").addEventListener("click", () => window.print());
