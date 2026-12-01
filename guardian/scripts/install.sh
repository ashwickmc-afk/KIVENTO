#!/bin/bash
# Guardian Bot Installation Script

set -e

echo "🛡️ Installing Guardian Bot for OrderDesk..."

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 18+ required. Current: $(node --version)"
    exit 1
fi

echo "✓ Node.js $(node --version)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create reports directory
mkdir -p guardian-reports

# Make scripts executable
chmod +x scripts/*.sh

echo ""
echo "✅ Guardian Bot installed successfully!"
echo ""
echo "Usage:"
echo "  npm run guardian          # Run all checks"
echo "  npm run guardian:p0       # Run P0 (critical) checks only"
echo "  npm run guardian:p1       # Run P0+P1 checks"
echo "  npm run guardian:validate # Run self-validation against fixtures"
echo "  npm run guardian:ci       # Run in CI mode"
echo ""
echo "Configuration: guardian/config/guardian.yaml"
echo "Reports output: guardian-reports/"