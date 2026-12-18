const { sendApiError } = require("../utils/api-response");

function errorHandler(err, _req, res, _next) {
  return sendApiError(res, err);
}

module.exports = {
  errorHandler,
};
