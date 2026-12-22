// Uloženie súboru z prehliadača – jediné miesto pre všetky exporty (protokoly, programy, úlohy, modely).

// stiahne Blob pod daným menom; odkaz sa vloží do dokumentu (Firefox ho inak ignoruje) a URL sa uvoľní s oneskorením
export function downloadBlob(blob, name, revokeMs = 4000) {
  if (!blob) return;
  const url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), revokeMs);
}

// text (alebo objekt → JSON) ako súbor s kódovaním UTF-8
export function downloadText(data, name, type = 'application/json') {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), name);
}
