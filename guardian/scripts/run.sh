#!/bin/bash
# Guardian Bot Run Script

set -e

TIER="${1:-all}"

echo "🛡️ Running Guardian Bot..."
echo "Tier: $TIER"
echo ""

case "$TIER" in
    p0)
        npm run guardian:p0
        ;;
    p1)
        npm run guardian:p1
        ;;
    p2)
        npm run guardian:p2
        ;;
    p3)
        npm run guardian:p3
        ;;
    validate)
        npm run guardian:validate
        ;;
    ci)
        npm run guardian:ci
        ;;
    *)
        npm run guardian
        ;;
esac

EXIT_CODE=$?

if [ $EXIT_CODE -eq 0 ]; then
    echo ""
    echo "✅ Guardian completed successfully"
elif [ $EXIT_CODE -eq 1 ]; then
    echo ""
    echo "⚠️ Guardian found issues (warnings/failures)"
elif [ $EXIT_CODE -eq 2 ]; then
    echo ""
    echo "🔴 Guardian found CRITICAL issues"
else
    echo ""
    echo "❌ Guardian crashed (exit code: $EXIT_CODE)"
fi

echo ""
echo "Reports available in: guardian-reports/"
echo "  - guardian-report.json (machine readable)"
echo "  - guardian-report.html (human readable)"

exit $EXIT_CODE