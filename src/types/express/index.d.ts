import { IJwtPayload } from '../../utils/interfaces/interfaces';
declare global {
  namespace Express {
    interface Request {
      authPayload: IJwtPayload;
    }
  }
}
