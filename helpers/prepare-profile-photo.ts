import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";
import { Platform } from "react-native";

import { ProfilePhotoError } from "@/helpers/profile-photos";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_CONVERTED_EDGE = 2400;
const acceptedFormats = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function prepareProfilePhoto(asset: ImagePickerAsset) {
  const nativeFile = Platform.OS === "web" ? undefined : new File(asset.uri);
  const original = asset.file ?? nativeFile;
  const originalType = asset.mimeType || original?.type || "";
  let contentType = originalType;
  let body: ArrayBuffer;

  if (original && acceptedFormats.has(originalType) && original.size <= MAX_IMAGE_BYTES) {
    body = await original.arrayBuffer();
  } else {
    // The media Worker accepts JPEG, PNG, and WebP. Convert formats such as HEIC when possible.
    const editor = ImageManipulator.manipulate(asset.uri);
    try {
      if (Math.max(asset.width, asset.height) > MAX_CONVERTED_EDGE) {
        editor.resize(asset.width >= asset.height
          ? { width: MAX_CONVERTED_EDGE }
          : { height: MAX_CONVERTED_EDGE });
      }

      const image = await editor.renderAsync();
      try {
        const { uri } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
        body = Platform.OS === "web"
          ? await readBrowserImage(uri)
          : await readConvertedFile(uri);
        contentType = "image/jpeg";
      } finally {
        image.release();
      }
    } catch {
      throw new ProfilePhotoError("This photo couldn’t be opened. Try a JPEG, PNG, or WebP image.");
    } finally {
      editor.release();
    }
  }

  if (body.byteLength === 0) throw new ProfilePhotoError("This photo is empty. Choose another image.");
  if (body.byteLength > MAX_IMAGE_BYTES) throw new ProfilePhotoError("Choose a photo smaller than 15 MB.");

  return { body, contentType };
}

async function readBrowserImage(uri: string) {
  try {
    return await (await fetch(uri)).arrayBuffer();
  } finally {
    if (uri.startsWith("blob:")) URL.revokeObjectURL(uri);
  }
}

async function readConvertedFile(uri: string) {
  const file = new File(uri);
  try {
    return await file.arrayBuffer();
  } finally {
    if (file.exists) file.delete();
  }
}
