# 🚀 Deployment Guide

This guide covers deploying the WhatsApp API server to various platforms.

## 📋 Prerequisites

- Docker and Docker Compose installed
- A VPS or cloud server (Ubuntu 20.04+ recommended)
- Domain name (optional, for production)
- SSL certificate (for production)

## 🐳 Docker Deployment (Recommended)

### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Add user to docker group
sudo usermod -aG docker $USER
```

### 2. Deploy Application

```bash
# Clone repository
git clone <your-repo-url>
cd whatsapp-api-server

# Copy environment file
cp env.example .env

# Edit configuration
nano .env

# Deploy
chmod +x deploy.sh
./deploy.sh
```

### 3. Configure Firewall

```bash
# Allow necessary ports
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw allow 8080  # API Server
sudo ufw allow 3000  # WAHA Service (if needed externally)
sudo ufw enable
```

## ☁️ Cloud Platform Deployments

### DigitalOcean

1. **Create Droplet**
   - Choose Ubuntu 20.04 LTS
   - Minimum 2GB RAM, 1 CPU
   - Add SSH key

2. **Deploy Application**
   ```bash
   # SSH into droplet
   ssh root@your-droplet-ip
   
   # Follow Docker deployment steps above
   ```

3. **Configure Domain (Optional)**
   - Point domain to droplet IP
   - Set up Nginx reverse proxy
   - Configure SSL with Let's Encrypt

### AWS EC2

1. **Launch Instance**
   - Choose Ubuntu Server 20.04 LTS
   - Instance type: t3.small or larger
   - Configure security groups (ports 22, 80, 443, 8080)

2. **Deploy Application**
   ```bash
   # Connect to instance
   ssh -i your-key.pem ubuntu@your-instance-ip
   
   # Follow Docker deployment steps
   ```

### Google Cloud Platform

1. **Create VM Instance**
   - Choose Ubuntu 20.04 LTS
   - Machine type: e2-small or larger
   - Allow HTTP/HTTPS traffic

2. **Deploy Application**
   ```bash
   # Connect to instance
   gcloud compute ssh your-instance-name --zone=your-zone
   
   # Follow Docker deployment steps
   ```

### Azure

1. **Create Virtual Machine**
   - Choose Ubuntu 20.04 LTS
   - Size: Standard_B1s or larger
   - Configure network security group

2. **Deploy Application**
   ```bash
   # Connect to VM
   ssh azureuser@your-vm-ip
   
   # Follow Docker deployment steps
   ```

## 🔒 Production Configuration

### 1. Environment Variables

```env
# Production settings
NODE_ENV=production
PORT=8080

# WAHA Configuration
WAHA_URL=http://waha:3000
WAHA_WEBHOOK_URL=https://yourdomain.com/api/webhooks/whatsapp
WAHA_WEBHOOK_EVENTS=message,session.status,message.status

