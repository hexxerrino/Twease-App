import { authApiFetch, responseError } from "@/helpers/api";

const PHOTOS_PATH = "/api/users/me/images";

export type ProfilePhoto = {
  imageKey: string;
  position: number;
};

export type ProfileGallery = {
  images: ProfilePhoto[];
  maxImages: number;
};

export class ProfilePhotoError extends Error {}

const photoPath = (imageKey: string) => `${PHOTOS_PATH}/${encodeURIComponent(imageKey)}`;

export async function fetchProfilePhotos(signal?: AbortSignal): Promise<ProfileGallery> {
  const response = await authApiFetch(PHOTOS_PATH, { signal });
  if (!response.ok) throw responseError(response);

  return response.json();
}

export async function fetchProfilePhoto(userId: string, imageKey: string, signal?: AbortSignal): Promise<string> {
  const path = `/api/images/${encodeURIComponent(userId)}/${encodeURIComponent(imageKey)}`;
  const response = await authApiFetch(path, { signal });
  if (!response.ok) throw responseError(response);

  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read the photo."));
    };

    reader.onerror = () => reject(reader.error ?? new Error("Could not read the photo."));

    reader.readAsDataURL(blob);
  });
}

export async function uploadProfilePhoto(body: ArrayBuffer, contentType: string): Promise<void> {
  const response = await authApiFetch(PHOTOS_PATH, {
    method: "POST",
    headers: { "Content-Type": contentType },
    body,
  });
  if (response.ok) return;

  if (response.status === 413) throw new ProfilePhotoError("Choose a photo smaller than 15 MB.");
  if (response.status === 415 || response.status === 422) {
    throw new ProfilePhotoError("This photo couldn’t be processed. Choose another image.");
  }

  if (response.status === 409) {
    const result = await response.json().catch(() => null);
    if (result?.error === "image_limit_reached") {
      throw new ProfilePhotoError("Your gallery is full. Remove a photo or wait for other uploads to finish.");
    }

    throw new ProfilePhotoError("The gallery changed while uploading. Try adding the photo again.");
  }

  throw responseError(response);
}

export async function moveProfilePhoto(imageKey: string, position: number): Promise<void> {
  const response = await authApiFetch(`${photoPath(imageKey)}/position`, {
    method: "PATCH",
    body: JSON.stringify({ position }),
  });
  if (!response.ok) throw responseError(response);
}

export async function deleteProfilePhoto(imageKey: string): Promise<void> {
  const response = await authApiFetch(photoPath(imageKey), { method: "DELETE" });
  if (!response.ok) throw responseError(response);
}
