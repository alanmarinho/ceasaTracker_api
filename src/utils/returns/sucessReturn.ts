// utils/SuccessReturn.ts
import { Response } from 'express';

interface ISuccessActions {
  refresh?: boolean;
  logout?: boolean;
}

interface ISuccessReturn {
  res: Response;
  msg: string;
  status: number;
  data?: any;
  actions?: ISuccessActions;
}

export function SuccessReturn({ res, msg, actions, data, status }: ISuccessReturn) {
  const successReturn = {
    status,
    msg,
    ...(data && { data }),
    ...(actions && { actions }),
  };

  return res.status(status).json(successReturn);
}
