import jsPDF from "jspdf";

const sizes = {
  phone: [108, 192], watch: [45, 45], tablet: [210, 297],
  laptop: [297, 210], monitor: [297, 210]
};

export async function downloadWallpaperPdf(imageUrl, title, device) {
  const [w, h] = sizes[device] || sizes.phone;
  const pdf = new jsPDF({orientation: w > h ? "landscape" : "portrait", unit: "mm", format: [w, h]});
  const image = await loadImage(imageUrl);
  const ratio = Math.max(w / image.width, h / image.height);
  const iw = image.width * ratio, ih = image.height * ratio;
  pdf.addImage(image, "JPEG", (w-iw)/2, (h-ih)/2, iw, ih, undefined, "FAST");
  pdf.save(`${safeName(title)}-${device}-wallpaper.pdf`);
}
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => resolve(img); img.onerror = reject; img.src = url;
  });
}
function safeName(value) { return (value || "wallpaper").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase(); }