export const notFound = (req, res, _next) => {
  res.status(404).json({
    success: false,
    message: `მისამართი ვერ მოიძებნა: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'სერვერის შიდა შეცდომა. სცადეთ მოგვიანებით.';

  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400 && 'body' in err)) {
    statusCode = 400;
    message = 'გადაცემული JSON ფორმატი არასწორია.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(' ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'არასწორი იდენტიფიკატორის ფორმატი.';
  } else if (err.code === 11000) {
    statusCode = 409;
    if (err.keyPattern?.email) {
      message = 'ამ ელფოსტით მომხმარებელი უკვე რეგისტრირებულია.';
    } else if (err.keyPattern?.studentCode) {
      message = 'ეს მოსწავლის კოდი უკვე გამოყენებულია.';
    } else {
      message = 'ასეთი ჩანაწერი უკვე არსებობს.';
    }
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'ავტორიზაციის ტოკენი არავალიდურია.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'სესიის ვადა ამოიწურა. გთხოვთ, თავიდან შეხვიდეთ.';
  }

  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};