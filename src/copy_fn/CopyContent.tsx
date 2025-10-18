import { FileObject } from '../util/util';
import { useState } from 'react';
import SuccessButton from '../atom/SuccessButton';
import { invoke } from '@tauri-apps/api/core';
import type { Result } from '../type';

export default function CopyContent({
  setResult,
  setIsLoading,
}: {
  setResult: React.Dispatch<React.SetStateAction<Result>>;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [trgFile, setTrgFile] = useState<FileObject | null>(null);
  const [trgFileError, setTrgFileError] = useState<string>('');
  const [btDis, setBtDis] = useState(false);

  const copy_fn = async () => {
    setBtDis(true);
    setIsLoading(true);
    await invoke('copy_fn', {
      content: trgFile?.content,
    });
    setResult('COPY COMPLETED');
    setIsLoading(false);
    setBtDis(false);
  };

  return (
    <div className="flex flex-col gap-3 content-center">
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
                  if (
                    typeof reader.result === 'string' &&
                    reader.result.startsWith('{') &&
                    reader.result.endsWith('}')
                  ) {
                    setTrgFile(
                      // biome-ignore lint/style/noNonNullAssertion: <explanation>
                      new FileObject(e.target.files![0].name, reader.result)
                    );
                    setTrgFileError('');
                  } else {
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
      <div className="flex mt-2 justify-end">
        <SuccessButton
          disabledBool={trgFile === null || btDis}
          pushFunction={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            await copy_fn();
          }}
          message="Copy"
        />
      </div>
    </div>
  );
}