# Security
JWT_SECRET=your-super-secret-jwt-key-here
API_KEY=your-secure-api-key-here

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=uploads/
```

### 2. Nginx Reverse Proxy

```nginx
# /etc/nginx/sites-available/whatsapp-api
server {
    listen 80;
    server_name yourdomain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # API Server
    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # WAHA Service (if needed externally)
    location /waha/ {
        proxy_pass http://localhost:3000/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 3. SSL Certificate with Let's Encrypt

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com

# Test renewal
sudo certbot renew --dry-run
```

### 4. Systemd Service (Optional)

```ini
# /etc/systemd/system/whatsapp-api.service
[Unit]
Description=WhatsApp API Server
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/path/to/whatsapp-api-server
ExecStart=/usr/local/bin/docker-compose up -d
ExecStop=/usr/local/bin/docker-compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start service
sudo systemctl enable whatsapp-api.service
sudo systemctl start whatsapp-api.service
```

## 📊 Monitoring and Logging

### 1. Log Management

```bash
# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f api-server
docker-compose logs -f waha

# Log rotation
sudo nano /etc/logrotate.d/whatsapp-api
```

### 2. Health Monitoring

```bash
# Create health check script
cat > /home/ubuntu/health-check.sh << 'EOF'
#!/bin/bash
API_URL="http://localhost:8080/health"
if curl -f -s $API_URL > /dev/null; then
    echo "$(date): API is healthy"
else
    echo "$(date): API is down, restarting..."
    cd /path/to/whatsapp-api-server
    docker-compose restart
fi
EOF

chmod +x /home/ubuntu/health-check.sh

# Add to crontab (check every 5 minutes)
(crontab -l 2>/dev/null; echo "*/5 * * * * /home/ubuntu/health-check.sh >> /var/log/whatsapp-api-health.log 2>&1") | crontab -
```

### 3. Backup Strategy

```bash
# Create backup script
cat > /home/ubuntu/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/home/ubuntu/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup application data
tar -czf $BACKUP_DIR/whatsapp-api-$DATE.tar.gz \
    /path/to/whatsapp-api-server/data \
    /path/to/whatsapp-api-server/logs \
    /path/to/whatsapp-api-server/uploads

# Keep only last 7 days of backups
find $BACKUP_DIR -name "whatsapp-api-*.tar.gz" -mtime +7 -delete
EOF

chmod +x /home/ubuntu/backup.sh

# Add to crontab (daily backup at 2 AM)
(crontab -l 2>/dev/null; echo "0 2 * * * /home/ubuntu/backup.sh >> /var/log/whatsapp-api-backup.log 2>&1") | crontab -
```

## 🔧 Troubleshooting

### Common Issues

1. **Port Already in Use**
   ```bash
   # Check what's using the port
   sudo netstat -tulpn | grep :8080
   
   # Kill the process
   sudo kill -9 <PID>
   ```

2. **Docker Permission Issues**
   ```bash
   # Add user to docker group
   sudo usermod -aG docker $USER
   
   # Logout and login again
   ```

3. **Out of Memory**
   ```bash
   # Check memory usage
   free -h
   
   # Add swap space
   sudo fallocate -l 2G /swapfile
   sudo chmod 600 /swapfile
   sudo mkswap /swapfile
   sudo swapon /swapfile
   ```

4. **SSL Certificate Issues**
   ```bash
   # Check certificate status
   sudo certbot certificates
   
   # Renew certificate
   sudo certbot renew
   ```

### Performance Optimization

1. **Increase File Limits**
   ```bash
   # Edit limits.conf
   sudo nano /etc/security/limits.conf
   
   # Add these lines
   * soft nofile 65536
   * hard nofile 65536
   ```

2. **Optimize Docker**
   ```bash
   # Edit daemon.json
   sudo nano /etc/docker/daemon.json
   
   # Add configuration
   {
     "log-driver": "json-file",
     "log-opts": {
       "max-size": "10m",
       "max-file": "3"
     }
   }
   ```

## 📈 Scaling

### Horizontal Scaling

1. **Load Balancer Setup**
   - Use Nginx or HAProxy
   - Configure multiple API server instances
   - Implement session affinity

2. **Database Integration**
   - Add Redis for session storage
   - Use PostgreSQL for message history
   - Implement proper data persistence

### Vertical Scaling

1. **Resource Monitoring**
   ```bash
   # Install monitoring tools
   sudo apt install htop iotop nethogs
   
   # Monitor resources
   htop
   ```

2. **Optimize Configuration**
   - Increase Docker memory limits
   - Tune Node.js settings
   - Optimize WAHA configuration

## 🚨 Security Checklist

- [ ] Change default passwords
- [ ] Enable firewall
- [ ] Configure SSL/TLS
- [ ] Set up proper authentication
- [ ] Implement rate limiting
- [ ] Regular security updates
- [ ] Monitor logs for suspicious activity
- [ ] Backup data regularly
- [ ] Use environment variables for secrets
- [ ] Restrict file permissions

## 📞 Support

For deployment issues:
- Check logs: `docker-compose logs -f`
- Verify configuration: `docker-compose config`
- Test connectivity: `curl http://localhost:8080/health`
- Review documentation: `/api-docs`

---

**Happy Deploying! 🚀**
