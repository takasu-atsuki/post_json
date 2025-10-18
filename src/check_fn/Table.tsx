import '../App.css';
import type { ResponseDetail, Result } from '../type';
import { isSendResponse } from '../type';

export default function Table({
  result,
  checkMode,
  isLoading,
  srtFile,
}: {
  result: Result;
  checkMode: string;
  isLoading: boolean;
  srtFile: string;
}) {
  return (
    <>
      {isLoading && (
        <div className="font-bold tracking-wider text-lg bg-slate-200 rounded-md px-2 h-full text-center leading-50">
          <div className="flex flex-wrap justify-center items-center h-full">
            <div className="border-b-2 border-r-2 border-indigo-500 w-[25px] h-[25px] rounded-full animate-spin mr-2" />
            <p className="move-be">L</p>
            <p className="move-be2">o</p>
            <p className="move-be3">a</p>
            <p className="move-be4">d</p>
            <p className="move-be5">i</p>
            <p className="move-be6">n</p>
            <p className="move-be7">g</p>
          </div>
        </div>
      )}
      {isLoading === false && result !== null && checkMode === 'check' && (
        <table className="w-full border">
          <thead className="text-left border">
            <tr className="">
              <th
                scope="col"
                className="text-md col-span-1 border px-1 bg-blue-500"
              >
                KEY
              </th>
              <th
                scope="col"
                className="text-md col-span-1 border px-1 bg-yellow-500"
              >
                VALUE
              </th>
              <th
                scope="col"
                className="text-md col-span-1 border px-1 bg-green-500"
              >
                CONTENT
              </th>
              <th
                scope="col"
                className="text-md col-span-1 border px-1 bg-orange-500"
              >
                SOURCE
              </th>
            </tr>
          </thead>
          <tbody className="">
            {Array.isArray(result) &&
              result.map((data: string | ResponseDetail) => {
                if (typeof data === 'object') {
                  return;
                }
                const split_data = data.split('\n');
                const key_word_split = split_data[0].split(':');
                const file_name = split_data[2].split(':')[1].trim();
                if (srtFile !== '' && file_name === srtFile) {
                  return (
                    <tr key={data} className="border">
                      <th
                        scope="row"
                        className="text-left border px-1 bg-blue-200"
                      >
                        {key_word_split[0]}
                      </th>
                      <td className="border px-1 bg-yellow-200">
                        {key_word_split[1]}
                      </td>
                      <td className="border px-1 bg-green-200">
                        {split_data[1]}
                      </td>
                      <td className="border px-1 bg-orange-200">
                        {split_data[2]}
                      </td>
                    </tr>
                  );
                }
                if (srtFile === '') {
                  return (
                    <tr key={data} className="border">
                      <th
                        scope="row"
                        className="text-left border px-1 bg-blue-200"
                      >
                        {key_word_split[0]}
                      </th>
                      <td className="border px-1 bg-yellow-200">
                        {key_word_split[1]}
                      </td>
                      <td className="border px-1 bg-green-200">
                        {split_data[1]}
                      </td>
                      <td className="border px-1 bg-orange-200">
                        {split_data[2]}
                      </td>
                    </tr>
                  );
                }
                return;
              })}
          </tbody>
        </table>
      )}
      {isLoading === false && result !== null && checkMode === 'copy' && (
        <div className="font-bold tracking-wider text-lg bg-slate-200 rounded-md px-2 h-full text-center leading-50">
          {typeof result === 'string' && <p>{result}</p>}
        </div>
      )}

      {isLoading === false && result !== null && checkMode === 'send' && (
        <table className="w-full border">
          <thead className="text-left border">
            <tr className="">
              <th
                scope="col"
                className="text-md col-span-1 border px-1 bg-blue-500"
              >
                KEY
              </th>
              <th
                scope="col"
                className="text-md col-span-1 border px-1 bg-yellow-500"
              >
                VALUE
              </th>
            </tr>
          </thead>
          {isSendResponse(result) &&
            result.responses.map((data: ResponseDetail) => {
              const random = Math.random();
              return (
                <tbody className="" key={random}>
                  {Object.keys(data).map((key) => {
                    const random = Math.random();
                    return (
                      <tr key={random} className="border">
                        <th
                          scope="row"
                          className="text-left border px-1 bg-blue-200"
                        >
                          {key}
                        </th>
                        <td className="border px-1 bg-yellow-200">
                          {data[key]}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              );
            })}
        </table>
      )}
      {isLoading === false && result === null && (
        <div className="font-bold tracking-wider text-lg bg-slate-200 rounded-md px-2 h-full text-center leading-50">
          {result ? result : 'No Result'}
        </div>
      )}
    </>
  );
}
