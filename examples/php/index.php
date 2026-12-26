<?php
/**
 * Website mẫu PHP 8.0+ (cần extension curl) lấy bài từ DANAVA Blog Studio.
 *
 *   Chạy thử:  DANAVA_API_KEY=dbs_… DANAVA_WEBHOOK_SECRET=… DANAVA_API_URL=https://studio.example.com php -S localhost:4200 index.php
 *   Trên Apache/cPanel: đặt cùng .htaccess
 *       RewriteEngine On
 *       RewriteCond %{REQUEST_FILENAME} !-f
 *       RewriteRule ^ index.php [L]
 *
 * Biến môi trường (đặt trong cấu hình máy chủ, không viết khóa vào file này)
 *   DANAVA_API_KEY         khóa có quyền content:read; chỉ dùng ở máy chủ
 *   DANAVA_API_URL         địa chỉ Blog Studio (mặc định http://localhost:3000)
 *   DANAVA_WEBHOOK_SECRET  chuỗi bí mật ở trang “Kết nối website”; bỏ trống thì webhook bị từ chối
 *   DANAVA_CACHE_SECONDS   mặc định 300
 *   DANAVA_CACHE_DIR       thư mục ghi được, nên nằm NGOÀI thư mục web (mặc định: thư mục tạm của hệ thống)
 *
 * Địa chỉ: /  ·  /bai-viet/{slug}  ·  /sitemap.xml  ·  POST /webhooks/danava
 */
declare(strict_types=1);
ini_set('display_errors', '0');

function env(string $name, string $default = ''): string
{
    $v = getenv($name);
    return $v === false || $v === '' ? $default : $v;
}

define('API', rtrim(env('DANAVA_API_URL', 'http://localhost:3000'), '/'));
define('KEY', env('DANAVA_API_KEY'));
define('SECRET', env('DANAVA_WEBHOOK_SECRET'));
define('TTL', (int) env('DANAVA_CACHE_SECONDS', '300'));
// mỗi khóa một thư mục: hai website trên cùng máy không đọc nhầm của nhau
define('CACHE', env('DANAVA_CACHE_DIR', sys_get_temp_dir() . '/danava-blog') . '/' . substr(hash('sha256', API . KEY), 0, 16));

class ApiError extends RuntimeException {}

/* ---------- API + bộ nhớ đệm bằng file ---------- */
function write_file(string $file, string $data): void
{
    if (!is_dir(dirname($file))) @mkdir(dirname($file), 0700, true);
    $tmp = $file . '.' . bin2hex(random_bytes(6));
    // đổi tên là thao tác trọn vẹn: người đọc không thấy file ghi dở
    if (@file_put_contents($tmp, $data) !== false && !@rename($tmp, $file)) @unlink($tmp);
}

function generation(): string
{
    return (string) @file_get_contents(CACHE . '/generation');
}

