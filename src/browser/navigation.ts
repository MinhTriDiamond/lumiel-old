// Keep the classic-script browser interface; no new framework.
{
  const menuToggle = document.querySelector<HTMLButtonElement>(".menu");
  if (menuToggle) {
    const button = menuToggle;
    function setMenu(open: boolean): void {
      button.setAttribute("aria-expanded", String(open));
      button.textContent = open ? "Đóng ×" : "Menu ☰";
    }
    button.addEventListener("click", () =>
      setMenu(button.getAttribute("aria-expanded") !== "true"),
    );
    document.addEventListener("click", (event) => {
      if (event.target !== button) setMenu(false);
    });
    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        button.getAttribute("aria-expanded") === "true"
      ) {
        setMenu(false);
        button.focus();
      }
    });
  }
}
