#!/bin/bash

# WhatsApp API Deployment Script
# This script deploys the WhatsApp API server using Docker Compose

set -e

echo "🚀 Starting WhatsApp API deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create necessary directories
print_status "Creating necessary directories..."
mkdir -p logs
mkdir -p uploads
mkdir -p data

# Set proper permissions
chmod 755 logs uploads data

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    print_status "Creating .env file from template..."
    cp env.example .env
    print_warning "Please edit .env file with your configuration before starting the services."
fi

# Stop existing containers if running
print_status "Stopping existing containers..."
docker-compose down --remove-orphans || true

# Build and start services
print_status "Building and starting services..."
docker-compose up --build -d

# Wait for services to be ready
print_status "Waiting for services to be ready..."
sleep 10

# Check if services are running
print_status "Checking service status..."
if docker-compose ps | grep -q "Up"; then
    print_success "Services are running successfully!"
    
    echo ""
    echo "🎉 WhatsApp API is now running!"
    echo ""
    echo "📋 Service URLs:"
    echo "   • API Server: http://localhost:8080"
    echo "   • WAHA Service: http://localhost:3000"
    echo "   • Dashboard: http://localhost:8080/dashboard"
    echo "   • API Documentation: http://localhost:8080/api-docs"
    echo "   • Health Check: http://localhost:8080/health"
    echo ""
    echo "📱 Next Steps:"
    echo "   1. Open http://localhost:8080/dashboard in your browser"
    echo "   2. Create a new session"
    echo "   3. Scan the QR code with WhatsApp"
    echo "   4. Start sending messages via API!"
    echo ""
    echo "📚 Documentation:"
    echo "   • Full API docs: http://localhost:8080/api-docs"
    echo "   • GitHub: https://github.com/your-repo/whatsapp-api"
    echo ""
    
else
    print_error "Failed to start services. Check logs with: docker-compose logs"
    exit 1
fi

# Show logs
print_status "Showing recent logs..."
docker-compose logs --tail=20