/** Trả dữ liệu, hoặc null khi không có (404). Blog Studio tạm lỗi thì dùng bản đã lưu. */
function api(string $path): ?array
{
    // “generation” đổi khi có webhook, nên câu trả lời đang tải dở không thể ghi lại nội dung cũ
    $generation = generation();
    $file = CACHE . '/' . hash('sha256', $path) . '.json';
    $old = json_decode((string) @file_get_contents($file), true);
    if (!is_array($old) || $old['generation'] !== $generation) $old = null;
    if ($old && $old['until'] > time()) return $old['data'];

    $etag = null;
    $headers = ['Authorization: Bearer ' . KEY];
    if (!empty($old['etag'])) $headers[] = 'If-None-Match: ' . $old['etag'];
    $c = curl_init(API . '/api/v1/' . $path);
    curl_setopt_array($c, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_TIMEOUT => 8,
        CURLOPT_HEADERFUNCTION => function ($c, string $line) use (&$etag): int {
            if (stripos($line, 'etag:') === 0) $etag = trim(substr($line, 5));
            return strlen($line);
        },
    ]);
    $raw = curl_exec($c);
    $status = $raw === false ? 0 : (int) curl_getinfo($c, CURLINFO_HTTP_CODE);

    if ($status === 404) {
        @unlink($file);
        return null;
    }
    $data = $status === 304 && $old ? $old['data'] : ($status === 200 ? json_decode($raw, true) : null);
    if (is_array($data)) {
        write_file($file, json_encode(['generation' => $generation, 'until' => time() + TTL, 'etag' => $etag ?? ($old['etag'] ?? null), 'data' => $data], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $data;
    }
    // khóa sai hoặc bị thu hồi thì không dùng tiếp bản cũ
    if ($old && $status !== 401 && $status !== 403) return $old['data'];
    throw new ApiError("Blog Studio trả về $status");
}

/* ---------- Giao diện ---------- */
function esc($v): string
{
    return htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
function link_to(string $slug): string
{
    return '/bai-viet/' . rawurlencode($slug);
}
function day(string $iso): string
{
    return (new DateTimeImmutable($iso))->setTimezone(new DateTimeZone('Asia/Ho_Chi_Minh'))->format('j/n/Y');
}

function layout(array $site, string $title, string $head, string $main): string
{
    return '<!doctype html>
<html lang="' . esc($site['locale']) . '">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>' . esc($title) . '</title>
' . $head . '
<style>
body{margin:0;font-family:Roboto,"Segoe UI",system-ui,sans-serif;color:#24324a;background:#fff}
.wrap{max-width:820px;margin:0 auto;padding:24px 20px 64px}
.top{border-bottom:1px solid #e3e8ef}.top a{display:block;max-width:820px;margin:0 auto;padding:16px 20px;font-weight:700;color:#0b1e3a;text-decoration:none}
.card{display:grid;grid-template-columns:200px 1fr;gap:20px;padding:20px 0;border-bottom:1px solid #e3e8ef}
.card img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:10px}.card h2{margin:0 0 6px;font-size:1.2rem}.card a{color:#0b1e3a}
.meta{color:#5f6c80;font-size:.9rem}.cover{display:block;width:100%;height:auto;border-radius:12px;margin:0 0 28px}
@media(max-width:560px){.card{grid-template-columns:1fr}}
</style>
</head>
<body>
<header class="top"><a href="/">' . esc($site['name']) . '</a></header>
<main class="wrap">
' . $main . '
</main>
</body>
</html>';
}

function img(array $a, string $src, string $attrs): string
{
    return '<img src="' . esc($src) . '" alt="' . esc($a['alt']) . '" width="' . (int) $a['width'] . '" height="' . (int) $a['height'] . '" ' . $attrs . '>';
}

function list_page(array $site, array $list): string
{
    $main = "<h1>Bài viết</h1>\n";
    foreach ($list['items'] as $a) {
        $cover = $a['cover'] ? img($a['cover'], $a['cover']['smallUrl'] ?? $a['cover']['url'], 'loading="lazy"') : '<span></span>';
        $main .= '<article class="card">' . $cover . '<div><h2><a href="' . link_to($a['slug']) . '">' . esc($a['title']) . '</a></h2><p class="meta">' . day($a['publishedAt']) . '</p><p>' . esc($a['excerpt']) . "</p></div></article>\n";
    }
    if (!$list['items']) $main .= '<p>Chưa có bài viết.</p>';
    $page = $list['page'];
    $nav = [];
    if ($page > 1) $nav[] = '<a rel="prev" href="/?page=' . ($page - 1) . '">← Bài mới hơn</a>';
    if ($page < $list['totalPages']) $nav[] = '<a rel="next" href="/?page=' . ($page + 1) . '">Bài cũ hơn →</a>';
    $canonical = $site['baseUrl'] ? '<link rel="canonical" href="' . esc($site['baseUrl']) . '/' . ($page > 1 ? "?page=$page" : '') . '">' : '';
    return layout($site, $site['name'], $canonical, $main . '<p>' . implode(' · ', $nav) . '</p>');
}

function article_page(array $site, array $found): string
{
    $a = $found['article'];
    $seo = $a['seo'];
    $head = [
        '<meta name="description" content="' . esc($seo['description']) . '">',
        '<meta name="robots" content="' . esc($seo['robots']) . '">',
        $seo['canonical'] ? '<link rel="canonical" href="' . esc($seo['canonical']) . '">' : '',
        '<meta property="og:type" content="article">',
        '<meta property="og:title" content="' . esc($seo['title']) . '">',
        '<meta property="og:description" content="' . esc($seo['description']) . '">',
        $a['url'] ? '<meta property="og:url" content="' . esc($a['url']) . '">' : '',
        $seo['image'] ? '<meta property="og:image" content="' . esc($seo['image']['url']) . '">' : '',
        // JSON_HEX_TAG: chữ trong bài không thể đóng thẻ script
        '<script type="application/ld+json">' . json_encode($a['jsonLd'], JSON_HEX_TAG | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . '</script>',
        '<style>' . $found['css'] . '</style>',
    ];
    $meta = implode(' · ', array_map('esc', array_filter([$a['category'], $a['author'], day($a['publishedAt'])])));
    // contentHtml đã được Blog Studio lọc: in nguyên, không escape, không tự sắp xếp lại ảnh
    $main = '<div class="dbs-article"><h1>' . esc($a['title']) . "</h1></div>\n<p class=\"meta\">$meta</p>\n" . ($a['cover'] ? img($a['cover'], $a['cover']['url'], 'class="cover"') : '') . "\n" . $a['contentHtml'];
    return layout($site, $seo['title'], implode("\n", array_filter($head)), $main);
}

function sitemap(array $site): string
{
    $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    if ($site['baseUrl']) $xml .= '<url><loc>' . esc($site['baseUrl']) . "/</loc></url>\n";
    for ($page = 1, $pages = 1; $page <= $pages; $page++) {
        $list = api("articles?perPage=100&page=$page");
        $pages = $list['totalPages'];
        foreach ($list['items'] as $a) {
            // bỏ bài noindex và bài có canonical ở nơi khác
            if ($a['url'] && $a['seo']['robots'] !== 'noindex' && $a['seo']['canonical'] === $a['url']) $xml .= '<url><loc>' . esc($a['url']) . '</loc><lastmod>' . esc($a['updatedAt']) . "</lastmod></url>\n";
        }
    }
    return $xml . "</urlset>\n";
}

/* ---------- Webhook ---------- */
function webhook(): array
{
    $raw = (string) file_get_contents('php://input', false, null, 0, 64 * 1024 + 1); // ký trên đúng các byte nhận được
    if (strlen($raw) > 64 * 1024) return [413, 'too large'];
    $ok = SECRET !== ''
        && preg_match('/^t=(\d{1,12}),v1=([0-9a-f]{64})$/D', $_SERVER['HTTP_X_DANAVA_SIGNATURE'] ?? '', $m)
        && abs(time() - (int) $m[1]) <= 300 // quá 5 phút: có thể là gửi lại từ kẻ khác
        && hash_equals(hash_hmac('sha256', $m[1] . '.' . $raw, SECRET), $m[2]);
    if (!$ok) return [401, 'bad signature'];
    // dùng id trong phần đã ký, không dùng header vì header không được ký
    $id = json_decode($raw, true)['id'] ?? null;
    if (!is_string($id)) return [400, 'bad event'];

    if (!is_dir(CACHE . '/events')) @mkdir(CACHE . '/events', 0700, true);
    $mark = CACHE . '/events/' . hash('sha256', $id);
    if (is_file($mark)) return [200, 'duplicate'];
    foreach (glob(CACHE . '/*.json') ?: [] as $f) @unlink($f);
    $next = bin2hex(random_bytes(8));
    write_file(CACHE . '/generation', $next);
    // không ghi được thì báo lỗi để Blog Studio gửi lại, thay vì nhận rồi vẫn hiện nội dung cũ
    if (generation() !== $next) return [500, 'cache not writable'];
    @touch($mark);
    foreach (glob(CACHE . '/events/*') ?: [] as $f) if (filemtime($f) < time() - 86400) @unlink($f);
    return [200, 'ok'];
}

/* ---------- Trả lời ---------- */
function send(int $status, string $type, string $text, array $headers = []): void
{
    http_response_code($status);
    header("Content-Type: $type; charset=utf-8");
    header('X-Content-Type-Options: nosniff');
    foreach ($headers as $h) header($h, true, $status);
    echo $text;
}

function handle(): void
{
    $path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($path === '/webhooks/danava') {
        if ($method !== 'POST') {
            send(405, 'text/plain', 'POST only', ['Allow: POST']);
            return;
        }
        [$status, $text] = webhook();
        send($status, 'text/plain', $text);
        return;
    }
    if ($method !== 'GET' && $method !== 'HEAD') {
        send(405, 'text/plain', 'GET only', ['Allow: GET, HEAD']);
        return;
    }
    if (KEY === '') throw new ApiError('Thiếu DANAVA_API_KEY');
    $site = api('site');
    if (!$site) throw new ApiError('Không đọc được thông tin website');
    $missing = fn() => send(404, 'text/html', layout($site, 'Không tìm thấy', '<meta name="robots" content="noindex">', '<h1>Không tìm thấy trang</h1><p><a href="/">Về trang bài viết</a></p>'));

    if ($path === '/') {
        $page = filter_var($_GET['page'] ?? '1', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 10000]]);
        $list = $page ? api("articles?perPage=10&page=$page") : null;
        if (!$list || ($page > 1 && !$list['items'])) $missing();
        else send(200, 'text/html', list_page($site, $list));
        return;
    }
    if ($path === '/sitemap.xml') {
        send(200, 'application/xml', sitemap($site));
        return;
    }
    $found = preg_match('~^/bai-viet/([a-z0-9-]{1,200})/?$~D', $path, $m) ? api('articles/' . $m[1]) : null;
    if (!$found) $missing();
    elseif (isset($found['movedTo'])) send(301, 'text/plain', 'Moved', ['Location: ' . link_to($found['movedTo'])]);
    else send(200, 'text/html', article_page($site, $found));
}

try {
    handle();
} catch (Throwable $e) {
    error_log('danava: ' . $e->getMessage());
    send(503, 'text/plain', 'Trang đang bận, vui lòng thử lại sau ít phút.', ['Retry-After: 30']);
}
