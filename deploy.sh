#!/usr/bin/env bash
# Cập nhật & build lại website trên cPanel.
#   Lần đầu và mỗi lần cập nhật:  cd ~/danangdriverguide && bash deploy.sh
# Cần có sẵn file .env trong thư mục này (DATABASE_URL hoặc PGLITE_DIR, SITE_URL, ADMIN_*...).
set -Eeuo pipefail

NODE_VERSION="${NODE_VERSION:-22}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

# Ghi log ra deploy.log (dùng pipe thường — shell cPanel không có /dev/fd nên không dùng được >(tee))
if [ -z "${DEPLOY_LOGGING:-}" ]; then
  export DEPLOY_LOGGING=1
  set +e
  # deploy.log chỉ giữ 3000 dòng cuối (cắt trước khi tee mở file)
  if [ -f deploy.log ]; then tail -n 3000 deploy.log > deploy.log.tmp && mv deploy.log.tmp deploy.log; fi
  bash "${BASH_SOURCE[0]}" "$@" 2>&1 | tee -a deploy.log
  exit "${PIPESTATUS[0]}"
fi

trap 'echo; echo "✗ LỖI ở dòng $LINENO: $BASH_COMMAND — xem deploy.log"; exit 1' ERR
# Mỗi bước in kèm số giây đã chạy từ đầu, để biết bước nào tốn thời gian.
START_TS=$(date +%s)
step() { echo; echo "==> [$(( $(date +%s) - START_TS ))s] $*"; }

echo "===== Deploy $(date '+%F %T') ====="

step "Node.js $NODE_VERSION"
export PATH="/opt/alt/alt-nodejs${NODE_VERSION}/root/usr/bin:$PATH"
export NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
node -v && npm -v

[ -f .env ] || { echo "✗ Thiếu file .env trong $APP_DIR"; exit 1; }

# Database: PostgreSQL nếu .env có DATABASE_URL, ngược lại PGlite (lưu trong thư mục PGLITE_DIR).
PGLITE_DIR=""
if grep -qE '^DATABASE_URL=.+' .env; then
  echo "Database: PostgreSQL (DATABASE_URL)"
