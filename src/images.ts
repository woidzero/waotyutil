import { Logger } from "./utils/logger";

const log = new Logger("image-processor");

export function processImage(
  settings: { maxSize: number; quality: number; targetBytes: number },
  blob: Blob,
): Promise<Blob> {
  log.debug("starting image processing...");
  return new Promise((resolve, reject) => {
    const img = document.createElement("img");
    const url = URL.createObjectURL(blob);

    img.onload = () => {
      URL.revokeObjectURL(url);

      try {
        let width = img.width;
        let height = img.height;

        log.debug(`original dimensions: ${width}x${height}`);

        if (width > settings.maxSize || height > settings.maxSize) {
          if (width > height) {
            height = Math.round((height * settings.maxSize) / width);
            width = settings.maxSize;
          } else {
            width = Math.round((width * settings.maxSize) / height);
            height = settings.maxSize;
          }
          log.debug(`resized dimensions to fit max limit: ${width}x${height}`);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Unable to create image processing canvas.");

        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let currentQuality = settings.quality;
        let attempts = 0;

        const tryCompress = (): void => {
          attempts++;
          try {
            canvas.toBlob(
              (resultBlob) => {
                if (!resultBlob) {
                  reject(new Error("Image compression did not produce a file."));
                  return;
                }

                log.debug(
                  `attempt ${attempts}: Quality = ${currentQuality.toFixed(2)}, Size = ${(resultBlob.size / 1024).toFixed(2)} KB (Target: ${(settings.targetBytes / 1024).toFixed(2)} KB)`,
                );

                if (resultBlob.size <= settings.targetBytes) {
                  log.debug("compression completed successfully.");
                  resolve(resultBlob);
                  return;
                }

                if (currentQuality <= 0.4) {
                  reject(
                    new Error(
                      "Unable to compress image below the selected size limit.",
                    ),
                  );
                  return;
                }

                currentQuality = Math.max(
                  0.4,
                  Number((currentQuality - 0.1).toFixed(2)),
                );
                tryCompress();
              },
              "image/jpeg",
              currentQuality,
            );
          } catch (error) {
            reject(error);
          }
        };

        tryCompress();
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to load image for compression."));
    };

    img.src = url;
  });
}
