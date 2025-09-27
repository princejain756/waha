# 🚀 WhatsApp API Server

A comprehensive, self-hosted WhatsApp API solution using WAHA (WhatsApp HTTP API) with a beautiful dashboard and complete REST API endpoints.

## ✨ Features

- 📱 **WhatsApp Integration**: Send and receive messages using your phone number
- 🔗 **QR Code Linking**: Easy phone linking with QR code scanning
- 📊 **Beautiful Dashboard**: Web-based interface for managing sessions and sending messages
- 🚀 **REST API**: Complete REST API with Swagger documentation
- 📁 **Media Support**: Send images, videos, documents, and audio files
- 🔄 **Bulk Messaging**: Send messages to multiple recipients
- 📡 **Webhooks**: Real-time event notifications
- 🐳 **Docker Ready**: Easy deployment with Docker Compose
- 🔒 **Rate Limiting**: Built-in protection against abuse
- 📝 **Comprehensive Logging**: Detailed logs for monitoring and debugging

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   WhatsApp      │    │   WAHA Service  │    │   API Server    │
│   Mobile App    │◄──►│   (Port 3000)   │◄──►│   (Port 8080)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                       │
                                                       ▼
                                               ┌─────────────────┐
                                               │   Dashboard     │
                                               │   (Web UI)      │
                                               └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for development)
- A smartphone with WhatsApp installed

### 1. Clone and Setup

```bash
git clone <your-repo-url>
cd whatsapp-api-server
cp env.example .env
```

### 2. Deploy with Docker

```bash
# Make deployment script executable
chmod +x deploy.sh

# Deploy the application
./deploy.sh
```

### 3. Access the Dashboard

Open your browser and go to: http://localhost:8080/dashboard

### 4. Create a Session

1. Enter a unique session ID (e.g., "my-session-1")
2. Click "Create New Session"
3. Scan the QR code with WhatsApp:
   - Open WhatsApp on your phone
   - Go to Menu → Linked Devices
   - Tap "Link a Device"
   - Scan the QR code

### 5. Start Sending Messages

Once your session is connected, you can:
- Send text messages
- Send media files (images, videos, documents)
- Send bulk messages
- Monitor session status

## 📚 API Documentation

### Base URL
```
http://localhost:8080
```

### Authentication
Currently, no authentication is required. For production, implement API keys or JWT tokens.

### Endpoints

#### Sessions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sessions` | Get all sessions |
| POST | `/api/sessions` | Create new session |
| GET | `/api/sessions/{id}` | Get session status |
| GET | `/api/sessions/{id}/qr` | Get QR code |
| DELETE | `/api/sessions/{id}` | Delete session |

#### Messages

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/messages/send-text` | Send text message |
| POST | `/api/messages/send-media` | Send media message |
| POST | `/api/messages/send-media-url` | Send media via URL |
| POST | `/api/messages/bulk-send` | Send bulk messages |

#### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/webhooks/whatsapp` | WhatsApp webhook |
| POST | `/api/webhooks/test` | Test webhook |

### Example Usage

#### Create a Session

```bash
curl -X POST http://localhost:8080/api/sessions \
  -H "Content-Type: application/json" \
  -d '{"sessionId": "my-session-1"}'
```

#### Send a Text Message

```bash
curl -X POST http://localhost:8080/api/messages/send-text \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "my-session-1",
    "to": "+1234567890",
    "message": "Hello from WhatsApp API!"
  }'
```

#### Send a Media Message

```bash
curl -X POST http://localhost:8080/api/messages/send-media-url \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "my-session-1",
    "to": "+1234567890",
    "mediaUrl": "https://example.com/image.jpg",
    "type": "image",
    "caption": "Check out this image!"
  }'
```

## 🛠️ Development

### Local Development

1. Install dependencies:
```bash
npm install
```

2. Start WAHA service:
```bash
docker-compose up waha -d
```

3. Start the API server:
```bash
npm run dev
```

### Environment Variables

Copy `env.example` to `.env` and configure:

```env
# Server Configuration
NODE_ENV=development
PORT=8080

# WAHA Configuration
WAHA_URL=http://localhost:3000
WAHA_WEBHOOK_URL=
WAHA_WEBHOOK_EVENTS=message

# Security
JWT_SECRET=your-super-secret-jwt-key-here
API_KEY=your-api-key-here

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=uploads/
```

## 🐳 Docker Deployment

### Using Docker Compose (Recommended)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Manual Docker Build

```bash
# Build the API server
docker build -t whatsapp-api-server .

# Run WAHA service
docker run -d --name waha -p 3000:3000 devlike/waha:latest

# Run API server
docker run -d --name api-server -p 8080:8080 --link waha whatsapp-api-server
```

