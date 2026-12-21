"use client";

import Image from "next/image";
import { useState, type ChangeEvent } from "react";
import { ImagePlus, Star, X } from "lucide-react";
import {
  MAX_PROPERTY_IMAGE_SIZE,
  deletePropertyImages,
  uploadPropertyImage,
} from "@/lib/properties";

const MAX_PROPERTY_PHOTOS = 8;
const MAX_IMAGE_WIDTH = 1600;

type GalleryImage = {
  url: string;
  previewUrl: string;
  isSaved: boolean;
};

type MultiImageUploaderProps = {
  userId: string;
  initialImages?: string[];
  minImages?: number;
  onChange: (images: string[]) => void;
  onUploadStateChange?: (isUploading: boolean) => void;
  onRemovedSavedImagesChange?: (images: string[]) => void;
};

function compressImage(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const sourceUrl = URL.createObjectURL(file);
    const source = new window.Image();

    source.onload = () => {
      try {
        const scale = Math.min(1, MAX_IMAGE_WIDTH / source.naturalWidth);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));

        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Your browser could not prepare this image.");
        }
        context.drawImage(source, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob?.type === "image/webp") {
              const filename = file.name.replace(/\.[^.]+$/, "") || "property";
              resolve(
                new File([webpBlob], `${filename}.webp`, {
                  type: "image/webp",
                  lastModified: Date.now(),
                }),
              );
              URL.revokeObjectURL(sourceUrl);
              return;
            }

            canvas.toBlob(
              (jpegBlob) => {
                URL.revokeObjectURL(sourceUrl);
                if (!jpegBlob) {
                  reject(new Error("Your browser could not compress this image."));
                  return;
                }

                const filename = file.name.replace(/\.[^.]+$/, "") || "property";
                resolve(
                  new File([jpegBlob], `${filename}.jpg`, {
                    type: "image/jpeg",
                    lastModified: Date.now(),
                  }),
                );
              },
              "image/jpeg",
              0.8,
            );
          },
          "image/webp",
          0.8,
        );
      } catch (error) {
        URL.revokeObjectURL(sourceUrl);
        reject(
          error instanceof Error
            ? error
            : new Error("Unable to process this image."),
        );
      }
    };

    source.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error(`Unable to read ${file.name} as an image.`));
    };
    source.src = sourceUrl;
  });
}

export default function MultiImageUploader({
  userId,
  initialImages = [],
  minImages = 0,
  onChange,
  onUploadStateChange,
  onRemovedSavedImagesChange,
}: MultiImageUploaderProps) {
  const [images, setImages] = useState<GalleryImage[]>(() =>
    initialImages.map((url) => ({ url, previewUrl: url, isSaved: true })),
  );
  const [removedSavedImages, setRemovedSavedImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  function updateImages(nextImages: GalleryImage[]) {
    setImages(nextImages);
    onChange(nextImages.map((image) => image.url));
  }

  async function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    setErrorMessage("");

    if (images.length + selectedFiles.length > MAX_PROPERTY_PHOTOS) {
      setErrorMessage(
        `You can add up to ${MAX_PROPERTY_PHOTOS} photos per property.`,
      );
      return;
    }

    const unsupportedFile = selectedFiles.find(
      (file) => !file.type.startsWith("image/"),
    );
    if (unsupportedFile) {
      setErrorMessage(`${unsupportedFile.name} is not a supported image.`);
      return;
    }

    setIsUploading(true);
    onUploadStateChange?.(true);
    let nextImages = images;
    const uploadErrors: string[] = [];

    try {
      for (const file of selectedFiles) {
        try {
          const compressedFile = await compressImage(file);
          if (compressedFile.size > MAX_PROPERTY_IMAGE_SIZE) {
            throw new Error(
              `${file.name} is still larger than 10 MB after compression.`,
            );
          }

          const publicUrl = await uploadPropertyImage(compressedFile, userId);
          nextImages = [
            ...nextImages,
            {
              url: publicUrl,
              previewUrl: publicUrl,
              isSaved: true,
            },
          ];
          updateImages(nextImages);
        } catch (error) {
          uploadErrors.push(
            error instanceof Error
              ? error.message
              : `Unable to upload ${file.name}.`,
          );
        }
      }
    } finally {
      setIsUploading(false);
      onUploadStateChange?.(false);
    }

    if (uploadErrors.length > 0) {
      setErrorMessage(uploadErrors.join(" "));
    }
  }

  function setAsCover(index: number) {
    if (index === 0) {
      return;
    }

    const nextImages = [...images];
    const [coverImage] = nextImages.splice(index, 1);
    nextImages.unshift(coverImage);
    updateImages(nextImages);
  }

  function removeImage(index: number) {
    if (images.length <= minImages) {
      setErrorMessage("Keep at least one property photo.");
      return;
    }

    const removedImage = images[index];
    const nextImages = images.filter((_, imageIndex) => imageIndex !== index);
    updateImages(nextImages);

    if (removedImage.isSaved) {
      if (onRemovedSavedImagesChange) {
        const nextRemoved = [
          ...new Set([...removedSavedImages, removedImage.url]),
        ];
        setRemovedSavedImages(nextRemoved);
        onRemovedSavedImagesChange(nextRemoved);
      } else {
        void deletePropertyImages([removedImage.url], userId).catch((error) => {
          setErrorMessage(
            error instanceof Error
              ? `Photo removed from this form, but Storage cleanup failed: ${error.message}`
              : "Photo removed from this form, but Storage cleanup failed.",
          );
        });
      }
    }
  }

  return (
    <fieldset className="sm:col-span-2">
      <legend className="text-xs font-semibold text-[#46544c]">
        Property photos
      </legend>
      <p className="mt-1 text-[11px] font-normal text-[#89938d]">
        Select up to 8 photos. Images are resized to 1600px and compressed
        before upload.
      </p>

      <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#b8c9bc] bg-[#f7faf7] px-4 py-3 text-sm font-semibold text-[#315d4c] transition hover:bg-[#f1f6f1]">
        <ImagePlus size={17} />
        {isUploading ? "Preparing and uploading photos..." : "Choose photos"}
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={isUploading || images.length >= MAX_PROPERTY_PHOTOS}
          onChange={handleSelect}
          className="sr-only"
        />
      </label>

      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <div
              key={`${image.url}-${index}`}
              className="overflow-hidden rounded-xl border border-[#e4e9e5] bg-white"
            >
              <div className="relative aspect-[4/3] bg-[#e8ede8]">
                <Image
                  src={image.previewUrl}
                  alt={`Property photo ${index + 1}`}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover"
                />
                {index === 0 && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#214f40] px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                    <Star size={11} fill="currentColor" />
                    Cover
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 p-2">
                <button
                  type="button"
                  onClick={() => setAsCover(index)}
                  disabled={index === 0 || isUploading}
                  className="truncate rounded-md px-2 py-1 text-[11px] font-semibold text-[#315d4c] transition hover:bg-[#f1f6f1] disabled:cursor-default disabled:opacity-50"
                >
                  {index === 0 ? "Cover photo" : "Set as Cover"}
                </button>
                <button
                  type="button"
                  aria-label={`Remove photo ${index + 1}`}
                  onClick={() => removeImage(index)}
                  disabled={isUploading}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#77827b] transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {errorMessage && (
        <p role="alert" className="mt-3 text-xs text-red-700">
          {errorMessage}
        </p>
      )}
    </fieldset>
  );
}
