const axios = require('axios');
const QRCode = require('qrcode');
const logger = require('../utils/logger');

class WhatsAppService {
  constructor() {
    this.wahaUrl = process.env.WAHA_URL || 'http://localhost:3000';
    this.sessions = new Map();
    this.qrCodes = new Map();
  }

  /**
   * Initialize a new WhatsApp session
   * @param {string} sessionId - Unique session identifier
   * @returns {Promise<Object>} Session information
   */
  async createSession(sessionId) {
    try {
      logger.info(`Creating new WhatsApp session: ${sessionId}`);
      
      const response = await axios.post(`${this.wahaUrl}/sessions/${sessionId}/start`, {
        webhook: process.env.WAHA_WEBHOOK_URL,
        webhookEvents: process.env.WAHA_WEBHOOK_EVENTS?.split(',') || ['message']
      });

      this.sessions.set(sessionId, {
        id: sessionId,
        status: 'starting',
        createdAt: new Date(),
        lastActivity: new Date()
      });

      logger.info(`Session ${sessionId} created successfully`);
      return {
        sessionId,
        status: 'starting',
        message: 'Session created, waiting for QR code...'
      };
    } catch (error) {
      logger.error(`Failed to create session ${sessionId}:`, error.message);
      throw new Error(`Failed to create session: ${error.message}`);
    }
  }

  /**
   * Get session status and QR code if available
   * @param {string} sessionId - Session identifier
   * @returns {Promise<Object>} Session status and QR code
   */
  async getSessionStatus(sessionId) {
    try {
      const response = await axios.get(`${this.wahaUrl}/sessions/${sessionId}`);
      const sessionData = response.data;
      
      // Update session info
      if (this.sessions.has(sessionId)) {
        const session = this.sessions.get(sessionId);
        session.status = sessionData.status;
        session.lastActivity = new Date();
        this.sessions.set(sessionId, session);
      }

      let qrCode = null;
      if (sessionData.status === 'QR_CODE') {
        qrCode = await this.generateQRCode(sessionData.qr);
        this.qrCodes.set(sessionId, qrCode);
      }

      return {
        sessionId,
        status: sessionData.status,
        qrCode,
        phone: sessionData.phone,
        name: sessionData.name,
        createdAt: this.sessions.get(sessionId)?.createdAt
      };
    } catch (error) {
      logger.error(`Failed to get session status for ${sessionId}:`, error.message);
      throw new Error(`Failed to get session status: ${error.message}`);
    }
  }

  /**
   * Generate QR code from text
   * @param {string} qrText - QR code text
   * @returns {Promise<string>} Base64 encoded QR code image
   */
  async generateQRCode(qrText) {
    try {
      const qrCodeDataURL = await QRCode.toDataURL(qrText, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      return qrCodeDataURL;
    } catch (error) {
      logger.error('Failed to generate QR code:', error.message);
      throw new Error('Failed to generate QR code');
    }
  }

  /**
   * Send text message
   * @param {string} sessionId - Session identifier
   * @param {string} to - Recipient phone number
   * @param {string} message - Message text
   * @returns {Promise<Object>} Send result
   */
  async sendTextMessage(sessionId, to, message) {
    try {
      logger.info(`Sending text message from ${sessionId} to ${to}`);
      
      const response = await axios.post(`${this.wahaUrl}/sessions/${sessionId}/sendText`, {
        to: to,
        text: message
      });

      logger.info(`Message sent successfully: ${response.data.id}`);
      return {
        success: true,
        messageId: response.data.id,
        to,
        message,
        timestamp: new Date()
      };
    } catch (error) {
      logger.error(`Failed to send text message:`, error.message);
      throw new Error(`Failed to send message: ${error.message}`);
    }
  }

  /**
   * Send media message (image, video, document)
   * @param {string} sessionId - Session identifier
   * @param {string} to - Recipient phone number
   * @param {string} mediaUrl - Media file URL or base64
   * @param {string} type - Media type (image, video, document, audio)
   * @param {string} caption - Optional caption
   * @returns {Promise<Object>} Send result
   */
  async sendMediaMessage(sessionId, to, mediaUrl, type, caption = '') {
    try {
      logger.info(`Sending ${type} message from ${sessionId} to ${to}`);
      
      const payload = {
        to: to,
        caption: caption
      };

      // Add media based on type
      if (type === 'image') {
        payload.image = mediaUrl;
      } else if (type === 'video') {
        payload.video = mediaUrl;
      } else if (type === 'document') {
        payload.document = mediaUrl;
      } else if (type === 'audio') {
        payload.audio = mediaUrl;
      }

      const response = await axios.post(`${this.wahaUrl}/sessions/${sessionId}/send${type.charAt(0).toUpperCase() + type.slice(1)}`, payload);

      logger.info(`Media message sent successfully: ${response.data.id}`);
      return {
        success: true,
        messageId: response.data.id,
        to,
        type,
        caption,
        timestamp: new Date()
      };
    } catch (error) {
      logger.error(`Failed to send ${type} message:`, error.message);
      throw new Error(`Failed to send ${type} message: ${error.message}`);
    }
  }

  /**
   * Get all sessions
   * @returns {Array} List of sessions
   */
  async getAllSessions() {
    try {
      const response = await axios.get(`${this.wahaUrl}/sessions`);
      return response.data;
    } catch (error) {
      logger.error('Failed to get sessions:', error.message);
      throw new Error('Failed to get sessions');
    }
  }

  /**
   * Delete a session
   * @param {string} sessionId - Session identifier
   * @returns {Promise<Object>} Delete result
   */
  async deleteSession(sessionId) {
    try {
      logger.info(`Deleting session: ${sessionId}`);
      
      await axios.delete(`${this.wahaUrl}/sessions/${sessionId}`);
      
      // Remove from local cache
      this.sessions.delete(sessionId);
      this.qrCodes.delete(sessionId);

      logger.info(`Session ${sessionId} deleted successfully`);
      return {
        success: true,
        message: 'Session deleted successfully'
      };
    } catch (error) {
      logger.error(`Failed to delete session ${sessionId}:`, error.message);
      throw new Error(`Failed to delete session: ${error.message}`);
    }
  }

  /**
   * Get session info
   * @param {string} sessionId - Session identifier
   * @returns {Object} Session information
   */
  getSessionInfo(sessionId) {
    return this.sessions.get(sessionId) || null;
  }

  /**
   * Get QR code for session
   * @param {string} sessionId - Session identifier
   * @returns {string|null} Base64 encoded QR code
   */
  getQRCode(sessionId) {
    return this.qrCodes.get(sessionId) || null;
  }
}

module.exports = new WhatsAppService();
