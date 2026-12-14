#!/bin/bash
set -euo pipefail

jq -c '.issues[]' sonar-issues.json | while IFS= read -r issue; do

SONAR_KEY=$(jq -r '.key' <<< "$issue")
MESSAGE=$(jq -r '.message' <<< "$issue")
SEVERITY=$(jq -r '.severity' <<< "$issue")
RULE=$(jq -r '.rule' <<< "$issue")
COMPONENT=$(jq -r '.component' <<< "$issue")
LINE=$(jq -r '.line // "Unknown"' <<< "$issue")

# Find an existing GitHub issue, including closed issues
EXISTING=$(gh issue list \
  --state all \
  --search "\"[SONAR:$SONAR_KEY]\" in:title" \
  --json number,state,title \
  --limit 1000 |
  jq -c --arg key "$SONAR_KEY" \
  '[.[] | select(.title | startswith("[SONAR:" + $key + "]"))] | first // empty')

if [[ -z "$EXISTING" ]]; then

  # Create a new GitHub issue
  gh issue create \
    --title "[SONAR:$SONAR_KEY] $MESSAGE" \
    --label "sonarqube" \
    --body "$(cat <<EOF
SonarQube detected a code issue.

**Issue Key**
$SONAR_KEY

**Severity**
$SEVERITY

**Rule**
$RULE

**Component**
$COMPONENT

**Line**
$LINE

---
This issue was automatically generated from SonarQube.
EOF
)"

  echo "Created GitHub issue for SonarQube issue $SONAR_KEY"

else

  ISSUE_NUMBER=$(jq -r '.number' <<< "$EXISTING")
  ISSUE_STATE=$(jq -r '.state' <<< "$EXISTING")

  if [[ "$ISSUE_STATE" == "CLOSED" ]]; then

    echo "SonarQube issue $SONAR_KEY has reappeared."
    echo "Reopening GitHub issue #$ISSUE_NUMBER..."

    gh issue reopen "$ISSUE_NUMBER" \
      --comment "Automatically reopened because SonarQube has detected this issue again."

  else

    echo "GitHub issue #$ISSUE_NUMBER already exists and is open."

  fi

fi

done