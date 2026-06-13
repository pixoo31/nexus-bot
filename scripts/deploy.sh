#!/bin/bash
set -e
echo "🚀 Deploying Nexus Bot..."
echo "========================="

# Pull latest
git pull origin main

# Build
echo "🔨 Building..."
npm run build

# Run migrations
echo "🗄️ Running migrations..."
npm run db:migrate

# Restart with PM2
echo "⚡ Restarting bot..."
pm2 restart nexus-bot || pm2 start ecosystem.config.js --env production

echo "✅ Deploy complete!"
pm2 status nexus-bot
