export function notFoundHandler(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  const statusCode = error.statusCode || error.status || 500;

  if (error.code === "LIMIT_FILE_SIZE") {
    res.status(413).json({
      message: "Resume file is too large. Upload a PDF or DOCX under 8 MB."
    });
    return;
  }

  res.status(statusCode).json({
    message: error.message || "Something went wrong while processing the request.",
    details: process.env.NODE_ENV === "production" ? undefined : error.details
  });
}
