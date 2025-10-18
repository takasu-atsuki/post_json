import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import SuccessButton from '../atom/SuccessButton';
import { FileObject } from '../util/util';
import type { Result } from '../type';

export default function APICheckContent({
  setResult,
  setIsLoading,
  setSrtFile,
}: {
  setResult: React.Dispatch<React.SetStateAction<Result>>;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
  setSrtFile: React.Dispatch<React.SetStateAction<string>>;
}) {
  const [srcFile, setSrcFile] = useState<FileObject | null>(null);
  const [trgFile, setTrgFile] = useState<FileObject | null>(null);
  const [endCheck, setEndCheck] = useState<boolean>(false);
  const [srcFileError, setSrcFileError] = useState<string>('');
  const [trgFileError, setTrgFileError] = useState<string>('');

  const [btDis, setBtDis] = useState(false);

  async function apiCheck(src_file: FileObject, trg_file: FileObject) {
    setBtDis(true);
    setIsLoading(true);
    const result: [string] = await invoke('api_check', {
      src_file: { file_name: src_file.file_name, content: src_file.content },
      trg_file: { file_name: trg_file.file_name, content: trg_file.content },
    });
    setResult(result);
    setIsLoading(false);
    setBtDis(false);
  }

  return (
    <div className="flex flex-col gap-3 col-span-1 mr-1" id="greet-form">
      <div>
        <h2
          className={`text-lg font-bold text-indigo-400 tracking-wider mb-1 mt-2 ${
            srcFileError !== '' && 'text-red-400'
          }`}
        >
          SOURCE FILE
        </h2>
        <div
          className={`${
            srcFileError !== '' && 'outline-3 outline-red-400 rounded-xl'
          }`}
        >
          <input
            id="source-file"
            type="file"
            className={`px-4 py-2 text-center w-full bg-slate-200 rounded-md hover:bg-slate-300 ${
              srcFileError !== '' && 'text-red-400'
            }`}
            accept="txt"
            onChange={(e) => {
              if (e.target.files !== null) {
                const reader = new FileReader();
                reader.addEventListener('load', () => {
                  try {
                    if (typeof reader.result === 'string') {
                      JSON.parse(reader.result);
                      setSrcFile(
                        // biome-ignore lint/style/noNonNullAssertion: <explanation>
                        new FileObject(e.target.files![0].name, reader.result)
                      );
                      setSrcFileError('');
                    }
                  } catch (e) {
                    setSrcFile(null);
                    setSrcFileError('File contents are invalid');
                  }
                });
                reader.readAsText(e.target.files[0]);
              }
            }}
          />
        </div>
        {srcFileError !== '' && (
          <p className="text-red-400 mt-2 text-xs font-extrabold mx-2">
            {srcFileError}
          </p>
        )}
      </div>
      <div>
        <h2
          className={`text-lg font-bold text-indigo-400 tracking-wider mb-1 mt-2 ${
            trgFileError !== '' && 'text-red-400'
          }`}
        >
          TARGET FILE
        </h2>
        <div
          className={`${
            trgFileError !== '' && 'outline-3 outline-red-400 rounded-xl'
          }`}
        >
          <input
            id="target-file"
            type="file"
            className={`text-center w-full px-4 py-2 bg-slate-200 rounded-md hover:bg-slate-300 ${
              trgFileError !== '' && 'text-red-400'
            }`}
            accept="txt"
            onChange={(e) => {
              if (e.target.files !== null) {
                const reader = new FileReader();
                reader.addEventListener('load', () => {
                  try {
                    if (typeof reader.result === 'string') {
                      JSON.parse(reader.result);
                      setTrgFile(
                        // biome-ignore lint/style/noNonNullAssertion: <explanation>
                        new FileObject(e.target.files![0].name, reader.result)
                      );
                      setTrgFileError('');
                    }
                  } catch (e) {
                    setTrgFile(null);
                    setTrgFileError('File contents are invalid');
                  }
                });
                reader.readAsText(e.target.files[0]);
              }
            }}
          />
        </div>
        {trgFileError !== '' && (
          <p className="text-red-400 mt-2 text-xs font-extrabold mx-2">
            {trgFileError}
          </p>
        )}
      </div>
      <div className="flex flex-row justify-end mt-2">
        <SuccessButton
          disabledBool={srcFile === null || trgFile === null || btDis}
          pushFunction={async (
            e: React.MouseEvent<HTMLButtonElement, MouseEvent>
          ) => {
            e.preventDefault();
            e.stopPropagation();
            if (srcFile !== null && trgFile !== null) {
              await apiCheck(srcFile, trgFile);
              setEndCheck(true);
            }
          }}
          message="CHECK"
        />
      </div>
      {endCheck && srcFile !== null && trgFile !== null && (
        <div className="fixed bottom-0 left-0">
          <label htmlFor="sort-file" className="ml-2 text-indigo-400 font-bold">
            FILTER
          </label>
          <label htmlFor="">：</label>
          <select
            name="sort-file"
            id="sort-file"
            className="outline-none mb-2 bg-slate-200 hover:outline-2"
            onChange={(e) => setSrtFile(e.target.value)}
          >
            <option value="">--</option>
            <option value={srcFile.file_name}>{srcFile.file_name}</option>
            <option value={trgFile.file_name}>{trgFile.file_name}</option>
          </select>
        </div>
      )}
    </div>
  );
}