else
  PGLITE_DIR="$(grep -E '^PGLITE_DIR=' .env | tail -1 | cut -d= -f2- | tr -d "\"' ")"
  case "$PGLITE_DIR" in
    /*) ;;
    *) echo "✗ Dùng PGlite thì .env phải có PGLITE_DIR là đường dẫn tuyệt đối, nằm ngoài thư mục code, vd:"
       echo "    PGLITE_DIR=$HOME/dndata/pglite"
       exit 1 ;;
  esac
  case "$PGLITE_DIR" in "$APP_DIR"/*) echo "✗ PGLITE_DIR không được nằm trong $APP_DIR"; exit 1 ;; esac
  mkdir -p "$(dirname "$PGLITE_DIR")"
  echo "Database: PGlite tại $PGLITE_DIR"
fi

# Ảnh của Blog Studio (src/lib/blog/storage.ts): mặc định nằm cạnh database, ngoài thư mục code, nên deploy không đụng tới.
# Đường dẫn tương đối hoặc trong thư mục code sẽ rơi vào .next/standalone và MẤT ở lần deploy sau: chặn ngay từ đầu.
BLOG_MEDIA="$(grep -E '^BLOG_MEDIA_DIR=' .env | tail -1 | cut -d= -f2- | tr -d "\"' " || true)"
if [ -z "$BLOG_MEDIA" ] && [ -n "$PGLITE_DIR" ]; then BLOG_MEDIA="$(dirname "$PGLITE_DIR")/blog-media"; fi
case "$BLOG_MEDIA" in
  "$APP_DIR"|"$APP_DIR"/*) echo "✗ BLOG_MEDIA_DIR không được nằm trong $APP_DIR (deploy sẽ xóa mất ảnh blog)"; exit 1 ;;
  /*) ;;
  "") grep -qE '^BLOG_STORAGE=.?s3' .env || { echo "✗ Dùng PostgreSQL thì .env phải có BLOG_MEDIA_DIR (vd: $HOME/dndata/blog-media) hoặc BLOG_STORAGE=s3"; exit 1; } ;;
  *) echo "✗ BLOG_MEDIA_DIR phải là đường dẫn tuyệt đối, vd: $HOME/dndata/blog-media"; exit 1 ;;
esac

# Hosting có hạn mức dung lượng: 23/12/2026 deploy hỏng hai lần vì hết chỗ ("Disk quota exceeded"), lần đầu ngay ở git pull.
# Dọn mọi thứ tự tạo lại được TRƯỚC khi làm gì khác: cache npm, cache build của Next, bản sao database cho build còn sót.
step "Dọn dung lượng"
npm cache clean --force >/dev/null 2>&1 || rm -rf "$HOME/.npm/_cacache"
rm -rf .next/cache "$HOME/.cache/next" 2>/dev/null || true
[ -z "$PGLITE_DIR" ] || rm -rf "${PGLITE_DIR}-build"
git gc --prune=now --quiet 2>/dev/null || true
# Chỉ đo các thư mục của app (đo cả $HOME trên hosting rất lâu — 23/12/2026 tưởng deploy bị treo), tối đa 20 giây.
echo "Dung lượng đang dùng:"
{ timeout 20 du -sh "$APP_DIR/node_modules" "$APP_DIR/.git" "$APP_DIR/public" ${PGLITE_DIR:+"$(dirname "$PGLITE_DIR")"} 2>/dev/null || true; } | sed 's/^/  /'

step "Lấy code mới từ GitHub"
SELF_BEFORE="$(sha1sum "${BASH_SOURCE[0]}" | cut -d' ' -f1)"
git pull --ff-only
# Bash đọc script dần dần: nếu lần pull vừa rồi sửa chính deploy.sh thì chạy lại bản mới từ đầu,
# thay vì tiếp tục đọc một file đã bị thay giữa chừng.
if [ -z "${DEPLOY_REEXEC:-}" ] && [ "$(sha1sum "${BASH_SOURCE[0]}" | cut -d' ' -f1)" != "$SELF_BEFORE" ]; then
  echo "deploy.sh vừa được cập nhật — chạy lại bản mới"
  export DEPLOY_REEXEC=1
  exec bash "${BASH_SOURCE[0]}" "$@"
fi

# Cài lại toàn bộ thư viện là bước chậm thứ hai sau build. Chỉ cài khi package-lock.json đổi
# (so với dấu đã ghi ở lần cài trước) hoặc chưa có node_modules. Ép cài lại: FORCE_INSTALL=1 bash deploy.sh
LOCK_HASH="$(sha1sum package-lock.json | cut -d' ' -f1)"
LOCK_STAMP="node_modules/.deploy-lock-hash"
if [ -z "${FORCE_INSTALL:-}" ] && [ -f "$LOCK_STAMP" ] && [ "$(cat "$LOCK_STAMP")" = "$LOCK_HASH" ]; then
  step "Thư viện không đổi — bỏ qua npm ci"
else
  step "Cài thư viện (npm ci)"
  npm ci --include=dev --no-audit --no-fund
  npm cache clean --force >/dev/null 2>&1 || true
  echo "$LOCK_HASH" > "$LOCK_STAMP"
fi

# PGlite chỉ cho một tiến trình mở database: tắt app trước khi build/migrate.
# Xóa .next luôn để LiteSpeed không tự bật lại app (không còn server.js) trong lúc đang cập nhật.
step "Tạm dừng website"
rm -rf .next
# Tắt mọi tiến trình đang mở database. Tên tiến trình của app trên hosting không phải lúc nào cũng là "lsnode:<thư mục>",
# nên lấy thêm số tiến trình ghi trong file khóa của database (src/db/dir-lock.ts) — đó chắc chắn là kẻ đang giữ nó.
# (Trước 12/12/2026 bước này không tắt được app: migrate chạy song song với app và database hỏng hai lần.)
db_holder() { if [ -n "$PGLITE_DIR" ] && [ -f "$PGLITE_DIR.lock" ]; then cut -d' ' -f1 "$PGLITE_DIR.lock" 2>/dev/null || true; fi; }
# Không tìm thấy gì cũng là kết quả bình thường: luôn trả về 0 (deploy chạy với set -e / pipefail).
app_pids() {
  pgrep -u "$(id -u)" -f "lsnode:${APP_DIR}" 2>/dev/null || true
  local h; h="$(db_holder || true)"
  if [ -n "$h" ] && [ "$h" != "$$" ] && kill -0 "$h" 2>/dev/null; then echo "$h"; fi
  return 0
}
stop_app() {
  local pids; pids="$(app_pids | sort -u)"
  [ -z "$pids" ] && return 0
  echo "Tắt app đang giữ database: $(echo $pids)"
  kill $pids 2>/dev/null || true
  for _ in $(seq 1 30); do [ -z "$(app_pids)" ] && return 0; sleep 1; done
  pids="$(app_pids | sort -u)"
  if [ -n "$pids" ]; then echo "App không tự tắt sau 30 giây — buộc tắt: $(echo $pids)"; kill -9 $pids 2>/dev/null || true; sleep 2; fi
  [ -z "$(app_pids)" ] || { echo "✗ Không tắt được app đang giữ database — dừng deploy để không làm hỏng dữ liệu."; exit 1; }
}
stop_app

# PGlite hỏng nếu hai tiến trình cùng mở một thư mục (đã xảy ra 11/12/2026: build mở database cùng lúc).
# Vì vậy: (1) sao lưu database trước mỗi lần deploy (chỉ giữ bản mới nhất); (2) build đọc một BẢN SAO, không đụng bản thật.
# Hosting có hạn mức dung lượng (12/12/2026 build hỏng vì hết chỗ, lỗi -122): xóa bản cũ TRƯỚC khi chép bản mới,
# và bản sao cho build luôn bị xóa khi deploy kết thúc, kể cả khi lỗi giữa chừng.
BUILD_DB=""
cleanup_build_db() { case "${BUILD_DB:-}" in */*-build) rm -rf "$BUILD_DB" ;; esac; }
trap cleanup_build_db EXIT
if [ -n "$PGLITE_DIR" ] && [ -d "$PGLITE_DIR" ]; then
  step "Sao lưu database"
  rm -rf "${PGLITE_DIR}-build"
  # Chỉ giữ bản sao lưu của lần deploy này (18/12/2026: giữ 3 bản ≈ 1,6 GB làm build hết chỗ, lỗi -122 lần nữa).
  # Từ 23/12/2026 bản sao lưu được NÉN (.tgz): phần lớn database là file WAL nén rất nhỏ, nên không còn tốn gấp đôi chỗ.
  # Khôi phục:  rm -rf "$PGLITE_DIR" && tar -xzf <file>.tgz -C "$(dirname "$PGLITE_DIR")"
  BACKUP="${PGLITE_DIR}-auto-$(date +%Y%m%d-%H%M%S).tgz"
  tar -C "$(dirname "$PGLITE_DIR")" -czf "$BACKUP.part" "$(basename "$PGLITE_DIR")"
  # bản mới đã nén xong mới xóa các bản cũ (thư mục kiểu cũ hoặc .tgz)
  # (grep không thấy dòng nào trả về 1: "|| true" để set -e / pipefail không coi là lỗi)
  { ls -1d "${PGLITE_DIR}"-auto-* 2>/dev/null | grep -vF "$BACKUP.part" || true; } | while read -r old; do rm -rf "$old"; done
  mv "$BACKUP.part" "$BACKUP"
  # Build cần một bản sao mở được: kiểm tra còn đủ chỗ trước khi chép (df theo hạn mức user thường không chính xác,
  # nên chỉ báo trước; nếu chép lỗi thì bản sao bị xóa và database thật không bị đụng tới).
  echo "Database $(du -sh "$PGLITE_DIR" | cut -f1) — chép một bản cho build"
  BUILD_DB="${PGLITE_DIR}-build"
  cp -a "$PGLITE_DIR" "$BUILD_DB" || { rm -rf "$BUILD_DB"; echo "✗ Hết dung lượng khi chép database cho build. Database thật và bản sao lưu $BACKUP vẫn nguyên."; echo "  Xem mục nào nặng:  du -sh ~/* ~/.[!.]* | sort -h | tail"; exit 1; }
  echo "Dung lượng database và các bản sao:"
  { du -sh "$PGLITE_DIR" "${PGLITE_DIR}"-* 2>/dev/null || true; } | sed 's/^/  /'
