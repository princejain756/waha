#!/bin/bash

# Start WhatsApp API services
echo "🚀 Starting WhatsApp API services..."

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from template..."
    cp env.example .env
    echo "📝 Please edit .env file with your configuration."
fi

# Start services
docker-compose up -d

echo "✅ Services started successfully!"
echo ""
echo "📋 Service URLs:"
echo "   • API Server: http://localhost:8080"
echo "   • WAHA Service: http://localhost:3000"
echo "   • Dashboard: http://localhost:8080/dashboard"
echo "   • API Documentation: http://localhost:8080/api-docs"
echo ""
echo "📱 To get started:"
echo "   1. Open http://localhost:8080/dashboard"
echo "   2. Create a new session"
echo "   3. Scan QR code with WhatsApp"
echo "   4. Start sending messages!"
