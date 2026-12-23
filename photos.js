/* Meeting photo: validation, resize + JPEG compression, camera permission, upload adapter.
   The project has no real file storage yet, so `store` below is the one place to swap for it:
   upload(blob) -> { id, url }, remove(id). Here files live as object URLs for the lifetime of the page. */
(function (root) {
  "use strict";
  const MAX_SIDE = 1600, MAX_BYTES = 5 * 1024 * 1024, QUALITIES = [0.8, 0.7, 0.6, 0.5];
  const TYPES = ["image/jpeg", "image/png", "image/heic", "image/heif"], EXT = /\.(jpe?g|png|heic|heif)$/i;
  class PhotoError extends Error { constructor(code, message) { super(message); this.code = code; } }

  const fitSize = (w, h, max = MAX_SIDE) => { const k = Math.min(1, max / Math.max(w, h)); return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }; };
  const isHeic = (f) => /heic|heif/i.test(f.type || "") || /\.(heic|heif)$/i.test(f.name || "");
  function checkFormat(f) {
    const t = (f.type || "").toLowerCase();
    const ok = TYPES.includes(t) || ((!t || t === "application/octet-stream") && EXT.test(f.name || ""));
    if (!ok) throw new PhotoError("format", "Этот формат не подойдёт. Выбери фото в JPEG, PNG или HEIC");
  }

  async function decode(file) {
    try {
      if (typeof createImageBitmap === "function") return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch (e) { /* fall through to <img> */ }
    return await new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("decode")); };
      img.src = url;
    });
  }
  /* -> { blob, width, height }: long side <= 1600 px, JPEG ~80 %, <= 5 MB after compression */
  async function prepare(file) {
    checkFormat(file);
    let src;
    try { src = await decode(file); }
    catch (e) { throw new PhotoError("decode", isHeic(file) ? "Этот браузер не открывает HEIC. Выбери JPEG или PNG" : "Не удалось открыть фото. Попробуй другое"); }
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height, { w, h } = fitSize(sw, sh);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(src, 0, 0, w, h);
    if (src.close) src.close();
    for (const q of QUALITIES) {
      const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", q));
      if (blob && blob.size <= MAX_BYTES) return { blob, width: w, height: h };
    }
    throw new PhotoError("size", "Фото слишком тяжёлое: после сжатия больше 5 МБ. Выбери другое");
  }

  /* Ask for the camera before opening it, so a refusal can be explained. Resolves when allowed (or when the browser has no such API). */
  async function requestCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    try { (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach((t) => t.stop()); }
    catch (e) {
      const n = e && e.name;
      if (n === "NotAllowedError" || n === "SecurityError" || n === "PermissionDeniedError") throw new PhotoError("camera_denied", "Нет доступа к камере. Разреши его в настройках браузера или выбери фото из галереи");
      if (n === "NotFoundError" || n === "DevicesNotFoundError") throw new PhotoError("camera_missing", "Камера не найдена. Выбери фото из галереи");
      throw new PhotoError("camera", "Не получилось открыть камеру. Выбери фото из галереи");
    }
  }

  /* ---- upload adapter (stand-in for the project's file storage) ---- */
  const files = new Map(); let seq = 0;
  const store = {
    async upload(blob) {
      await new Promise((r) => setTimeout(r, 700));
      /* demo: open with ?failupload to see the error state, the retry then succeeds */
      if (typeof location !== "undefined" && /[?&]failupload\b/.test(location.search) && !store.failedOnce) { store.failedOnce = true; throw new PhotoError("upload", "Не получилось загрузить фото. Проверь соединение"); }
      const id = "ph" + ++seq + "_" + Date.now(), url = URL.createObjectURL(blob);
      files.set(id, url); return { id, url };
    },
    async remove(id) { const u = files.get(id); if (u) { URL.revokeObjectURL(u); files.delete(id); } },
    count: () => files.size,
  };

  const api = { MAX_SIDE, MAX_BYTES, PhotoError, fitSize, checkFormat, isHeic, prepare, requestCamera, store };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Photos = api;
})(typeof window !== "undefined" ? window : globalThis);
