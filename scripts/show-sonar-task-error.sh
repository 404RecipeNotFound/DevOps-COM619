#!/bin/bash
set -euo pipefail

# The quality gate action only says "404" when SonarQube accepts a scan but then fails to process it.
# This asks SonarQube what happened to the scan and prints the real reason.

REPORT=".scannerwork/report-task.txt"

if [[ ! -f "$REPORT" ]]; then
  echo "No scan report found, so the scan itself didn't finish."
  exit 0
fi

TASK_ID=$(sed -n 's/^ceTaskId=//p' "$REPORT")
TASK=$(curl -sS --fail -u "${SONAR_TOKEN}:" "${SONAR_HOST_URL%/}/api/ce/task?id=${TASK_ID}")

STATUS=$(jq -r '.task.status' <<< "$TASK")
echo "SonarQube processing status: $STATUS"

if [[ "$STATUS" == "SUCCESS" ]]; then
  echo "The scan was processed, so check the quality gate on the SonarQube dashboard."
else
  echo "::error::SonarQube could not process the scan ($STATUS): $(jq -r '.task.errorMessage // "no error message given"' <<< "$TASK" | head -n 1)"
  jq -r '.task.errorMessage // empty' <<< "$TASK"
fi
