import { useState, useEffect } from 'react';
import APICheckContent from './check_fn/APICheckContent';
import CopyContent from './copy_fn/CopyContent';
import MenuButton from './atom/MenuButton';
import Table from './check_fn/Table';
import type { Result, User, SendHistories } from './type';
import './App.css';
import SendContent from './send_fn/SendContent';
import { Login } from './user/Login.tsx';
import { invoke } from '@tauri-apps/api/core';

import { UserContext, SendParameterContext } from './util/Context.tsx';
import { ParameterData } from './util/ParameterData.tsx';

function App() {
  const [apiCheckMode, setApiCheckMode] = useState(false);
  const [title, setTitle] = useState('API CHECK');
  const [copyMode, setCopyMode] = useState(false);
  const [sendMode, setSendMode] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [srtFile, setSrtFile] = useState<string>('');
  const [selectMode, setSelectMode] = useState<string>('check');
  const [isLoading, setIsLoading] = useState(false);
  const [isNotLogin, setIsNotLogin] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [sendHistories, setSendHistories] = useState<SendHistories | null>(
    null
  );
  const [isOpenHistory, setIsOpenHistory] = useState<boolean>(false);
  const [keyUrl, setKeyUrl] = useState('');
  const [hiddenKeyword, setHiddenKeyword] = useState('');
  const [isCloseHistory, setIsCloseHistory] = useState<boolean>(false);
  const [sendParameter, setSendParameter] = useState<string>('');

  const setButtonMode = (mode: string) => {
    if (mode === 'CHECK') {
      setResult(null);
      setCopyMode(false);
      setSendMode(false);
      setApiCheckMode(true);
      setTitle('API CHECK');
      setSelectMode('check');
    } else if (mode === 'COPY') {
      setResult(null);
      setSrtFile('');
      setSendMode(false);
      setApiCheckMode(false);
      setCopyMode(true);
      setTitle('API COPY');
      setSelectMode('copy');
    } else {
      setResult(null);
      setSrtFile('');
      setApiCheckMode(false);
      setCopyMode(false);
      setSendMode(true);
      setTitle('API SEND');
      setSelectMode('send');
    }
  };

  useEffect(() => {
    if (user !== null) {
      (async () => {
        const result: SendHistories = await invoke('select_fn', {
          user: user,
        });
        setSendHistories(result);
      })();
    }
  }, [user]);

  return (
    <UserContext.Provider value={user}>
      <SendParameterContext.Provider value={sendParameter}>
        <div className="flex flex-col">
          {isOpenHistory && !isCloseHistory && (
            <div
              className="absolute top-0 bottom-0 left-0 right-0 bg-slate-700 opacity-0.5"
              onMouseDown={() => {
                if (isOpenHistory) {
                  setIsOpenHistory(false);
                  setIsCloseHistory(true);
                  return;
                }
                if (isCloseHistory) {
                  setIsCloseHistory(false);
                  setIsOpenHistory(true);
                  return;
                }
                setIsOpenHistory(true);
              }}
            />
          )}
          {sendHistories !== null && (
            <div
              className={`bg-slate-100 w-[400px] h-[500px] absolute left-0 top-0 bottom-0 px-2 py-2 font-bold z-50 overflow-scroll ${
                isOpenHistory ? 'open-history' : ''
              } ${isCloseHistory ? 'close-history' : ''} ${
                !isOpenHistory && !isCloseHistory && 'hidden'
              }`}
            >
              <h2 className="text-indigo-400 text-2xl mb-4">SEND HISTORY</h2>
              {Object.keys(sendHistories).map((key) => {
                return (
                  <div key={key} className="text-xs relative">
                    <button
                      type="button"
                      className="w-full"
                      onClick={() => {
                        if (key === keyUrl) {
                          setHiddenKeyword(key);
                          setKeyUrl('');
                          return;
                        }

                        if (keyUrl === '') {
                          setKeyUrl(key);
                        } else {
                          setHiddenKeyword(keyUrl);
                          setKeyUrl(key);
                        }
                      }}
                    >
                      <p
                        id="b"
                        className="hover:bg-slate-200 px-2 py-1 text-start"
                      >
                        <i
                          className={`fa-solid fa-caret-down mr-1 ${
                            key === keyUrl ? 'rotate-0' : '-rotate-90'
                          }`}
                        />
                        {key}
                      </p>
                    </button>
                    <ParameterData
                      sendHistories={sendHistories}
                      key_parameter={key}
                      keyword={key}
                      keyUrl={keyUrl}
                      hiddenKeyword={hiddenKeyword}
                      setHiddenKeyword={setHiddenKeyword}
                      setSendParameter={setSendParameter}
                    />
                  </div>
                );
              })}
            </div>
          )}
          <header className="px-1 py-1 fixed w-full">
            <div className="grid grid-cols-4">
              <div className="flex flex-wrap col-span-2">
                <h2 className="text-2xl font-extrabold text-stone-700 text-start tracking-widest ml-5 ">
                  S
                </h2>
                <h2 className="text-2xl font-extrabold text-slate text-start tracking-widest translate-y-1">
                  E
                </h2>
                <h2 className="text-2xl font-extrabold text-stone-700 text-start tracking-widest">
                  N
                </h2>
                <h2 className="text-2xl font-extrabold text-slate text-start tracking-widest translate-y-1">
                  D
                </h2>
                <h2 className="text-2xl font-extrabold text-stone-700 text-start tracking-widest">
                  P
                </h2>
                <h2 className="text-2xl font-extrabold text-slate text-start tracking-widest translate-y-1">
                  O
                </h2>
                <h2 className="text-2xl font-extrabold text-stone-700 text-start tracking-widest">
                  S
                </h2>
                <h2 className="text-2xl font-extrabold text-slate text-start tracking-widest translate-y-1">
                  T
                </h2>
              </div>
              <div className="flex flex-wrap justify-end col-span-2 gap-3 items-center">
                {user ? (
                  <i className="fa-solid fa-user text-lg mr-2" />
                ) : (
                  <i className="fa-solid fa-user-slash text-lg mr-2" />
                )}
                <MenuButton
                  buttonType="QUIT"
                  message="QUIT"
                  clickFunction={() => console.log('APP FINISHED')}
                />
              </div>
            </div>
          </header>
          <main className="p-4 h-screen w-full font-sans mt-10">
            {isNotLogin && (
              <Login
                setUser={setUser}
                setIsNotLogin={setIsNotLogin}
                setApiCheckMode={setApiCheckMode}
                setTitle={setTitle}
                setSelectMode={setSelectMode}
              />
            )}
            {!isNotLogin && (
              <div className="grid grid-cols-3 justify-between w-full">
                <div className="flex flex-col gap-2 col-span-2 px-3">
                  <div className="grid grid-cols-5 items-center">
                    <p className="text-2xl font-extrabold text-indigo-400 text-start tracking-widest col-span-2">
                      {title}
                    </p>
                    {apiCheckMode !== true && (
                      <MenuButton
                        buttonType="CHECK"
                        message="CHECK"
                        clickFunction={() => setButtonMode('CHECK')}
                      />
                    )}
                    {copyMode !== true && (
                      <MenuButton
                        buttonType="COPY"
                        message="COPY"
                        clickFunction={() => setButtonMode('COPY')}
                      />
                    )}
                    {sendMode !== true && (
                      <MenuButton
                        buttonType="SEND"
                        message="SEND"
                        clickFunction={() => setButtonMode('SEND')}
                      />
                    )}
                    {sendMode === true && user !== null && (
                      <div className="text-end">
                        <i
                          className="fa-solid fa-clock-rotate-left text-slate-300 hover:text-slate-700 text-xl px-3"
                          onMouseDown={() => {
                            if (isOpenHistory) {
                              setIsOpenHistory(false);
                              setIsCloseHistory(true);
                              return;
                            }
                            if (isCloseHistory) {
                              setIsCloseHistory(false);
                              setIsOpenHistory(true);
                              return;
                            }
                            setIsOpenHistory(true);
                          }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="h-full">
                    <Table
                      result={result}
                      checkMode={selectMode}
                      isLoading={isLoading}
                      srtFile={srtFile}
                    />
                  </div>
                </div>
                {apiCheckMode === true && (
                  <APICheckContent
                    setResult={setResult}
                    setIsLoading={setIsLoading}
                    setSrtFile={setSrtFile}
                  />
                )}
                {copyMode === true && (
                  <CopyContent
                    setResult={setResult}
                    setIsLoading={setIsLoading}
                  />
                )}
                {sendMode === true && (
                  <SendContent
                    setResult={setResult}
                    setIsLoading={setIsLoading}
                    setSendParameter={setSendParameter}
                    sendHistories={sendHistories}
                    setSendHistories={setSendHistories}
                  />
                )}
              </div>
            )}
          </main>
        </div>
      </SendParameterContext.Provider>
    </UserContext.Provider>
  );
}

export default App;
