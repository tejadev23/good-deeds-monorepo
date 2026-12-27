#!/usr/bin/env bash
# Prints the API project's Vercel environment variables, ready to paste into
# "Environment Variables" (it accepts a whole .env at once). Contains secrets,
# so always pipe it to the clipboard:
#   scripts/vercel-api-env.sh ~/Downloads/<firebase key>.json https://<web project>.vercel.app | pbcopy
# DATABASE_URL isn't here: the Neon integration sets it.
set -euo pipefail

key_file=${1:?"Usage: $0 <firebase key.json> <web url>"}
web_url=${2:?"Usage: $0 <firebase key.json> <web url>"}
env_file="$(cd "$(dirname "$0")/.." && pwd)/apps/api/.env"

if [ -t 1 ]; then
  echo "This prints secrets. Add '| pbcopy' to copy them instead." >&2
  exit 1
fi

project_id=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).project_id ?? "")' "$key_file")
[ -n "$project_id" ] || { echo "That file isn't a Firebase service account key." >&2; exit 1; }

echo "CORS_ORIGINS=${web_url%/}"
echo "FIREBASE_PROJECT_ID=$project_id"
echo "FIREBASE_SERVICE_ACCOUNT_BASE64=$(base64 < "$key_file" | tr -d '\n')"
for name in CLOUDINARY_CLOUD_NAME CLOUDINARY_API_KEY CLOUDINARY_API_SECRET; do
  line=$(grep -E "^$name=" "$env_file" | tail -1 | tr -d '"')
  [ -n "${line#*=}" ] || { echo "$name is empty in apps/api/.env" >&2; exit 1; }
  echo "$line"
done
echo "Copied the API settings for $project_id." >&2
