const express = require('express');
const router = express.Router();
const whatsappService = require('../services/whatsappService');
const logger = require('../utils/logger');

/**
 * @swagger
 * components:
 *   schemas:
 *     Session:
 *       type: object
 *       properties:
 *         sessionId:
 *           type: string
 *           description: Unique session identifier
 *         status:
 *           type: string
 *           enum: [starting, qr_code, working, failed, stopped]
 *           description: Current session status
 *         qrCode:
 *           type: string
 *           description: Base64 encoded QR code (only when status is qr_code)
 *         phone:
 *           type: string
 *           description: Connected phone number
 *         name:
 *           type: string
 *           description: WhatsApp account name
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Session creation timestamp
 */

/**
 * @swagger
 * /api/sessions:
 *   get:
 *     summary: Get all WhatsApp sessions
 *     tags: [Sessions]
 *     responses:
 *       200:
 *         description: List of all sessions
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Session'
 *       500:
 *         description: Internal server error
 */
router.get('/', async (req, res) => {
  try {
    const sessions = await whatsappService.getAllSessions();
    res.json({
      success: true,
      data: sessions,
      count: sessions.length
    });
  } catch (error) {
    logger.error('Failed to get sessions:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/sessions:
 *   post:
 *     summary: Create a new WhatsApp session
 *     tags: [Sessions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: Unique session identifier
 *                 example: "my-session-1"
 *     responses:
 *       201:
 *         description: Session created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Session'
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post('/', async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID is required'
      });
    }

    const session = await whatsappService.createSession(sessionId);
    
    res.status(201).json({
      success: true,
      data: session
    });
  } catch (error) {
    logger.error('Failed to create session:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/sessions/{sessionId}:
 *   get:
 *     summary: Get session status and QR code
 *     tags: [Sessions]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Session identifier
 *     responses:
 *       200:
 *         description: Session status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Session'
 *       404:
 *         description: Session not found
 *       500:
 *         description: Internal server error
 */
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await whatsappService.getSessionStatus(sessionId);
    
    res.json({
      success: true,
      data: session
    });
  } catch (error) {
    logger.error(`Failed to get session ${req.params.sessionId}:`, error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/sessions/{sessionId}/qr:
 *   get:
 *     summary: Get QR code for session
 *     tags: [Sessions]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Session identifier
 *     responses:
 *       200:
 *         description: QR code retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 qrCode:
 *                   type: string
 *                   description: Base64 encoded QR code image
 *       404:
 *         description: QR code not available
 *       500:
 *         description: Internal server error
 */
router.get('/:sessionId/qr', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const qrCode = whatsappService.getQRCode(sessionId);
    
    if (!qrCode) {
      return res.status(404).json({
        success: false,
        error: 'QR code not available for this session'
      });
    }
    
    res.json({
      success: true,
      qrCode
    });
  } catch (error) {
    logger.error(`Failed to get QR code for session ${req.params.sessionId}:`, error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/sessions/{sessionId}:
 *   delete:
 *     summary: Delete a WhatsApp session
 *     tags: [Sessions]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Session identifier
 *     responses:
 *       200:
 *         description: Session deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       404:
 *         description: Session not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const result = await whatsappService.deleteSession(sessionId);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error(`Failed to delete session ${req.params.sessionId}:`, error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
