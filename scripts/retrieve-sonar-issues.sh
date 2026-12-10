#!/bin/bash
set -euo pipefail

HTTP_CODE=$(curl -sS \
-o sonar-issues.json \
-w "%{http_code}" \
-u "${SONAR_TOKEN}:" \
"${SONAR_HOST_URL}/api/issues/search?componentKeys=${PROJECT_KEY}&resolved=false&ps=500")

echo "SonarQube HTTP status: $HTTP_CODE"

if [[ "$HTTP_CODE" != "200" ]]; then
echo "ERROR: SonarQube returned HTTP $HTTP_CODE"
head -c 1000 sonar-issues.json
exit 1
fi

if ! jq -e '.issues | type == "array"' sonar-issues.json >/dev/null; then
echo "ERROR: SonarQube response is not valid issue JSON"
head -c 1000 sonar-issues.json
exit 1
fi

echo "Retrieved $(jq '.issues | length' sonar-issues.json) issues."