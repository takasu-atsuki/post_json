export default function SuccessButton({
  disabledBool,
  pushFunction,
  message,
}: {
  disabledBool: boolean;
  pushFunction: (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void;
  message: string;
}) {
  return (
    <button
      type="button"
      disabled={disabledBool}
      className="font-bold px-4 py-2 w-1/2 bg-green-200 hover:bg-green-300 active:shadow-none rounded-md disabled:bg-slate-200 shadow-lg active:translate-y-0.5"
      onClick={pushFunction}
    >
      {message}
    </button>
  );
}
