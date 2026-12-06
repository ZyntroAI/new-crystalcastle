#!/usr/bin/env bash
# Runs after `supabase start`, in CI and locally. Two jobs:
#   1. Read URLs and keys from `supabase status`, mask them in logs, export them to the job.
#   2. Check the running stack against supabase/config.toml with real requests. A mismatch
#      fails here, naming the setting, instead of as a confusing 429 deep in a test.
set -euo pipefail

fail() { echo "::error::$*" >&2; exit 1; }

eval "$(python3 - <<'PY'
import shlex, tomllib
c = tomllib.load(open("supabase/config.toml", "rb"))
pairs = {
    "PROJECT_ID": c["project_id"],
    "EXPECT_MAX_FREQUENCY": c["auth"]["email"]["max_frequency"],
    "EXPECT_EMAIL_SENT": str(c["auth"]["rate_limit"]["email_sent"]),
}
for key, value in pairs.items():
    print(f"{key}={shlex.quote(value)}")
PY
)"

STATUS_FILE="${RUNNER_TEMP:-/tmp}/supabase-status.env"
supabase status -o env > "$STATUS_FILE" || fail "'supabase status' failed. Did 'supabase start' finish?"
value() { grep -E "^$1=" "$STATUS_FILE" | head -1 | cut -d= -f2- | tr -d '"'; }
API_URL="$(value API_URL)"
ANON_KEY="$(value ANON_KEY)"
SERVICE_ROLE_KEY="$(value SERVICE_ROLE_KEY)"
if [ -z "$API_URL" ] || [ -z "$ANON_KEY" ] || [ -z "$SERVICE_ROLE_KEY" ]; then
  fail "'supabase status' did not return API_URL, ANON_KEY and SERVICE_ROLE_KEY"
fi

# Mask before anything is written, so the keys never appear in the log.
echo "::add-mask::$ANON_KEY"
echo "::add-mask::$SERVICE_ROLE_KEY"
if [ -n "${GITHUB_ENV:-}" ]; then
  {
    echo "E2E_SUPABASE_URL=$API_URL"
    echo "E2E_SUPABASE_ANON_KEY=$ANON_KEY"
    echo "E2E_SUPABASE_SERVICE_KEY=$SERVICE_ROLE_KEY"
  } >> "$GITHUB_ENV"
fi

echo "config.toml expects: max_frequency=$EXPECT_MAX_FREQUENCY, email_sent=$EXPECT_EMAIL_SENT"

# Auth is up and offers email sign-in, which the magic-link flow needs.
settings="$(curl -fsS "$API_URL/auth/v1/settings" -H "apikey: $ANON_KEY")"
echo "$settings" | grep -Eq '"email":[[:space:]]*true' || fail "Auth settings do not enable email sign-in"
echo "auth: email sign-in enabled"

# Migrations applied: the service role can reach the admins table.
code="$(curl -s -o /dev/null -w '%{http_code}' -H "apikey: $SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SERVICE_ROLE_KEY" "$API_URL/rest/v1/admins?select=email&limit=1")"
case "$code" in
  200) echo "database: migrations applied" ;;
  000|5??) fail "REST API unreachable (HTTP $code). Is the stack up?" ;;
  *) fail "admins table not reachable (HTTP $code). Migrations did not apply." ;;
esac

# Canary: four magic-link requests for one user, 1.5 s apart. All four must be accepted.
# With a 1-minute frequency window, request 2 is refused. With email_sent=2, request 3 is refused.
CANARY="canary-$(date +%s)-$RANDOM@example.com"
code="$(curl -s -o /tmp/canary-user.json -w '%{http_code}' -X POST \
  -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$CANARY\",\"email_confirm\":true}" "$API_URL/auth/v1/admin/users")"
[ "$code" = "200" ] || fail "could not create the canary user (HTTP $code): $(cat /tmp/canary-user.json)"

for i in 1 2 3 4; do
  code="$(curl -s -o /tmp/canary-otp.json -w '%{http_code}' -X POST \
    -H "apikey: $ANON_KEY" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$CANARY\",\"create_user\":false}" "$API_URL/auth/v1/otp")"
  echo "magic-link request $i: HTTP $code"
  if [ "$code" != "200" ]; then
    fail "request $i was refused: $(cat /tmp/canary-otp.json). The running stack does not match config.toml (max_frequency=$EXPECT_MAX_FREQUENCY, email_sent=$EXPECT_EMAIL_SENT)."
  fi
  sleep 1.5
done
echo "stack matches config.toml: 4 magic-link requests in ~6 s were all accepted"
