import type { SendHistories } from '../type';
import { useState } from 'react';

export const ParameterData = ({
  sendHistories,
  key_parameter,
  keyword,
  keyUrl,
  hiddenKeyword,
  setHiddenKeyword,
  setSendParameter,
}: {
  sendHistories: SendHistories | null;
  key_parameter: string;
  keyword: string;
  keyUrl: string;
  hiddenKeyword: string;
  setHiddenKeyword: React.Dispatch<React.SetStateAction<string>>;
  setSendParameter: React.Dispatch<React.SetStateAction<string>>;
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);

  return (
    <>
      {/* biome-ignore lint/complexity/useOptionalChain: <explanation> */}
      {sendHistories !== null &&
        sendHistories[key_parameter].map((detail, index) => {
          return (
            <div
              hidden={keyword !== keyUrl && hiddenKeyword !== keyword}
              className={`text-xs truncate text-nowrap ml-4 ${
                keyword === keyUrl && 'block down-menu'
              } ${hiddenKeyword === keyword && 'up-menu'} `}
              onAnimationEnd={() => {
                if (hiddenKeyword === keyword) {
                  setHiddenKeyword('');
                }
              }}
              // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
              key={index}
            >
              <button
                type="button"
                className="hover:bg-slate-200 p-1  w-full"
                onClick={() => {
                  if (isOpen && index === currentIndex) {
                    setIsOpen(false);
                    setCurrentIndex(null);
                    return;
                  }
                  setIsOpen(true);
                  setCurrentIndex(index);
                }}
              >
                <p className="text-start">
                  <i
                    className={`fa-solid fa-caret-down mr-1 ${
                      isOpen && index === currentIndex
                        ? 'rotate-0'
                        : '-rotate-90'
                    }`}
                  />
                  {detail.send_date}
                </p>
              </button>
              {isOpen && currentIndex === index && (
                <p
                  onMouseDown={() =>
                    setSendParameter(
                      JSON.stringify(JSON.parse(detail.content), null, 2)
                    )
                  }
                  className="ml-8 w-full text-nowrap overflow-hidden"
                >
                  <span className="content-word">{detail.content}</span>
                </p>
              )}
            </div>
          );
        })}
    </>
  );
};