fi

# Ảnh blog: "bản sao" bằng hard link — không tốn thêm dung lượng, vẫn còn ảnh nếu app lỡ xóa hoặc thay (app luôn ghi tệp mới, không sửa tệp cũ).
# Chỉ giữ bản của lần deploy này. Bản này nằm cùng ổ đĩa: để phòng hỏng máy chủ, chép thêm một bản về máy khác (npm run blog:backup -- --photos-only).
if [ -n "$BLOG_MEDIA" ] && [ -d "$BLOG_MEDIA" ]; then
  step "Giữ một bản ảnh blog"
  MEDIA_BACKUP="${BLOG_MEDIA}-auto-$(date +%Y%m%d-%H%M%S)"
  rm -rf "${BLOG_MEDIA}"-auto-*.part
  if cp -al "$BLOG_MEDIA" "$MEDIA_BACKUP.part" 2>/dev/null; then
    for old in "${BLOG_MEDIA}"-auto-*; do [ "$old" = "$MEDIA_BACKUP.part" ] || rm -rf "$old"; done
    mv "$MEDIA_BACKUP.part" "$MEDIA_BACKUP"
    echo "✓ $MEDIA_BACKUP"
  else
    rm -rf "$MEDIA_BACKUP.part"
    echo "! Hosting không cho hard link: bỏ qua bản sao ảnh blog để không tốn gấp đôi dung lượng (ảnh gốc ở $BLOG_MEDIA vẫn nguyên)."
  fi
