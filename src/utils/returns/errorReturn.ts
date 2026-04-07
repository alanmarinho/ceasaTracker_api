import { Response } from 'express';
import zod, { ZodError } from 'zod';

interface IParameterError {
  message: string;
  parameter: string | null;
}

export interface IFieldError {
  message: string;
  field: string | null;
}

interface IErrorActions {
  remove_token?: boolean;
  relogin?: boolean;
}

interface IErrorReturn {
  res: Response;
  status: number;
  msg: string;
  error?: unknown;
  fields?: IFieldError[];
  parameters?: IParameterError[];
  actions?: IErrorActions;
  data?: any;
}

export function ErrorReturn({ msg, fields, actions, res, data, status = 500, parameters, error }: IErrorReturn) {
  const finalFields: IFieldError[] = [...(fields ?? [])];

  if (error instanceof ZodError) {
    status = 400;
    msg = 'Erro de validação';
    for (const issue of error.issues) {
      finalFields.push({
        field: issue.path.join('.') || null,
        message: issue.message,
      });
    }
  }

  const errorReturn = {
    msg,
    status,
    ...(finalFields.length > 0 && { fields: finalFields }),
    ...(actions && { actions }),
    ...(parameters && { parameters }),
    ...(data && { data }),
  };

  if (!res || typeof res.status !== 'function') {
    console.error('❌ ERRO: `res` não foi passado corretamente em ErrorReturn');
    console.error(errorReturn);
    throw new Error('res ausente em ErrorReturn');
  }

  return res.status(status).json(errorReturn);
}
