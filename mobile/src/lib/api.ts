export interface PickedImage {
  uri: string
  name: string
  type: string
}

/** Appends a picked image in the shape React Native's FormData expects. */
export function appendImage(formData: FormData, image: PickedImage) {
  // @ts-expect-error React Native FormData accepts { uri, name, type } for files.
  formData.append('image', { uri: image.uri, name: image.name, type: image.type })
}
