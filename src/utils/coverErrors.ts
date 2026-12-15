export const errorText = {
  type:["Выберите изображение в формате JPG, PNG или WebP.", "Choose a JPG, PNG or WebP image."],
  size:["Файл пуст или больше 20 МиБ. Сохраните уменьшенную копию.", "Empty file or over 20 MiB. Export a smaller copy."],
  dimensions:["Сохраните копию до 40 Мп и не более 16 000 пикселей по каждой стороне.", "Use an image up to 40 MP and 16,000 px on either side."],
  animated:["Сохраните статичный кадр. Анимация не поддерживается.", "Export a still frame. Animations are not supported."],
  decode:["Не удалось прочитать файл. Экспортируйте его заново в JPG или PNG.", "Could not read the file. Export a new JPG or PNG."],
  browser:["Браузер не поддерживает обработку изображения. Откройте страницу в современном браузере.", "Image processing is unavailable. Try a current browser."],
  download:["Не удалось скачать PNG. Попробуйте ещё раз.", "Could not download the PNG. Please retry."],
  multiple:["Выберите один файл за раз. Загрузите следующий для сравнения.", "Choose one image at a time. Load another one to compare."],
};
export type ErrorKey = keyof typeof errorText;
export const isKnown = (key:string):key is ErrorKey=>Object.hasOwn(errorText,key);
