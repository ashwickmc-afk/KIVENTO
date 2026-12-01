#!/bin/bash
# Guardian Bot Self-Validation Script
# Tests Guardian against deliberately broken/good fixtures

set -e

echo "🔬 Guardian Self-Validation"
echo "============================"
echo ""
echo "This validates Guardian's ability to:"
echo "  1. Detect real bugs in broken fixtures"
echo "  2. NOT report false positives on good code"
echo ""

# Run validation
npm run guardian:validate

EXIT_CODE=$?

echo ""
echo "=================================="

if [ $EXIT_CODE -eq 0 ]; then
    echo "✅ Self-validation PASSED"
    echo "Guardian correctly detects bugs and avoids false positives"
elif [ $EXIT_CODE -eq 2 ]; then
    echo "🔴 Self-validation FAILED - CRITICAL"
    echo "Guardian failed to detect known bugs or reported false positives"
else
    echo "❌ Self-validation error (exit code: $EXIT_CODE)"
fi

echo ""
echo "Fixtures tested:"
echo "  Broken: guardian/fixtures/broken/"
echo "  Good:   guardian/fixtures/good/"

exit $EXIT_CODE