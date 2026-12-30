import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { publicLines, stats, present } from "./builds.js";
import skyline from "./art/city.png";
import { check, act, bar } from "./ui.js";
function render(canvas, lines, image) {
  const g = canvas.getContext("2d");
  canvas.width = 1050;
  g.font = "500 36px UI";
  const rows = lines.slice(1, -1).flatMap((line, i) => {
    let rest = "",
      parts = [];
    for (const ch of line) {
      if (g.measureText(rest + ch).width > 884) {
        parts.push(rest);
        rest = "";
      }
      rest += ch;
    }
    return [...parts, rest];
  });
  canvas.height = 340 + rows.length * 62;
  g.fillStyle = "#171429";
  g.fillRect(0, 0, 1050, canvas.height);
  if (image) {
    g.drawImage(image, 0, 0, 1050, 700);
    const grd = g.createLinearGradient(0, 0, 0, 630);
    grd.addColorStop(0, "#17142988");
    grd.addColorStop(1, "#171429");
    g.fillStyle = grd;
    g.fillRect(0, 0, 1050, 700);
  }
  g.fillStyle = "#ffda85";
  g.font = "44px Title";
  g.fillText("NIGHTPLUME    ✦", 70, 80);
  g.fillStyle = "#faf7ff";
  g.font = "84px Title";
  g.fillText(lines[0].toUpperCase(), 70, 190, 900);
  g.font = "500 36px UI";
  rows.forEach((r, i) => {
    g.fillStyle = /^[AB] ·/.test(r) ? "#ddc5ff" : "#f8f6ff";
    g.fillText(r, 70, 265 + 62 * i, 910);
  });
  g.font = "500 29px UI";
  g.fillStyle = "#cdc6df";
  g.fillText(lines[lines.length - 1], 70, canvas.height - 53);
}
async function shareCanvas(canvas) {
  const name = "Nightplume-build.png";
  if (Capacitor.isNativePlatform()) {
    const path = "nightplume-" + Date.now() + ".png",
      directory = Directory.Cache;
    try {
      const { uri } = await Filesystem.writeFile({
        directory,
        path,
        data: canvas.toDataURL().split(",")[1],
      });
      await Share.share({ title: "Nightplume", files: [uri] });
    } finally {
      await Filesystem.deleteFile({ directory, path }).catch(() => {});
    }
  } else {
    const file = new File([await new Promise((r) => canvas.toBlob(r))], name, {
      type: "image/png",
    });
    if (navigator.canShare?.({ files: [file] }))
      return navigator.share({ files: [file] });
    const a = document.createElement("a");
    a.download = name;
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
}
export function sharePanel(x, a, b) {
  const fields = stats.filter(([k]) => present(a[k]) || present(b?.[k]));
  let lines;
  x.sheet(
    "Preview share card",
    '<canvas class="share" aria-label="Share card"></canvas>' +
      bar("<b>Include stats</b>", act("copyCard", "Copy text", "Copy")) +
      '<div class="pair">' +
      fields.map(([k, label]) => check(label, k, true)).join("") +
      "</div><p>Gear, build names and selected stats are shared. Your profile and private notes stay here.</p>",
    async () => {
      try {
        await shareCanvas(canvas);
      } catch (e) {
        if (!/cancel|abort/i.test(e.message + e.name))
          throw Error(
            "Couldn’t share the image. Try copying the text instead.",
          );
        return false;
      }
    },
    Capacitor.isNativePlatform() || navigator.share
      ? "Share image"
      : "Save image",
  );
  const canvas = x.$(".share"),
    img = new Image();
  function refresh() {
    lines = publicLines(
      a,
      b,
      fields
        .filter(([k]) => x.$("dialog [name=" + k + "]").checked)
        .map(([k]) => k),
    );
    render(canvas, lines, img.naturalWidth ? img : null);
    canvas.setAttribute("aria-label", lines.join(". "));
  }
  x.$("dialog form").oninput = refresh;
  x.$("[data-a=copyCard]").onclick = (e) => {
    e.stopPropagation();
    x.copy(lines.join("\n"));
  };
  img.onload = () => {
    if (canvas.isConnected) refresh();
  };
  img.src = skyline;
  refresh();
}
