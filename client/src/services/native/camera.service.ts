import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

export async function takePhoto() {
  const image = await Camera.getPhoto({
    quality: 80,
    allowEditing: false,
    resultType: CameraResultType.Base64,
    source: CameraSource.Camera,
  });
  return image;
}

export async function pickFromGallery() {
  const image = await Camera.getPhoto({
    quality: 80,
    allowEditing: false,
    resultType: CameraResultType.Base64,
    source: CameraSource.Photos,
  });
  return image;
}
