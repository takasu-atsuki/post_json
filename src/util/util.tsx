export class FileObject {
  file_name: string;
  content: string | ArrayBuffer | null;
  constructor(fileName: string, fileContent: string | ArrayBuffer | null) {
    this.file_name = fileName;
    this.content = fileContent;
  }
}

//TODO バッファ使用のためレンダリング処理が先に動く(改良予定)
export const file_read = (
  file: File | null,
  setFunction: React.Dispatch<React.SetStateAction<FileObject | null>>
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
): any => {
  if (file !== null) {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (
        typeof reader.result === 'string' &&
        reader.result.startsWith('{') &&
        reader.result.endsWith('}')
      ) {
        console.log(reader.result);
        setFunction(new FileObject(file.name, reader.result));
      }
    });
    reader.readAsText(file);
  }
};
