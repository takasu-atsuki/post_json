export type Result = [string] | string | null | SendResponse | [ResponseDetail];
export type ResponseDetail = {
  [key: string]: string | number;
};

export interface User {
  id: string;
  name: string;
}

interface SendHistoryUrlDetail {
  url: string;
  content: string;
  send_date: string;
}

export interface SendHistories {
  [key: string]: [SendHistoryUrlDetail];
}

export interface SendResponse {
  responses: [ResponseDetail];
  content: [ResponseDetail];
  url: string;
}

export function isSendResponse(value: unknown): value is SendResponse {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  if (typeof value === 'string') {
    return false;
  }
  return true;
}
