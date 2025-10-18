import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { User } from '../type';

export class UserData {
  name: string;
  register_flg: boolean;
  constructor(name: string, register_flg: boolean) {
    this.name = name;
    this.register_flg = register_flg;
  }
}

export const Login = ({
  setUser,
  setIsNotLogin,
  setApiCheckMode,
  setTitle,
  setSelectMode,
}: {
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  setIsNotLogin: React.Dispatch<React.SetStateAction<boolean>>;
  setApiCheckMode: React.Dispatch<React.SetStateAction<boolean>>;
  setTitle: React.Dispatch<React.SetStateAction<string>>;
  setSelectMode: React.Dispatch<React.SetStateAction<string>>;
}) => {
  const [isSubmit, setIsSubmit] = useState(false);
  const [name, setName] = useState('');

  const not_login_function = () => {
    setIsNotLogin(false);
  };

  const login_fn = async (name: string, register_flg: boolean) => {
    const user = new UserData(name, register_flg);
    const result: User = await invoke('login_fn', { user_data: user });
    if (result !== null) {
      setUser(result);
      setIsNotLogin(false);
      setApiCheckMode(true);
      setTitle('API CHECK');
      setSelectMode('check');
    }
  };

  return (
    <div className="relative m-auto w-[400px]">
      <i
        className="fa-solid fa-circle-xmark absolute -right-2 -top-1 text-red-400 z-100 text-xl"
        onMouseDown={() => not_login_function()}
      />
      <div className="m-auto w-[400px] py-2 px-5 mt-2 rounded-lg shadow-2xl">
        {isSubmit ? (
          <div>
            <h2 className="text-indigo-400 text-center font-extrabold text-2xl tracking-widest underline-offset-6 underline mb-2">
              LOGIN
            </h2>
            <form className="mt-6">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1 mb-4">
                  <label htmlFor="name" className="px-2">
                    USER NAME
                  </label>
                  <input
                    type="text"
                    name="name"
                    placeholder="USER NAME?"
                    className="px-2 py-1 rounded-lg border-gray-200 border-1 focus:bg-blue-100 focus:outline-blue-100 bg-slate-200"
                    onChange={(e) => {
                      setName(e.target.value);
                    }}
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-6">
                  <button
                    disabled={name === ''}
                    type="submit"
                    className="font-bold px-2 py-2 w-1/3 bg-green-200 hover:bg-green-300 active:shadow-none rounded-md disabled:bg-slate-200 shadow-lg active:translate-y-0.5"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      login_fn(name, isSubmit);
                    }}
                  >
                    Submit
                  </button>
                </div>
                <p
                  className="underline hover:text-red-300 text-xs tracking-tighter mt-6"
                  onMouseDown={() => setIsSubmit(false)}
                >
                  ※新規の場合はこちらをクリックして下さい
                </p>
              </div>
            </form>
          </div>
        ) : (
          <div>
            <h2 className="text-indigo-400 text-center font-extrabold text-2xl tracking-widest underline-offset-6 underline mb-2">
              REGISTER
            </h2>
            <form className="mt-6">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1 mb-4">
                  <label htmlFor="name" className="px-2">
                    USER NAME
                  </label>
                  <input
                    type="text"
                    name="name"
                    placeholder="USER NAME?"
                    className="px-2 py-1 rounded-lg border-gray-200 border-1 focus:bg-blue-100 focus:outline-blue-100 bg-slate-200"
                    onChange={(e) => {
                      setName(e.target.value);
                    }}
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-6">
                  <button
                    disabled={name === ''}
                    type="submit"
                    className="font-bold px-2 py-2 w-1/3 bg-green-200 hover:bg-green-300 active:shadow-none rounded-md disabled:bg-slate-200 shadow-lg active:translate-y-0.5"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      login_fn(name, isSubmit);
                    }}
                  >
                    Submit
                  </button>
                </div>
                <p
                  className="underline hover:text-red-300 text-xs tracking-tighter mt-6"
                  onMouseDown={() => setIsSubmit(true)}
                >
                  ※登録済の場合はこちらをクリックして下さい
                </p>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
