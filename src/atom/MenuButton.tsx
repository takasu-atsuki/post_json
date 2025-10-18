export default function MenuButton({
  buttonType,
  message,
  clickFunction,
}: {
  buttonType: string;
  message: string;
  // biome-ignore lint/suspicious/noConfusingVoidType: <explanation>
  clickFunction: (type: string) => void | null;
}) {
  let className = '';
  switch (buttonType) {
    case 'CHECK':
      className =
        'w-[100px] py-1 col-span-1 bg-slate-200 rounded-xl mr-3 px-4 hover:bg-rose-300 hover:outline-1 hover:outline-offset-2 hover:outline-rose-500 hover:outline-dotted';
      break;
    case 'COPY':
      className =
        'w-[100px] py-1 col-span-1 bg-slate-200 rounded-xl mr-3 px-4 hover:bg-amber-300 hover:outline-1 hover:outline-offset-2 hover:outline-amber-500 hover:outline-dotted';
      break;
    case 'SEND':
      className =
        'w-[100px] py-1 col-span-1 bg-slate-200 rounded-xl px-4 hover:bg-cyan-300 hover:outline-1 hover:outline-offset-2 hover:outline-cyan-500 hover:outline-dotted';
      break;
    case 'HISTORY':
      className =
        'w-[100px] py-1 col-span-1 bg-slate-200 rounded-xl px-4 hover:bg-emerald-300 hover:outline-1 hover:outline-offset-2 hover:outline-emerald-500 hover:outline-dotted';
      break;
    case 'QUIT':
      className =
        'font-bold px-4 py-1 w-[100px] bg-red-200 hover:bg-red-300 active:shadow-none rounded-md shadow-lg active:translate-y-0.5 mr-4';
      break;
    case 'MENU':
      className =
        ' bg-emerald-200 rounded-xl px-4 py-2 hover:bg-emerald-300 hover:outline-1 hover:outline-offset-2 hover:outline-emerald-500 hover:outline-dotted';
      break;
  }
  return (
    <button
      type="button"
      className={className}
      onClick={() => clickFunction(buttonType)}
    >
      {message}
    </button>
  );
}
