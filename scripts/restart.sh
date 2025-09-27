#!/bin/bash

# Restart WhatsApp API services
echo "🔄 Restarting WhatsApp API services..."

docker-compose down
docker-compose up -d

echo "✅ Services restarted successfully!"
echo ""
echo "📋 Service URLs:"
echo "   • API Server: http://localhost:8080"
echo "   • WAHA Service: http://localhost:3000"
echo "   • Dashboard: http://localhost:8080/dashboard"
