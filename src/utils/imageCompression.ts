export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

const MAX_BYTES = 500 * 1024; // 500 Ko max server limit (Séance 4)

function estimateDataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] ?? '';
  return Math.ceil((base64.length * 3) / 4);
}

/**
 * Compresse une image côté client via Canvas JPEG (maxWidth 1280px, qualité 0.7)
 * et vérifie le plafond serveur de 500 Ko.
 */
export async function compressIncidentPhoto(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Veuillez sélectionner un fichier image valide (JPG, PNG, WebP).');
  }

  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Impossible de lire l'image sélectionnée."));
      element.src = imageUrl;
    });

    const maxWidth = 1280;
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Contexte graphique indisponible pour la compression.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.7;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    let compressedBytes = estimateDataUrlBytes(dataUrl);

    // Passe adaptative si légèrement au-dessus de 500 Ko
    while (compressedBytes > MAX_BYTES && quality > 0.35) {
      quality = Number((quality - 0.1).toFixed(2));
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      compressedBytes = estimateDataUrlBytes(dataUrl);
    }

    if (compressedBytes > MAX_BYTES) {
      throw new Error(
        `Photo trop lourde même après compression (${Math.round(compressedBytes / 1024)} Ko > 500 Ko).`
      );
    }

    return {
      dataUrl,
      originalBytes: file.size,
      compressedBytes,
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}
