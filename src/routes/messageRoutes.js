const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const whatsappService = require('../services/whatsappService');
const logger = require('../utils/logger');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|mp4|avi|mov|pdf|doc|docx|txt|mp3|wav/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, videos, documents, and audio files are allowed.'));
    }
  }
});

/**
 * @swagger
 * components:
 *   schemas:
 *     Message:
 *       type: object
 *       properties:
 *         messageId:
 *           type: string
 *           description: Unique message identifier
 *         to:
 *           type: string
 *           description: Recipient phone number
 *         message:
 *           type: string
 *           description: Message text
 *         type:
 *           type: string
 *           enum: [text, image, video, document, audio]
 *           description: Message type
 *         timestamp:
 *           type: string
 *           format: date-time
 *           description: Message timestamp
 *         success:
 *           type: boolean
 *           description: Whether message was sent successfully
 */

/**
 * @swagger
 * /api/messages/send-text:
 *   post:
 *     summary: Send a text message
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *               - to
 *               - message
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: WhatsApp session identifier
 *                 example: "my-session-1"
 *               to:
 *                 type: string
 *                 description: Recipient phone number (with country code)
 *                 example: "1234567890"
 *               message:
 *                 type: string
 *                 description: Message text
 *                 example: "Hello from WhatsApp API!"
 *     responses:
 *       200:
 *         description: Message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Message'
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post('/send-text', async (req, res) => {
  try {
    const { sessionId, to, message } = req.body;

    if (!sessionId || !to || !message) {
      return res.status(400).json({
        success: false,
        error: 'Session ID, recipient phone number, and message are required'
      });
    }

    // Validate phone number format (basic validation)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(to.replace(/\s/g, ''))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid phone number format'
      });
    }

    const result = await whatsappService.sendTextMessage(sessionId, to, message);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Failed to send text message:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/messages/send-media:
 *   post:
 *     summary: Send a media message (image, video, document, audio)
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *               - to
 *               - media
 *               - type
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: WhatsApp session identifier
 *                 example: "my-session-1"
 *               to:
 *                 type: string
 *                 description: Recipient phone number (with country code)
 *                 example: "1234567890"
 *               media:
 *                 type: string
 *                 format: binary
 *                 description: Media file to send
 *               type:
 *                 type: string
 *                 enum: [image, video, document, audio]
 *                 description: Media type
 *                 example: "image"
 *               caption:
 *                 type: string
 *                 description: Optional caption for the media
 *                 example: "Check out this image!"
 *     responses:
 *       200:
 *         description: Media message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Message'
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post('/send-media', upload.single('media'), async (req, res) => {
  try {
    const { sessionId, to, type, caption } = req.body;

    if (!sessionId || !to || !type || !req.file) {
      return res.status(400).json({
        success: false,
        error: 'Session ID, recipient phone number, media type, and media file are required'
      });
    }

    // Validate phone number format
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(to.replace(/\s/g, ''))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid phone number format'
      });
    }

    // Validate media type
    const allowedTypes = ['image', 'video', 'document', 'audio'];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid media type. Allowed types: image, video, document, audio'
      });
    }

    // Create media URL (in production, you might want to upload to cloud storage)
    const mediaUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    
    const result = await whatsappService.sendMediaMessage(sessionId, to, mediaUrl, type, caption || '');
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Failed to send media message:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/messages/send-media-url:
 *   post:
 *     summary: Send a media message using URL
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *               - to
 *               - mediaUrl
 *               - type
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: WhatsApp session identifier
 *                 example: "my-session-1"
 *               to:
 *                 type: string
 *                 description: Recipient phone number (with country code)
 *                 example: "1234567890"
 *               mediaUrl:
 *                 type: string
 *                 description: URL of the media file
 *                 example: "https://example.com/image.jpg"
 *               type:
 *                 type: string
 *                 enum: [image, video, document, audio]
 *                 description: Media type
 *                 example: "image"
 *               caption:
 *                 type: string
 *                 description: Optional caption for the media
 *                 example: "Check out this image!"
 *     responses:
 *       200:
 *         description: Media message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Message'
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post('/send-media-url', async (req, res) => {
  try {
    const { sessionId, to, mediaUrl, type, caption } = req.body;

    if (!sessionId || !to || !mediaUrl || !type) {
      return res.status(400).json({
        success: false,
        error: 'Session ID, recipient phone number, media URL, and media type are required'
      });
    }

    // Validate phone number format
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(to.replace(/\s/g, ''))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid phone number format'
      });
    }

    // Validate media type
    const allowedTypes = ['image', 'video', 'document', 'audio'];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid media type. Allowed types: image, video, document, audio'
      });
    }

    // Validate URL format
    try {
      new URL(mediaUrl);
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: 'Invalid media URL format'
      });
    }
    
    const result = await whatsappService.sendMediaMessage(sessionId, to, mediaUrl, type, caption || '');
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Failed to send media message via URL:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/messages/bulk-send:
 *   post:
 *     summary: Send messages to multiple recipients
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *               - recipients
 *               - message
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: WhatsApp session identifier
 *                 example: "my-session-1"
 *               recipients:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: List of recipient phone numbers
 *                 example: ["1234567890", "0987654321"]
 *               message:
 *                 type: string
 *                 description: Message text to send to all recipients
 *                 example: "Bulk message from WhatsApp API!"
 *     responses:
 *       200:
 *         description: Bulk messages sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: number
 *                       description: Total number of recipients
 *                     sent:
 *                       type: number
 *                       description: Number of messages sent successfully
 *                     failed:
 *                       type: number
 *                       description: Number of messages that failed
 *                     results:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Message'
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post('/bulk-send', async (req, res) => {
  try {
    const { sessionId, recipients, message } = req.body;

    if (!sessionId || !recipients || !Array.isArray(recipients) || !message) {
      return res.status(400).json({
        success: false,
        error: 'Session ID, recipients array, and message are required'
      });
    }

    if (recipients.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one recipient is required'
      });
    }

    const results = [];
    let sent = 0;
    let failed = 0;

    // Send messages to all recipients
    for (const recipient of recipients) {
      try {
        const result = await whatsappService.sendTextMessage(sessionId, recipient, message);
        results.push({ ...result, recipient });
        sent++;
      } catch (error) {
        results.push({
          success: false,
          recipient,
          error: error.message,
          timestamp: new Date()
        });
        failed++;
      }
    }

    res.json({
      success: true,
      data: {
        total: recipients.length,
        sent,
        failed,
        results
      }
    });
  } catch (error) {
    logger.error('Failed to send bulk messages:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
