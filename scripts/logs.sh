#!/bin/bash

# Show WhatsApp API logs
echo "📋 Showing WhatsApp API logs..."

# Check if any services are running
if ! docker-compose ps | grep -q "Up"; then
    echo "⚠️  No services are currently running."
    echo "   Start services with: ./scripts/start.sh"
    exit 1
fi

# Show logs with follow option if specified
if [ "$1" = "-f" ] || [ "$1" = "--follow" ]; then
    echo "📊 Following logs (Press Ctrl+C to stop)..."
    docker-compose logs -f
else
    echo "📊 Recent logs:"
    docker-compose logs --tail=50
    echo ""
    echo "💡 To follow logs in real-time, run: ./scripts/logs.sh -f"
fi
