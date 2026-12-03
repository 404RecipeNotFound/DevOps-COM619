//turns a picked file into a data URL, used by the mocks so images can be kept in localStorage instead of on a server
export const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Could not read that image, please try another.'))
    reader.readAsDataURL(file)
  })
