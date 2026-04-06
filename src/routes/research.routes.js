const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const controller = require('../controllers/research.controller');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../saved_notes'));
  },
  filename: (req, file, cb) => {
    cb(null, `${uuidv4()}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'text/plain',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, TXT, and DOCX files are allowed'));
    }
  },
});

router.post('/session', controller.createSession);
router.post('/upload', upload.array('documents', 10), controller.uploadDocuments);
router.post('/ask', controller.askQuestion);
router.get('/documents/:sessionId', controller.getDocuments);
router.get('/sessions', controller.getSessions);
router.delete('/session/:sessionId', controller.deleteSession);

module.exports = router;