const express = require('express');
const router = express.Router();
const logger = require('../utils/logger');

/**
 * @swagger
 * components:
 *   schemas:
 *     WebhookEvent:
 *       type: object
 *       properties:
 *         event:
 *           type: string
 *           description: Event type
 *         sessionId:
 *           type: string
 *           description: Session identifier
 *         data:
 *           type: object
 *           description: Event data
 *         timestamp:
 *           type: string
 *           format: date-time
 *           description: Event timestamp
 */

/**
 * @swagger
 * /api/webhooks/whatsapp:
 *   post:
 *     summary: WhatsApp webhook endpoint
 *     tags: [Webhooks]
 *     description: Receives webhook events from WAHA for incoming messages and status updates
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               event:
 *                 type: string
 *                 description: Event type
 *                 example: "message"
 *               sessionId:
 *                 type: string
 *                 description: Session identifier
 *                 example: "my-session-1"
 *               data:
 *                 type: object
 *                 description: Event data containing message details
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post('/whatsapp', async (req, res) => {
  try {
    const { event, sessionId, data } = req.body;

    logger.info(`Received webhook event: ${event} for session: ${sessionId}`);

    // Process different types of webhook events
    switch (event) {
      case 'message':
        await handleIncomingMessage(sessionId, data);
        break;
      case 'session.status':
        await handleSessionStatusUpdate(sessionId, data);
        break;
      case 'message.status':
        await handleMessageStatusUpdate(sessionId, data);
        break;
      default:
        logger.warn(`Unknown webhook event type: ${event}`);
    }

    res.json({
      success: true,
      message: 'Webhook processed successfully'
    });
  } catch (error) {
    logger.error('Failed to process webhook:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to process webhook'
    });
  }
});

/**
 * Handle incoming messages
 * @param {string} sessionId - Session identifier
 * @param {Object} data - Message data
 */
async function handleIncomingMessage(sessionId, data) {
  try {
    logger.info(`Incoming message in session ${sessionId}:`, {
      from: data.from,
      messageId: data.id,
      type: data.type,
      timestamp: data.timestamp
    });

    // You can add custom logic here to process incoming messages
    // For example, auto-reply, message logging, etc.
    
    // Example: Log message details
    const messageInfo = {
      sessionId,
      messageId: data.id,
      from: data.from,
      to: data.to,
      type: data.type,
      text: data.text || data.caption || '',
      timestamp: data.timestamp,
      receivedAt: new Date()
    };

    logger.info('Message details:', messageInfo);

    // Example: Auto-reply logic (uncomment to enable)
    /*
    if (data.text && data.text.toLowerCase().includes('hello')) {
      const whatsappService = require('../services/whatsappService');
      await whatsappService.sendTextMessage(
        sessionId,
        data.from,
        'Hello! Thank you for your message. This is an automated reply.'
      );
    }
    */

  } catch (error) {
    logger.error('Error handling incoming message:', error.message);
  }
}

/**
 * Handle session status updates
 * @param {string} sessionId - Session identifier
 * @param {Object} data - Status data
 */
async function handleSessionStatusUpdate(sessionId, data) {
  try {
    logger.info(`Session status update for ${sessionId}:`, data);

    // You can add custom logic here based on session status changes
    // For example, notify connected clients via Socket.IO
    
    const { getIO } = require('../io');
    const io = getIO();
    if (io) {
      io.to(sessionId).emit('session_status', {
        sessionId,
        status: data.status,
        timestamp: new Date()
      });
    }

  } catch (error) {
    logger.error('Error handling session status update:', error.message);
  }
}

/**
 * Handle message status updates
 * @param {string} sessionId - Session identifier
 * @param {Object} data - Status data
 */
async function handleMessageStatusUpdate(sessionId, data) {
  try {
    logger.info(`Message status update for session ${sessionId}:`, {
      messageId: data.id,
      status: data.status,
      timestamp: data.timestamp
    });

    // You can add custom logic here based on message status changes
    // For example, update message tracking, notify clients, etc.

  } catch (error) {
    logger.error('Error handling message status update:', error.message);
  }
}

/**
 * @swagger
 * /api/webhooks/test:
 *   post:
 *     summary: Test webhook endpoint
 *     tags: [Webhooks]
 *     description: Test endpoint to verify webhook functionality
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 description: Test message
 *                 example: "Test webhook"
 *     responses:
 *       200:
 *         description: Webhook test successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.post('/test', (req, res) => {
  try {
    const { message } = req.body;
    
    logger.info('Webhook test received:', { message });
    
    res.json({
      success: true,
      message: 'Webhook test successful',
      timestamp: new Date().toISOString(),
      receivedMessage: message
    });
  } catch (error) {
    logger.error('Webhook test failed:', error.message);
    res.status(500).json({
      success: false,
      error: 'Webhook test failed'
    });
  }
});

module.exports = router;
