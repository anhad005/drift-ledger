export class AppError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

export function errorHandler(err, req, res, _next) {
  let e = err;
  if (err.name === 'ZodError') {
    e = new AppError(400, 'VALIDATION', 'Invalid input',
      err.issues.map((i) => ({ path: i.path.join('.') || 'body', message: i.message })));
  } else if (err.code === 11000) e = new AppError(409, 'DUPLICATE', 'That name or email already exists');
  else if (err.type) e = new AppError(err.status, 'BAD_REQUEST', 'Request body could not be read');

  if (!e.status) console.error(err);
  res.status(e.status || 500).json({ error: {
    code: e.status ? e.code : 'INTERNAL', message: e.status ? e.message : 'Something went wrong', details: e.details || [],
  } });
}
