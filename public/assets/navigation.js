"use strict";
{
  const menuToggle = document.querySelector(".menu");
  if (menuToggle) {
    let setMenu2 = function(open) {
      button.setAttribute("aria-expanded", String(open));
      button.textContent = open ? "Đóng ×" : "Menu ☰";
    };
    var setMenu = setMenu2;
    const button = menuToggle;
    button.addEventListener(
      "click",
      () => setMenu2(button.getAttribute("aria-expanded") !== "true")
    );
    document.addEventListener("click", (event) => {
      if (event.target !== button) setMenu2(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
        setMenu2(false);
        button.focus();
      }
    });
  }
}
