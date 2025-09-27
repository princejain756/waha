#!/usr/bin/env node

/**
 * WhatsApp API Test Script
 * This script tests the basic functionality of the WhatsApp API server
 */

const axios = require('axios');

const API_BASE = process.env.API_BASE || 'http://localhost:8080';
const TEST_SESSION_ID = 'test-session-' + Date.now();

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testAPI() {
  log('\n🚀 Starting WhatsApp API Tests...\n', 'cyan');

  try {
    // Test 1: Health Check
    log('1. Testing health check...', 'blue');
    const healthResponse = await axios.get(`${API_BASE}/health`);
    if (healthResponse.data.status === 'OK') {
      log('   ✅ Health check passed', 'green');
    } else {
      throw new Error('Health check failed');
    }

    // Test 2: Get all sessions
    log('\n2. Testing get all sessions...', 'blue');
    const sessionsResponse = await axios.get(`${API_BASE}/api/sessions`);
    log(`   ✅ Found ${sessionsResponse.data.count} existing sessions`, 'green');

    // Test 3: Create a new session
    log('\n3. Testing create session...', 'blue');
    const createResponse = await axios.post(`${API_BASE}/api/sessions`, {
      sessionId: TEST_SESSION_ID
    });
    if (createResponse.data.success) {
      log('   ✅ Session created successfully', 'green');
    } else {
      throw new Error('Failed to create session');
    }

    // Test 4: Get session status
    log('\n4. Testing get session status...', 'blue');
    const statusResponse = await axios.get(`${API_BASE}/api/sessions/${TEST_SESSION_ID}`);
    if (statusResponse.data.success) {
      log(`   ✅ Session status: ${statusResponse.data.data.status}`, 'green');
      if (statusResponse.data.data.qrCode) {
        log('   📱 QR Code available for scanning', 'yellow');
      }
    } else {
      throw new Error('Failed to get session status');
    }

    // Test 5: Test webhook endpoint
    log('\n5. Testing webhook endpoint...', 'blue');
    const webhookResponse = await axios.post(`${API_BASE}/api/webhooks/test`, {
      message: 'Test webhook message'
    });
    if (webhookResponse.data.success) {
      log('   ✅ Webhook test passed', 'green');
    } else {
      throw new Error('Webhook test failed');
    }

    // Test 6: Test send message (will fail if session not connected)
    log('\n6. Testing send message...', 'blue');
    try {
      const messageResponse = await axios.post(`${API_BASE}/api/messages/send-text`, {
        sessionId: TEST_SESSION_ID,
        to: '+1234567890',
        message: 'Test message from API'
      });
      if (messageResponse.data.success) {
        log('   ✅ Message sent successfully', 'green');
      } else {
        log('   ⚠️  Message send failed (session may not be connected)', 'yellow');
      }
    } catch (error) {
      log('   ⚠️  Message send failed (session may not be connected)', 'yellow');
    }

    // Test 7: Clean up - Delete test session
    log('\n7. Cleaning up test session...', 'blue');
    try {
      await axios.delete(`${API_BASE}/api/sessions/${TEST_SESSION_ID}`);
      log('   ✅ Test session deleted', 'green');
    } catch (error) {
      log('   ⚠️  Failed to delete test session', 'yellow');
    }

    log('\n🎉 All tests completed successfully!', 'green');
    log('\n📋 Next Steps:', 'cyan');
    log('   1. Open http://localhost:8080/dashboard in your browser', 'reset');
    log('   2. Create a new session', 'reset');
    log('   3. Scan the QR code with WhatsApp', 'reset');
    log('   4. Start sending messages!', 'reset');
    log('\n📚 API Documentation: http://localhost:8080/api-docs', 'cyan');

  } catch (error) {
    log(`\n❌ Test failed: ${error.message}`, 'red');
    if (error.response) {
      log(`   Status: ${error.response.status}`, 'red');
      log(`   Response: ${JSON.stringify(error.response.data, null, 2)}`, 'red');
    }
    process.exit(1);
  }
}

// Run the tests
if (require.main === module) {
  testAPI();
}

module.exports = { testAPI };
