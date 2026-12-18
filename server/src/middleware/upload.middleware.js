const multer = require("multer");
const { MAX_UPLOAD_BYTES } = require("../utils/storage");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
});

function singleDocumentUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(400)
          .json({ error: "File size must be between 1 byte and 10 MB." });
      }
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  });
}

module.exports = {
  singleDocumentUpload,
};
