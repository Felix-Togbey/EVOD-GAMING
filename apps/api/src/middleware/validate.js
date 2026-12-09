import { AppError } from '../utils/errors.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return next(new AppError(422, 'Please check the submitted data.', result.error.flatten()));
  }
  req[source] = result.data;
  return next();
};
