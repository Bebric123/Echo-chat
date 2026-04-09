document.getElementById("sizeBtn").addEventListener("click", () => {
  const text = [
    "Экран (screen):",
    `  width × height: ${screen.width} × ${screen.height}`,
    `  availWidth × availHeight (с учётом панелей ОС): ${screen.availWidth} × ${screen.availHeight}`,
    "",
    "Окно браузера (внутренняя область страницы):",
    `  innerWidth × innerHeight: ${window.innerWidth} × ${window.innerHeight}`,
  ].join("\n");

  alert(text);
});
