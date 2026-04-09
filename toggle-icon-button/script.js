const iconBtn = document.getElementById("iconBtn");
const iconImg = document.getElementById("iconImg");

let showingFirst = true;

iconBtn.addEventListener("click", () => {
  showingFirst = !showingFirst;
  iconImg.src = showingFirst ? "icon_01.svg" : "icon_02.svg";
  iconBtn.setAttribute("aria-pressed", String(!showingFirst));
});
