#!/bin/bash
# E2E(Playwright) 시험용 회원 만들기. 앱(BASE)·Mailpit(MAILPIT)·docker compose postgres가 떠 있어야 한다.
# 가입 인증 코드 받기 → Mailpit에서 코드 읽기 → 코드 확인 → 가입 순서로 실제 가입 흐름을 그대로 탄다.
# CI(.github/workflows/ci.yml e2e 작업)와 로컬에서 같이 쓴다. 이미 가입된 이메일은 건너뛴다.
#
# 사용: E2E_PASSWORD=... bash scripts/make-e2e-account.sh 이메일:주소[:역할] ...
#   역할: admin(관리자로 바꿈), unverified(이메일 인증 전으로 되돌림). 비우면 보통 회원.
# 비밀번호는 8~16자, 이메일 앞부분이 들어가면 안 된다(가입 검사).
set -euo pipefail
BASE=${BASE:-http://localhost:8080}
MAILPIT=${MAILPIT:-http://localhost:8025}
PASSWORD=${E2E_PASSWORD:?E2E_PASSWORD를 넣어 주세요}
cd "$(dirname "$0")/.."
JAR=$(mktemp)
trap 'rm -f "$JAR"' EXIT

token() {
  curl -sf -b "$JAR" -c "$JAR" "$BASE/api/auth/csrf" > /dev/null
  grep XSRF-TOKEN "$JAR" | awk '{print $7}'
}

post() {
  curl -s -b "$JAR" -c "$JAR" -X POST "$BASE$1" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $(token)" -d "$2"
}

psql_run() {
  docker compose exec -T postgres psql -X -q -t -A -v ON_ERROR_STOP=1 -U blog -d blog "$@"
}

json_field() {
  python3 -c "import json,sys; print(json.load(sys.stdin).get('$1') or '')"
}

read_code() {
  local email=$1 id code
  for _ in $(seq 1 30); do
    id=$(curl -sf "$MAILPIT/api/v1/search?query=to:$email" \
      | python3 -c 'import json,sys; m=json.load(sys.stdin)["messages"]; print(m[0]["ID"] if m else "")')
    if [ -n "$id" ]; then
      code=$(curl -sf "$MAILPIT/api/v1/message/$id" \
        | python3 -c 'import json,re,sys; m=json.load(sys.stdin); t=(m.get("Text") or "")+" "+(m.get("HTML") or ""); r=re.search(r"(?<![0-9])[0-9]{6}(?![0-9])", t); print(r.group(0) if r else "")')
      if [ -n "$code" ]; then
        echo "$code"
        return
      fi
    fi
    sleep 1
  done
}

make_account() {
  local email=$1 handle=$2 role=${3:-}
  rm -f "$JAR"
  local exists
  exists=$(psql_run -c "SELECT count(*) FROM auth_identity WHERE lower(email) = lower('$email')")
  if [ "$exists" = "0" ]; then
    local status
    status=$(curl -s -o /dev/null -w '%{http_code}' -b "$JAR" -c "$JAR" -X POST "$BASE/api/auth/signup-code" \
      -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $(token)" \
      -d "{\"email\":\"$email\",\"socialSignup\":false}")
    [ "$status" = "202" ] || { echo "가입 인증 코드 요청 실패($email): $status" >&2; exit 1; }
    local code
    code=$(read_code "$email")
    [ -n "$code" ] || { echo "가입 인증 메일을 Mailpit에서 찾지 못했습니다($email)" >&2; exit 1; }
    local signup_token
    signup_token=$(post /api/auth/signup-code/verify "{\"email\":\"$email\",\"code\":\"$code\"}" | json_field signupToken)
    local result
    result=$(post /api/auth/signup "{\"email\":\"$email\",\"handle\":\"$handle\",\"password\":\"$PASSWORD\",\"passwordConfirm\":\"$PASSWORD\",\"nickname\":\"$handle\",\"agreements\":{\"termsVersion\":\"2026-10-07\",\"privacyVersion\":\"2026-10-07\"},\"signupToken\":\"$signup_token\"}")
    echo "$result" | grep -q '"handle"' || { echo "가입 실패($email): $result" >&2; exit 1; }
    echo "가입: $email ($handle)"
  else
    echo "이미 있음: $email"
  fi
  case "$role" in
    admin)
      psql_run -c "UPDATE member SET role = 'ADMIN' WHERE id = (SELECT member_id FROM auth_identity WHERE lower(email) = lower('$email'))" > /dev/null
      echo "  관리자로 바꿈" ;;
    unverified)
      psql_run -c "UPDATE auth_identity SET email_verified_at = NULL WHERE lower(email) = lower('$email')" > /dev/null
      echo "  이메일 인증 전으로 되돌림" ;;
  esac
}

[ $# -gt 0 ] || { echo "사용: E2E_PASSWORD=... $0 이메일:주소[:역할] ..." >&2; exit 1; }
for spec in "$@"; do
  IFS=: read -r email handle role <<< "$spec"
  make_account "$email" "$handle" "$role"
done
