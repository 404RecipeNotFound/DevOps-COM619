//turns a picked file into a data URL, for previews and for sending images to the API as Base64
export const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Could not read that image, please try another.'))
    reader.readAsDataURL(file)
  })
