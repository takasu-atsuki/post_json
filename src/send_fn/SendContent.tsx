import { FileObject } from '../util/util';
import { useState, useContext } from 'react';
import SuccessButton from '../atom/SuccessButton';
import { invoke } from '@tauri-apps/api/core';
import {
  type Result,
  type SendHistories,
  isSendResponse,
  type ResponseDetail,
} from '../type';
import { UserContext, SendParameterContext } from '../util/Context';

class SendParameter {
  read_parameters: FileObject | null;
  send_url: string;
  del_key_parameters_list: string[] | null;
  repeat_count: number;
  unique_id_key_name: string | null;
  compare_parameters: FileObject | null;
  constructor(
    read_parameters: FileObject | null,
    send_url: string,
    del_key_parameters_list: string[] | null,
    repeat_count: number,
    unique_id_key_name: string | null,
    compare_parameters: FileObject | null
  ) {
    this.read_parameters = read_parameters;
    this.send_url = send_url;
    this.del_key_parameters_list = del_key_parameters_list;
    this.repeat_count = repeat_count;
    this.unique_id_key_name = unique_id_key_name;
    this.compare_parameters = compare_parameters;
  }
}

export default function SendContent({
  setResult,
  setIsLoading,
  setSendParameter,
  sendHistories,
  setSendHistories,
}: {
  setResult: React.Dispatch<React.SetStateAction<Result>>;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
  setSendParameter: React.Dispatch<React.SetStateAction<string>>;
  sendHistories: SendHistories | null;
  setSendHistories: React.Dispatch<React.SetStateAction<SendHistories | null>>;
}) {
  const [trgFile, setTrgFile] = useState<FileObject | null>(null);
  const [compareFile, setCompareFile] = useState<FileObject | null>(null);
  const [returnCount, setReturnCount] = useState(1);
  const [url, setUrl] = useState('');
  const [delKey, setDelKey] = useState<string[] | null>(null);
  const [uniqueIDFlg, setUniqueIDFlg] = useState(false);
  const [compareFlg, setCompareFlg] = useState(false);
  const [idKeyName, setIdKeyName] = useState<string | null>(null);
  const [disFlg, setDisFlg] = useState(false);
  const user = useContext(UserContext);
  const choice_send_parameter = useContext(SendParameterContext);
  const [kind, setKind] = useState('');
  const [urlError, setUrlError] = useState<string>('');
  const [jsonError, setJsonError] = useState<string>('');
  const [jsonParameter, setJsonParameter] = useState<ResponseDetail | null>(
    null
  );
  const [deleteKeyError, setDeleteKeyError] = useState<string>('');
  const [duplicateKeyError, setDuplicateKeyError] = useState<string>('');
  const [compareFileError, setCompareFileError] = useState<string>('');

  const send_fn = async (send_parameter: SendParameter) => {
    setDisFlg(true);
    setIsLoading(true);
    let res: Result | null = null;
    if (user !== null) {
      res = await invoke('send_fn', {
        frontend_parameter: send_parameter,
        user,
      });
    }
    setResult(res);
    sendHistories !== null &&
      Object.keys(sendHistories).map((key) => {
        if (isSendResponse(res)) {
          if (key === res.url) {
            sendHistories[key].push({
              url: res.url,
              content: JSON.stringify(res.content),
              send_date: new Date().toLocaleString('ja-JP', {
                timeZone: 'Asia/Tokyo',
              }),
            });
          }
        }
      });
    setSendHistories(sendHistories);
    setIsLoading(false);
    setDisFlg(false);
  };

  return (
    <div className="flex flex-col gap-1">
      <div>
        <h2
          className={`text-lg font-bold text-indigo-400 tracking-wider mb-1 mt-2 ${
            urlError !== '' && 'text-red-400'
          }`}
        >
          URL
        </h2>
        <input
          id="url"
          type="text"
          className={`w-full px-4 py-1 bg-slate-200 rounded-md hover:bg-slate-300 ${
            urlError !== '' && 'text-red-400 outline-2 outline-red-400'
          }`}
          onChange={(e) => {
            if (/https?:\/\/.*/.test(e.target.value)) {
              setUrl(e.target.value);
              setUrlError('');
            } else {
              setUrl('');
              setUrlError('The URL is written incorrectly');
            }
          }}
        />
        {urlError !== '' && (
          <p className="text-red-400 mt-1 px-2">{urlError}</p>
        )}
      </div>
      <h2
        className={`text-lg font-bold text-indigo-400 tracking-wider mt-2 ${
          jsonError !== '' && 'text-red-400'
        }`}
      >
        SEND PARAMETER
      </h2>
      <div className="flex flex-wrap">
        <div className="mr-5 mb-2">
          <input
            type="radio"
            id="description"
            name="parameter"
            value="description"
            className="mr-2"
            onChange={(e) => setKind(e.target.value)}
          />
          <label htmlFor="description">DESCRIPTION</label>
        </div>
        <div>
          <input
            type="radio"
            id="file"
            name="parameter"
            value="file"
            className="mr-2"
            onChange={(e) => setKind(e.target.value)}
          />
          <label htmlFor="file">FILE</label>
        </div>
      </div>
      <div>
        {kind === 'description' && (
          <>
            <div className="flex flex-col  mt-2">
              <button
                type="button"
                onClick={() => console.log('button')}
                className="text-end px-4 text-slate-300 hover:text-indigo-400 font-bold py-1"
              >
                Beauty
              </button>
              <textarea
                autoComplete="off"
                name=""
                id=""
                className={`w-full text-xs overflow-y-scroll resize-none h-[300px] p-2 outline-none border-2  font-bold ${
                  choice_send_parameter === ''
                    ? 'text-center leading-[300px]'
                    : ''
                } ${
                  jsonError !== ''
                    ? 'border-red-400 text-red-400'
                    : 'border-slate-200'
                }`}
                value={
                  choice_send_parameter
                    ? choice_send_parameter
                    : 'Please enter the parameters to send.'
                }
                onChange={(str) => {
                  if (str.target.value !== '') {
                    try {
                      setJsonParameter(
                        JSON.parse(
                          // biome-ignore lint/suspicious/noControlCharactersInRegex: <explanation>
                          str.target.value.replace(/[\u0000-\u001F]+/g, '')
                        )
                      );
                      setSendParameter(str.target.value);
                      setTrgFile(
                        new FileObject('Not File', choice_send_parameter)
                      );
                      setJsonError('');
                    } catch (e) {
                      setTrgFile(null);
                      setSendParameter(str.target.value);
                      setJsonError('It is not in JSON format.');
                      return;
                    }
                  } else {
                    setJsonParameter(null);
                    setSendParameter('');
                  }
                }}
              />
            </div>
            {jsonError !== '' && (
              <p className="text-red-400 mt-2 text-xs font-extrabold mx-2">
                {jsonError}
              </p>
            )}
          </>
        )}
        {kind === 'file' && (
          <>
            <div
              className={`${
                jsonError !== '' && 'outline-3 outline-red-400 rounded-xl'
              }`}
            >
              <input
                id="target-file"
                type="file"
                className={`text-center w-full px-4 py-2 bg-slate-200 rounded-md hover:bg-slate-300 ${
                  jsonError !== '' && 'text-red-400'
                }`}
                accept="txt"
                onChange={(e) => {
                  if (e.target.files !== null) {
                    const reader = new FileReader();
                    reader.addEventListener('load', () => {
                      try {
                        if (
                          typeof reader.result === 'string' &&
                          e.target.files !== null
                        ) {
                          setJsonParameter(JSON.parse(reader.result));
                          setSendParameter(reader.result);
                          setTrgFile(
                            new FileObject(
                              e.target.files[0].name,
                              reader.result
                            )
                          );
                          setJsonError('');
                        }
                      } catch (e) {
                        setTrgFile(null);
                        setJsonError('It is not in JSON format.');
                        return;
                      }
                    });
                    reader.readAsText(e.target.files[0]);
                  }
                }}
              />
            </div>
            {jsonError !== '' && (
              <p className="text-red-400 mt-2 text-xs font-extrabold mx-2">
                {jsonError}
              </p>
            )}
          </>
        )}
      </div>
      <div>
        <h2
          className={`text-lg font-bold text-indigo-400 tracking-wider mb-1 mt-2 ${
            deleteKeyError !== '' && 'text-red-400'
          }`}
        >
          DELETE KEY
        </h2>
        <input
          id="delete_key"
          type="text"
          className={`w-full px-4 py-1 bg-slate-200 rounded-md hover:bg-slate-300 ${
            deleteKeyError !== '' && 'text-red-400 outline-2 outline-red-400'
          }`}
          onChange={(e) => {
            if (e.target.value !== '') {
              const del_key_list = e.target.value.trim().split(',');
              const del_key_validation = del_key_list.filter((del_key) => {
                if (jsonParameter !== null) {
                  return del_key in jsonParameter;
                }
              });

              if (
                del_key_validation.length !== 0 ||
                del_key_list.length === 0
              ) {
                setDelKey(del_key_list);
                setDeleteKeyError('');
              } else {
                setDelKey(null);
                setDeleteKeyError('No key to delete found in sent parameters');
              }
            }
          }}
        />
        {deleteKeyError !== '' && (
          <p className="text-red-400 mt-2 text-xs font-extrabold mx-2">
            {deleteKeyError}
          </p>
        )}
      </div>
      <div className="flex items-center">
        <div className="flex flex-col">
          <label
            htmlFor="#returnNumber"
            className="text-lg font-bold text-indigo-400 tracking-wider mb-1 mt-2"
          >
            REPEAT COUNT
          </label>
          <input
            id="returnNumber"
            type="number"
            className="px-4 py-1 bg-slate-200 rounded-md"
            value={returnCount}
            onChange={(e) => setReturnCount(Number(e.target.value))}
          />
        </div>
        <div className="flex flex-col">
          <div className="flex flex-col items-end ml-2 font-bold">
            <label htmlFor="" className="block text-[10px] mb-2">
              USE UniqueID?
            </label>
            <input
              type="checkbox"
              checked={uniqueIDFlg}
              className="text-indigo-400"
              onChange={() => {
                setUniqueIDFlg(!uniqueIDFlg);
              }}
            />
          </div>
          <div className="flex flex-col items-end ml-2 font-bold">
            <label htmlFor="" className="block text-[10px] mb-2">
              USE Compare?
            </label>
            <input
              type="checkbox"
              checked={compareFlg}
              className="text-indigo-400"
              onChange={() => {
                setCompareFlg(!compareFlg);
              }}
            />
          </div>
        </div>
      </div>
      {uniqueIDFlg === true && (
        <div>
          <h2
            className={`text-lg font-bold text-indigo-400 tracking-wider mb-1 mt-2 ${
              duplicateKeyError !== '' && 'text-red-400'
            }`}
          >
            ID KEY NAME
          </h2>
          <input
            id="id_key_name"
            type="text"
            className={`w-full px-4 py-1 bg-slate-200 rounded-md hover:bg-slate-300  ${
              duplicateKeyError !== '' &&
              'text-red-400 outline-2 outline-red-400'
            }`}
            onChange={(e) => {
              if (e.target.value !== '') {
                const comparison = jsonParameter;
                comparison !== null &&
                  delKey?.length !== 0 &&
                  delKey?.map((key) => {
                    delete comparison[key];
                  });
                console.log(comparison);
                let result = false;
                if (comparison !== null) {
                  result = e.target.value in comparison;
                  console.log(result);
                }
                if (result) {
                  setIdKeyName('');
                  setDuplicateKeyError('Duplicate key sent');
                } else {
                  setIdKeyName(e.target.value);
                  setDuplicateKeyError('');
                }
              }
            }}
          />
          {duplicateKeyError !== '' && (
            <p className="text-red-400 mt-2 text-xs font-extrabold mx-2">
              {duplicateKeyError}
            </p>
          )}
        </div>
      )}
      {compareFlg === true && (
        <div>
          <h2
            className={`text-lg font-bold text-indigo-400 tracking-wider mb-1 mt-2 ${
              compareFileError !== '' && 'text-red-400'
            }`}
          >
            COMPARE FILE
          </h2>
          <div
            className={`${
              compareFileError !== '' && 'outline-3 outline-red-400 rounded-xl'
            }`}
          >
            <input
              id="compare-file"
              type="file"
              className={`text-center w-full px-4 py-1 bg-slate-200 rounded-md hover:bg-slate-300 ${
                compareFileError !== '' && 'text-red-400'
              }`}
              accept="txt"
              onChange={(e) => {
                if (e.target.files !== null) {
                  const reader = new FileReader();
                  reader.addEventListener('load', () => {
                    try {
                      if (typeof reader.result === 'string') {
                        JSON.parse(reader.result);
                        setCompareFile(
                          // biome-ignore lint/style/noNonNullAssertion: <explanation>
                          new FileObject(e.target.files![0].name, reader.result)
                        );
                        setCompareFileError('');
                      }
                    } catch (e) {
                      setCompareFile(null);
                      setCompareFileError('File contents are invalid');
                    }
                  });
                  reader.readAsText(e.target.files[0]);
                }
              }}
            />
          </div>
        </div>
      )}
      <div className="flex mt-4 justify-end">
        <SuccessButton
          disabledBool={
            trgFile === null || url === '' || returnCount <= 0 || disFlg
          }
          pushFunction={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const send_parameter = new SendParameter(
              trgFile,
              url,
              delKey,
              returnCount,
              idKeyName,
              compareFile
            );

            await send_fn(send_parameter);
          }}
          message="Send"
        />
      </div>
    </div>
  );
}
