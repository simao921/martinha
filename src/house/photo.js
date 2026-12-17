// Reduz a foto a 360px de largura antes de a guardar
export const shrink = (file) => new Promise((resolve, reject) => {
  const image = new Image();
  const url = URL.createObjectURL(file);
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = Math.round((360 * image.height) / image.width);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    resolve(canvas.toDataURL('image/jpeg', 0.8));
  };
  image.onerror = () => {
    URL.revokeObjectURL(url);
    reject(new Error('Não foi possível ler a foto.'));
  };
  image.src = url;
});
