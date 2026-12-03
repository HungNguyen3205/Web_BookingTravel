#!/usr/bin/env bash
# Cập nhật & build lại website trên cPanel.
#   Lần đầu và mỗi lần cập nhật:  cd ~/danangdriverguide/web && bash deploy.sh
# Cần có sẵn file .env trong thư mục này (DATABASE_URL hoặc PGLITE_DIR, SITE_URL, ADMIN_*...).
set -Eeuo pipefail

NODE_VERSION="${NODE_VERSION:-22}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

# Ghi log ra deploy.log (dùng pipe thường — shell cPanel không có /dev/fd nên không dùng được >(tee))
if [ -z "${DEPLOY_LOGGING:-}" ]; then
  export DEPLOY_LOGGING=1
  set +e
  bash "${BASH_SOURCE[0]}" "$@" 2>&1 | tee -a deploy.log
  exit "${PIPESTATUS[0]}"
fi

trap 'echo; echo "✗ LỖI ở dòng $LINENO: $BASH_COMMAND — xem deploy.log"; exit 1' ERR
step() { echo; echo "==> $*"; }

echo "===== Deploy $(date '+%F %T') ====="

step "Node.js $NODE_VERSION"
export PATH="/opt/alt/alt-nodejs${NODE_VERSION}/root/usr/bin:$PATH"
export NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
node -v && npm -v

[ -f .env ] || { echo "✗ Thiếu file .env trong $APP_DIR"; exit 1; }

step "Lấy code mới từ GitHub"
git pull --ff-only

step "Cài thư viện (npm ci)"
npm ci --include=dev --no-audit --no-fund

step "Build (có thể mất vài phút)"
rm -rf .next
BUILD_CPUS="${BUILD_CPUS:-1}" UV_THREADPOOL_SIZE=2 NODE_OPTIONS="--max-old-space-size=${BUILD_MEMORY_MB:-2048} --v8-pool-size=2" npx next build --webpack
[ -f .next/standalone/server.js ] && [ -d .next/static ] || { echo "✗ Build không tạo ra .next/standalone hoặc .next/static"; exit 1; }

step "Gom file tĩnh vào bản standalone"
cp -r public .next/standalone/
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/
cp .env .next/standalone/.env

step "Cập nhật database"
npm run db:migrate
npm run db:seed

step "Khởi động lại app"
mkdir -p tmp && touch tmp/restart.txt

echo
echo "✓ Xong. Mở https://danangdriverguide.com/en để kiểm tra."