## 📱 Usage Examples

### JavaScript/Node.js

```javascript
const axios = require('axios');

const API_BASE = 'http://localhost:8080';

// Create a session
async function createSession(sessionId) {
  const response = await axios.post(`${API_BASE}/api/sessions`, {
    sessionId
  });
  return response.data;
}

// Send a message
async function sendMessage(sessionId, to, message) {
  const response = await axios.post(`${API_BASE}/api/messages/send-text`, {
    sessionId,
    to,
    message
  });
  return response.data;
}

// Usage
createSession('my-session-1')
  .then(() => sendMessage('my-session-1', '+1234567890', 'Hello!'))
  .then(result => console.log('Message sent:', result));
```

### Python

```python
import requests

API_BASE = 'http://localhost:8080'

# Create a session
def create_session(session_id):
    response = requests.post(f'{API_BASE}/api/sessions', json={
        'sessionId': session_id
    })
    return response.json()

# Send a message
def send_message(session_id, to, message):
    response = requests.post(f'{API_BASE}/api/messages/send-text', json={
        'sessionId': session_id,
        'to': to,
        'message': message
    })
    return response.json()

# Usage
create_session('my-session-1')
result = send_message('my-session-1', '+1234567890', 'Hello from Python!')
print('Message sent:', result)
```

### PHP

```php
<?php
$apiBase = 'http://localhost:8080';

// Create a session
function createSession($sessionId) {
    global $apiBase;
    $data = ['sessionId' => $sessionId];
    $response = file_get_contents($apiBase . '/api/sessions', false, stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => 'Content-Type: application/json',
            'content' => json_encode($data)
        ]
    ]));
    return json_decode($response, true);
}

// Send a message
function sendMessage($sessionId, $to, $message) {
    global $apiBase;
    $data = [
        'sessionId' => $sessionId,
        'to' => $to,
        'message' => $message
    ];
    $response = file_get_contents($apiBase . '/api/messages/send-text', false, stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => 'Content-Type: application/json',
            'content' => json_encode($data)
        ]
    ]));
    return json_decode($response, true);
}

// Usage
createSession('my-session-1');
$result = sendMessage('my-session-1', '+1234567890', 'Hello from PHP!');
echo 'Message sent: ' . json_encode($result);
?>
```

## 🔧 Management Scripts

The project includes several management scripts in the `scripts/` directory:

- `start.sh` - Start all services
- `stop.sh` - Stop all services
- `restart.sh` - Restart all services
- `logs.sh` - View logs (use `-f` to follow)

## 📊 Monitoring

### Health Check

```bash
curl http://localhost:8080/health
```

### Logs

```bash
# View recent logs
./scripts/logs.sh

# Follow logs in real-time
./scripts/logs.sh -f
```

### Dashboard

Access the web dashboard at: http://localhost:8080/dashboard

## 🚨 Troubleshooting

### Common Issues

1. **QR Code not appearing**
   - Check if WAHA service is running: `docker-compose ps`
   - Check logs: `docker-compose logs waha`

2. **Session not connecting**
   - Ensure your phone has internet connection
   - Try deleting and recreating the session
   - Check if WhatsApp is updated to the latest version

3. **Messages not sending**
   - Verify session status is "working"
   - Check phone number format (include country code)
   - Check logs for error messages

4. **Port conflicts**
   - Change ports in `docker-compose.yml`
   - Update `WAHA_URL` in `.env` file

### Debug Mode

Enable debug logging by setting `LOG_LEVEL=debug` in your `.env` file.

## 🔒 Security Considerations

- **Production Deployment**: Implement proper authentication and authorization
- **API Keys**: Use API keys for production environments
- **Rate Limiting**: Configure appropriate rate limits
- **HTTPS**: Use HTTPS in production
- **Firewall**: Restrict access to necessary ports only
- **Updates**: Keep dependencies updated

## 📈 Performance

- **Rate Limits**: Default 100 requests per 15 minutes per IP
- **File Uploads**: Maximum 10MB per file
- **Concurrent Sessions**: Limited by WAHA service capacity
- **Memory Usage**: ~200MB for API server, ~100MB for WAHA

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [WAHA](https://github.com/devlike/waha) - WhatsApp HTTP API
- [Express.js](https://expressjs.com/) - Web framework
- [Socket.IO](https://socket.io/) - Real-time communication
- [Swagger](https://swagger.io/) - API documentation

## 📞 Support

- 📧 Email: support@yourdomain.com
- 🐛 Issues: [GitHub Issues](https://github.com/your-repo/issues)
- 📖 Documentation: [Full Docs](http://localhost:8080/api-docs)

---

**Happy Messaging! 🚀📱**
