let points;
export function drawMeter(canvas, progress, t = 1.4, flash = 0) {
  const output = canvas;
  canvas = document.createElement("canvas");
  canvas.width = 1360;
  canvas.height = 390;
  const g = canvas.getContext("2d"),
    tau = Math.PI * 2,
    clamp = (x) => Math.min(1, Math.max(0, x));
  g.lineCap = "round";
  g.lineJoin = "round";
  function path(ctx, d, color, w = 0) {
    const p = typeof d === "string" ? new Path2D(d) : d;
    if (w) {
      ctx.lineWidth = w;
      ctx.strokeStyle = color;
      ctx.stroke(p);
    } else {
      ctx.fillStyle = color;
      ctx.fill(p);
    }
  }
  function halo(ctx, x, y, r, color, squash = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squash);
    let grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = grad;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();
  }
  function star(ctx, x, y, s, c) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    path(
      ctx,
      "M0 -1.4 Q.055 -.09 .85 0 Q.055 .09 0 1.4 Q-.055 .09 -.85 0 Q-.055 -.09 0 -1.4",
      c,
    );
    ctx.restore();
  }
  const branch =
    "M7 301 Q38 328 117 330 L219 334 264 332 Q295 304 344 317 L398 329 Q425 319 467 335 L583 343 Q624 343 670 324 Q735 299 805 312 Q842 317 867 339 L932 345 Q956 334 1008 345 L1069 341 1119 327 Q1195 335 1277 314 L1351 295";
  const branches = [
    [branch, 9],
    [
      "M95 329 Q129 314 143 292 L185 275 207 256 M207 332 Q216 302 257 288 L283 264 M430 329 L466 296 481 268 M468 335 Q490 321 520 289 L553 268 M476 296 L499 280",
      5,
    ],
    [
      "M481 337 Q509 302 556 313 L591 286 617 291 Q644 279 660 252 L694 243 M585 343 L621 359 676 368 M801 312 L864 310 Q885 294 932 294 L987 268 1010 268 M867 339 Q873 314 908 318 L987 302 1060 305 M952 311 L1000 304 Q1021 278 1070 272 L1121 250",
      5,
    ],
    [
      "M7 242 L43 212 56 165 76 130 M44 212 L78 231 M51 186 L88 204 117 239 M468 239 L526 196 M533 269 Q576 201 613 117 M555 243 L614 207 648 157 M562 217 L585 145 591 84 M675 250 L722 203 795 146 831 119 M722 204 L733 160 M750 182 L803 167 871 193 M1181 259 Q1211 213 1249 189 L1309 160 1351 143 M1244 192 L1282 181",
      3.5,
    ],
  ];
  const wire =
    "M3 238 L16 227 28 234 47 239 62 237 96 222 118 223 132 237 153 239 181 225 Q210 217 243 231 L269 237 295 246 Q329 256 357 243 L382 246 399 237 426 241 457 250 472 246 503 255 524 250 544 268 Q568 235 597 239 L631 244 656 254 682 267 L710 260 746 240 789 242 827 262 852 269 Q894 248 918 254 L935 262 978 244 1000 245 1024 238 1055 249 1087 242 1119 247 1156 257 1186 257 1210 221 1254 186 1300 165 1351 143";
  const twigs =
    "M27 236 L48 221 69 237 103 243 127 235 M157 237 L187 240 215 233 M330 249 Q366 257 385 239 L418 236 444 245 M449 248 L479 217 M517 257 L545 250 M580 243 L621 209 M640 246 L669 220 M850 265 L886 248 M924 257 L970 228 M1017 240 L1047 225 M1073 243 L1136 224 M1098 246 L1144 244";
  function light(d, width, tint, blur) {
    g.save();
    g.shadowColor = tint;
    g.shadowBlur = blur;
    path(g, d, tint, width);
    g.restore();
  }
  function bird(t, flash) {
    g.save();
    g.translate(195, 240);
    g.scale(1, 1 + 0.012 * Math.cos(t * 3));
    g.translate(-195, -240);
    halo(g, 206, 136, 160, "#8acbff3e");
    const body =
      "M165 57 Q196 32 221 75 Q258 112 271 153 L308 204 291 200 312 230 278 215 317 272 305 266 329 299 303 286 317 308 260 252 Q230 242 212 223 Q184 201 172 164 Q139 128 151 90Z";
    g.save();
    g.shadowBlur = 16;
    g.shadowColor = "#9edfff";
    path(g, body, "#dbf6ff");
    g.restore();
    path(
      g,
      "M155 88 Q158 65 184 67 Q201 85 225 91 Q197 91 172 117 L166 153 Q143 114 155 88",
      "#b2d8fa",
    );
    path(
      g,
      "M196 100 Q230 86 252 138 L292 193 267 183 294 211 272 204 285 224 Q229 210 197 165 Q172 140 196 100",
      "#aeceef",
    );
    path(
      g,
      "M192 107 Q207 80 236 116 Q245 135 265 146 L236 137 265 169 234 152 253 181 221 155 228 170 Q185 146 192 107",
      "#fbfeff",
    );
    path(
      g,
      "M189 139 L215 183 255 217 M211 140 L254 194 288 216 M240 161 L273 197 M269 211 L309 270 M247 228 L295 279",
      "#f8ffff",
      5,
    );
    path(
      g,
      "M213 219 L209 233 192 228 M210 233 L222 239 M237 227 L241 240 228 248 M242 240 L258 245",
      "#eaffff",
      6,
    );
    g.translate(182, 75);
    g.rotate(-0.08 * Math.sin(t * 2) - 0.14 * flash);
    g.translate(-182, -75);
    path(
      g,
      "M150 102 Q144 80 163 56 Q175 21 214 30 L237 21 Q253 18 265 22 L235 40 217 55 223 81 196 71 206 86 Q188 67 171 87 L159 111Z",
      "#effeff",
    );
    path(g, "M215 36 L258 22 227 40 215 48Z", "#b0d8f3");
    path(g, "M191 45 Q202 39 209 42 Q203 52 191 45", "#435677");
    star(g, 202, 44, 3, "#fff5cd");
    g.restore();
  }
  if (!points) {
    const trace = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path",
    );
    trace.setAttribute("d", wire);
    points = [];
    const length = trace.getTotalLength();
    for (let i = 0; i < length; i += 0.5) {
      const p = trace.getPointAtLength(i);
      points[Math.round(p.x)] = p.y;
    }
    for (let j = 0; j <= 1352; j++) points[j] ??= points[j - 1] || 238;
  }
  g.save();
  g.translate(3, 0);
  g.scale(0.99, 1);
  let v = g.createLinearGradient(0, 0, 1350, 0);
  v.addColorStop(0, "#e3ffff");
  v.addColorStop(0.4, "#a1e1ff");
  v.addColorStop(0.75, "#b69bff");
  v.addColorStop(1, "#d0afff");
  for (let [d, w] of branches)
    path(g, d, w > 6 ? "#a4ccda" : "#92b6cd99", w * 1.65);
  light(branch, 6, "#c8f5ff", 6);
  path(g, wire, "#929ac499", 12);
  path(g, twigs, "#8494b86b", 3);
  const x = 1352 * clamp(progress);
  g.save();
  g.beginPath();
  g.rect(-40, -40, x + 40, 500);
  g.clip();
  g.shadowBlur = 14;
  g.shadowColor = "#77a3ff";
  path(g, wire, v, 16);
  path(g, twigs, v, 4);
  g.shadowBlur = 0;
  path(g, wire, "#f0edff9c", 3.5);
  path(g, branch, "#e0fffe", 8);
  g.restore();
  bird(t, flash);
  const y = points[Math.round(x)];
  halo(g, x, y, 87, "#c9adff63");
  halo(g, x, y, 32, "#effaffc9");
  star(g, x, y, 15 + 3 * Math.sin(t * 5) + flash * 20, "#ffffff");
  for (let j = 0; j < 10; j++) {
    let a = (t * 1.1 + j * 0.13) % 1;
    g.globalAlpha = (1 - a) * 0.8;
    star(
      g,
      x - a * 63 - 18 * Math.sin(j * 3),
      y - a * (54 + 6 * j),
      3 + 2 * Math.sin(j),
      "#dbeaff",
    );
  }
  g.globalAlpha = flash;
  light(wire, 5, "#eefaff", 14);
  g.restore();
  const w = Math.max(
    1,
    Math.round(
      output.getBoundingClientRect().width * (window.devicePixelRatio || 1),
    ),
  );
  output.width = w;
  output.height = Math.round((w * 390) / 1360);
  const out = output.getContext("2d");
  out.imageSmoothingEnabled = true;
  out.imageSmoothingQuality = "high";
  out.drawImage(canvas, 0, 0, output.width, output.height);
}

// Only animate while a real update is happening. Detached canvases stop
// on the next frame, including when a user taps multiple tasks quickly.
const running = new WeakMap();
export function fillMeter(canvas, from, to, duration = 390) {
  const last = running.get(canvas);
  if (last) {
    cancelAnimationFrame(last.frame);
    from = last.value;
    running.delete(canvas);
  }
  if (from === to || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return drawMeter(canvas, to);
  const start = performance.now();
  function frame(now) {
    if (!canvas.isConnected) return;
    if (document.hidden) {
      drawMeter(canvas, to);
      running.delete(canvas);
      return;
    }
    const p = Math.min(1, Math.max(0, (now - start) / duration));
    const value = from + (to - from) * (1 - (1 - p) ** 3);
    drawMeter(
      canvas,
      value,
      1.4 + p,
      to === 1 ? Math.sin(Math.PI * p) * 0.6 : 0,
    );
    if (p < 1)
      running.set(canvas, { frame: requestAnimationFrame(frame), value });
    else running.delete(canvas);
  }
  frame(start);
}