fi

step "Build (có thể mất vài phút)"
# Biến môi trường có sẵn được ưu tiên hơn .env, nên build dùng bản sao database.
${BUILD_DB:+env PGLITE_DIR="$BUILD_DB"} env BUILD_CPUS="${BUILD_CPUS:-1}" UV_THREADPOOL_SIZE=2 NODE_OPTIONS="--max-old-space-size=${BUILD_MEMORY_MB:-2048} --v8-pool-size=2" npx next build --webpack
[ -z "$BUILD_DB" ] || rm -rf "$BUILD_DB"
[ -f .next/standalone/server.js ] && [ -d .next/static ] || { echo "✗ Build không tạo ra .next/standalone hoặc .next/static"; exit 1; }

step "Gom file tĩnh vào bản standalone"
# public nặng ~76 MB (video, ảnh): tạo hard link thay vì chép (tức thì, không tốn thêm dung lượng);
# nếu hosting không cho hard link thì chép như cũ.
cp -al public .next/standalone/ 2>/dev/null || { rm -rf .next/standalone/public; cp -r public .next/standalone/; }
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/
cp .env .next/standalone/.env
# Ảnh đã nén sẵn (/_next/image) để NGOÀI thư mục app, nối vào bằng symlink: trước đây mỗi lần deploy xóa hết,
# khách đầu tiên phải chờ server 1 CPU nén lại từng ảnh (4–11 giây/ảnh).
if [ -z "${IMAGE_CACHE_DIR:-}" ] && [ -n "$PGLITE_DIR" ]; then
  IMAGE_CACHE="$(dirname "$PGLITE_DIR")/next-image-cache"
else
  IMAGE_CACHE="${IMAGE_CACHE_DIR:-$HOME/.next-image-cache}"
fi
mkdir -p "$IMAGE_CACHE" .next/standalone/.next/cache
rm -rf .next/standalone/.next/cache/images
ln -s "$IMAGE_CACHE" .next/standalone/.next/cache/images
mv .next/standalone .next/standalone.ready   # chưa cho app chạy khi database đang cập nhật

step "Cập nhật database"
stop_app   # LiteSpeed có thể đã bật lại app trong lúc build
npm run db:migrate
npm run db:seed
if [ -n "$PGLITE_DIR" ]; then
  # Mở lại database một lần, đọc hết mọi bảng: chỉ bật web khi chắc chắn database mở được.
  node scripts/pglite-rescue.mjs --open "$PGLITE_DIR" | grep -q '^RESCUE_OK' || { echo "✗ Database không mở được sau khi cập nhật — web vẫn tắt. Khôi phục từ ${PGLITE_DIR}-auto-*.tgz (bản vừa sao lưu): rm -rf $PGLITE_DIR && tar -xzf <file>.tgz -C $(dirname "$PGLITE_DIR")"; exit 1; }
  echo "✓ Database mở được, đủ dữ liệu"
fi

step "Khởi động lại app"
# Nếu còn sót một thư mục .next/standalone (LiteSpeed thử bật app trong lúc cập nhật), mv sẽ đưa bản mới VÀO BÊN TRONG nó
# và web hỏng (MODULE_NOT_FOUND, 2026-12-12): xóa trước rồi mới đổi tên.
rm -rf .next/standalone
mv .next/standalone.ready .next/standalone
[ -f .next/standalone/server.js ] || { echo "✗ Thiếu .next/standalone/server.js"; exit 1; }
mkdir -p tmp && touch tmp/restart.txt

echo
echo "✓ Xong. Mở https://danangdriverguide.com/en để kiểm tra."
