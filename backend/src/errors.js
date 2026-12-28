export function notFound(message = 'Resource not found') {
  const error = new Error(message);
  error.status = 404;
  return error;
}

export function badRequest(message = 'Invalid request') {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export function asyncRoute(handler) {
  return (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next);
}
