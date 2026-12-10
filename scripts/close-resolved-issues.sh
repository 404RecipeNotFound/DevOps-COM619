#!/bin/bash
set -euo pipefail

echo "Checking existing GitHub SonarQube issues..."

gh issue list \
  --state open \
  --label "sonarqube" \
  --limit 1000 \
  --json number,title |
jq -c '.[]' |
while IFS= read -r github_issue; do

  ISSUE_NUMBER=$(jq -r '.number' <<< "$github_issue")
  TITLE=$(jq -r '.title' <<< "$github_issue")

  # Extract SonarQube issue key from the GitHub title
  SONAR_KEY=$(echo "$TITLE" | sed -n 's/^\[SONAR:\([^]]*\)\].*/\1/p')

  if [[ -z "$SONAR_KEY" ]]; then
    echo "Skipping issue #$ISSUE_NUMBER: No SonarQube key found."
    continue
  fi

  # Check whether this issue still exists in SonarQube
  if jq -e --arg key "$SONAR_KEY" \
    '.issues | any(.key == $key)' sonar-issues.json >/dev/null; then

    echo "SonarQube issue $SONAR_KEY still exists. Leaving GitHub issue #$ISSUE_NUMBER open."

  else

    echo "SonarQube issue $SONAR_KEY no longer exists."
    echo "Closing GitHub issue #$ISSUE_NUMBER..."

    gh issue close "$ISSUE_NUMBER" \
      --reason completed \
      --comment "Automatically closed because the corresponding SonarQube issue ($SONAR_KEY) is no longer present in the unresolved SonarQube issues."

  fi

done