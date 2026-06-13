#!/bin/bash
set -e
echo "🤖 Nexus Bot Setup Script"
echo "========================="

# Check Node.js
node_version=$(node -v 2>/dev/null | cut -d'v' -f2 | cut -d'.' -f1)
if [ -z "$node_version" ] || [ "$node_version" -lt 20 ]; then
  echo "❌ Node.js 20+ required. Install from https://nodejs.org"
  exit 1
fi
echo "✅ Node.js $(node -v)"

# Check .env
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "📝 .env created from .env.example — fill in your values!"
else
  echo "✅ .env exists"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Generate Prisma client
echo "🗄️ Generating Prisma client..."
npm run db:generate

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Edit .env with your Discord token, database credentials, etc."
echo "  2. Start databases: docker-compose up -d postgres redis lavalink"
echo "  3. Run migrations: npm run db:migrate"
echo "  4. Start development: npm run dev"
echo ""
echo "📚 Full guide: README.md"
