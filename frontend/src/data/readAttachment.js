export function readAttachment(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      name: file.name,
      type: file.type,
      size: file.size,
      data: reader.result,
    });
    reader.onerror = () => reject(new Error("Foto gagal dibaca. Pilih ulang file."));
    reader.readAsDataURL(file);
  });
}
