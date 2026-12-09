import { RequestError } from '../utils/dashboard-validation.js';

export function notFound(_request, response) {
  response.status(404).json({ error: 'Route not found' });
}

export function handleError(error, _request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  const status = error.status;
  if (error instanceof RequestError) return response.status(status).json({ error: error.message });
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return response.status(status).json({ error: 'Invalid request' });
  }

  return response.status(500).json({ error: 'Internal server error' });
}
