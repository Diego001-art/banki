<?php
/**
 * Бэкенд админки cashsoft.ru для обычного PHP-хостинга (без Node и без базы данных).
 *
 * Хранилище — PHP-файлы в storage/ (каждый возвращает массив; прямое открытие по ссылке ничего не покажет).
 * Реферальные ссылки дополнительно публикуются в <корень сайта>/data/referrals.json — его читает сайт.
 * Ответы всегда JSON. Любое изменение — только POST с заголовком X-CSRF.
 */
declare(strict_types=1);

const ADMIN_LOGIN = 'sofik';      // единственный администратор (сравнение без учёта регистра)
const MIN_PASSWORD = 8;
const MAX_FAILS = 5;              // неудачных попыток с одного IP
const LOCK_SECONDS = 900;         // блокировка на 15 минут
const MAX_DISCLOSURE = 2000;

$STORE = __DIR__ . '/storage';
$SITE_ROOT = dirname(__DIR__);

ini_set('display_errors', '0');
error_reporting(E_ALL);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');

function out(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail_out(string $msg, int $code = 400, array $extra = []): void
{
    out(['ok' => false, 'error' => $msg] + $extra, $code);
}
set_exception_handler(function (Throwable $e): void {
    error_log('admin api: ' . $e->getMessage());
    fail_out('Внутренняя ошибка сервера. Проверьте, что у папки admin/storage и у папки data есть права на запись.', 500);
});

/* ── хранилище ── */

function ensure_storage(): void
{
    global $STORE;
    if (!is_dir($STORE) && !@mkdir($STORE, 0755, true) && !is_dir($STORE)) throw new RuntimeException('storage: нельзя создать папку');
    $ht = $STORE . '/.htaccess';
    if (!is_file($ht)) @file_put_contents($ht, "Require all denied\n");
    $ix = $STORE . '/index.php';
    if (!is_file($ix)) @file_put_contents($ix, "<?php\n// пусто\n");
}
function store_path(string $name): string
{
    global $STORE;
    return $STORE . '/' . $name . '.php';
}
function store_read(string $name, array $default = []): array
{
    $f = store_path($name);
    if (!is_file($f)) return $default;
    if (function_exists('opcache_invalidate')) @opcache_invalidate($f, true);
    $v = @include $f;
    return is_array($v) ? $v : $default;
}
/** Атомарная запись: временный файл рядом, LOCK_EX, затем rename. */
function atomic_write(string $file, string $content, string $tmpExt = '.tmp'): void
{
    $tmp = $file . '.' . bin2hex(random_bytes(4)) . $tmpExt;
    if (file_put_contents($tmp, $content, LOCK_EX) === false) throw new RuntimeException('не удалось записать ' . basename($file));
    @chmod($tmp, 0644);
    if (!@rename($tmp, $file)) {
        @unlink($tmp);
        throw new RuntimeException('не удалось заменить ' . basename($file));
    }
    if (function_exists('opcache_invalidate')) @opcache_invalidate($file, true);
}
function store_write(string $name, array $data): void
{
    ensure_storage();
    // временный файл тоже заканчивается на .php: даже если он останется, внутри только код, ничего не выводящий
    atomic_write(store_path($name), "<?php\n// Служебный файл админки. Не редактировать вручную.\nreturn " . var_export($data, true) . ";\n", '.tmp.php');
}
/** Исключающая блокировка на время «прочитать — изменить — записать». */
function with_lock(callable $fn)
{
    global $STORE;
    ensure_storage();
    $h = fopen($STORE . '/index.php', 'r');
    if (!$h) return $fn();
    flock($h, LOCK_EX);
    try {
        return $fn();
    } finally {
        flock($h, LOCK_UN);
        fclose($h);
    }
}

/* ── сессия и защита ── */

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
        || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https'
        || ($_SERVER['SERVER_PORT'] ?? '') === '443';
}
function start_session(): void
{
    $dir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/api.php')), '/');
    session_name('cs_admin');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', '28800');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => $dir === '' ? '/' : $dir,
        'secure' => is_https(),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
}
function client_ip(): string
{
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    // за прокси хостинга (nginx) REMOTE_ADDR — внутренний адрес; тогда берём адрес из заголовков прокси
    $public = filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
    if ($public === false) {
        $cand = trim((string)($_SERVER['HTTP_X_REAL_IP'] ?? ''));
        if ($cand === '') $cand = trim(explode(',', (string)($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''))[0]);
        if ($cand !== '' && filter_var($cand, FILTER_VALIDATE_IP)) $ip = $cand;
    }
    return $ip;
}
function norm_login(string $s): string
{
    $s = trim($s);
    $s = rtrim($s, ". \t\n\r");
    return mb_strtolower(trim($s), 'UTF-8');
}
function lock_left(string $ip): int
{
    $a = store_read('attempts');
    $until = (int)($a[$ip]['until'] ?? 0);
    return max(0, $until - time());
}
function lock_message(int $left): string
{
    return 'Слишком много неудачных попыток. Вход закрыт на ' . max(1, (int)ceil($left / 60)) . ' мин. Попробуйте позже.';
}
function register_fail(string $ip): int
{
    return with_lock(function () use ($ip): int {
        $now = time();
        $a = store_read('attempts');
        foreach ($a as $k => $v) {
            if ((int)($v['until'] ?? 0) < $now && (int)($v['t'] ?? 0) < $now - LOCK_SECONDS) unset($a[$k]);
        }
        $e = $a[$ip] ?? ['n' => 0, 't' => 0, 'until' => 0];
        if ((int)$e['t'] < $now - LOCK_SECONDS) $e['n'] = 0;
        $e['n'] = (int)$e['n'] + 1;
        $e['t'] = $now;
        if ($e['n'] >= MAX_FAILS) {
            $e['until'] = $now + LOCK_SECONDS;
            $e['n'] = 0;
        }
        $a[$ip] = $e;
        store_write('attempts', $a);
        return max(0, (int)$e['until'] - $now);
    });
}
function clear_fails(string $ip): void
{
    with_lock(function () use ($ip): void {
        $a = store_read('attempts');
        if (isset($a[$ip])) {
            unset($a[$ip]);
            store_write('attempts', $a);
        }
    });
}
/** Неудачная попытка: пауза 1 секунда, учёт, понятный ответ. */
function bad_credentials(string $ip, string $msg = 'Неверный логин или пароль.'): void
{
    sleep(1);
    $left = register_fail($ip);
    if ($left > 0) fail_out(lock_message($left), 429, ['locked' => true]);
    fail_out($msg, 401);
}
function logged_in(): bool
{
    return !empty($_SESSION['auth']);
}
function require_auth(): void
{
    if (!logged_in()) fail_out('Нужно войти в админку.', 401, ['auth' => false]);
}
function do_login(): void
{
    session_regenerate_id(true);
    $_SESSION['auth'] = true;
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
}
function password_error(string $p, string $p2): ?string
{
    if (mb_strlen($p, 'UTF-8') < MIN_PASSWORD) return 'Пароль должен быть не короче ' . MIN_PASSWORD . ' символов.';
    if ($p !== $p2) return 'Пароли не совпадают.';
    return null;
}

/* ── каталог и ссылки ── */

function load_catalog(): ?array
{
    $f = __DIR__ . '/catalog.json';
    if (!is_file($f)) return null;
    $c = json_decode((string)file_get_contents($f), true);
    return is_array($c) ? $c : null;
}
function stored_disclosure(): string
{
    return trim((string)(store_read('refs')['disclosure'] ?? ''));
}
function catalog_disclosure(): string
{
    $c = load_catalog();
    return trim((string)($c['disclosure'] ?? ''));
}
function has_disclosure(?string $stored = null): bool
{
    return ($stored ?? stored_disclosure()) !== '' || catalog_disclosure() !== '';
}
function valid_url(string $u): bool
{
    if ($u === '' || strlen($u) > 2000 || preg_match('/\s/', $u)) return false;
    if (filter_var($u, FILTER_VALIDATE_URL) === false) return false;
    $p = parse_url($u);
    return is_array($p) && strtolower((string)($p['scheme'] ?? '')) === 'https' && !empty($p['host']);
}
/** Пишет публичный файл для сайта: только активные ссылки и текст пометки о рекламе. */
function publish_refs(array $state): void
{
    global $SITE_ROOT;
    $dir = $SITE_ROOT . '/data';
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) throw new RuntimeException('не удалось создать папку data');
    $links = [];
    foreach ($state['links'] as $l) {
        if (!empty($l['active'])) $links[] = ['lenderId' => $l['lenderId'], 'type' => $l['type'], 'url' => $l['url']];
    }
    $disc = trim((string)($state['disclosure'] ?? ''));
    if ($disc === '') $disc = catalog_disclosure();
    $pub = ['updatedAt' => date('Y-m-d'), 'disclosure' => $disc === '' ? null : $disc, 'links' => $links];
    atomic_write($dir . '/referrals.json', json_encode($pub, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n");
}
function refs_state(): array
{
    $s = store_read('refs', ['disclosure' => '', 'links' => []]);
    $s['disclosure'] = (string)($s['disclosure'] ?? '');
    $s['links'] = array_values(is_array($s['links'] ?? null) ? $s['links'] : []);
    return $s;
}
function save_refs(array $state): void
{
    store_write('refs', $state);
    publish_refs($state);
}
function sort_links(array &$links): void
{
    usort($links, fn($a, $b) => [$a['lenderId'], $a['type']] <=> [$b['lenderId'], $b['type']]);
}

/* ── запрос ── */

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = (string)($_GET['action'] ?? '');
$readOnly = ['status', 'refs_list'];
$known = ['status', 'setup', 'login', 'logout', 'change_password', 'refs_list', 'ref_save', 'ref_delete', 'disclosure_save'];
if (!in_array($action, $known, true)) fail_out('Неизвестное действие.', 404);
if (!in_array($action, $readOnly, true) && $method !== 'POST') {
    header('Allow: POST');
    fail_out('Это действие принимает только POST.', 405);
}
if ($method !== 'GET' && $method !== 'POST') fail_out('Метод не поддерживается.', 405);

ensure_storage();
start_session();

$in = [];
if ($method === 'POST') {
    $sent = (string)($_SERVER['HTTP_X_CSRF'] ?? '');
    if ($sent === '' || !hash_equals((string)$_SESSION['csrf'], $sent)) fail_out('Сессия устарела. Обновите страницу и повторите.', 403, ['csrf' => false]);
    $raw = file_get_contents('php://input');
    if (strlen((string)$raw) > 65536) fail_out('Слишком большой запрос.', 413);
    $j = json_decode((string)$raw, true);
    $in = is_array($j) ? $j : [];
}
$str = fn(string $k): string => is_string($in[$k] ?? null) ? $in[$k] : '';
$configured = is_file(store_path('auth'));
$ip = client_ip();

switch ($action) {
    case 'status':
        out(['ok' => true, 'configured' => $configured, 'auth' => logged_in(), 'csrf' => $_SESSION['csrf'], 'login' => logged_in() ? 'Sofik' : null]);

    case 'login':
        if ($left = lock_left($ip)) fail_out(lock_message($left), 429, ['locked' => true]);
        if (norm_login($str('login')) !== ADMIN_LOGIN) bad_credentials($ip);
        if (!$configured) out(['ok' => true, 'need_setup' => true]); // первый запуск: пароля ещё нет
        $auth = store_read('auth');
        if ($str('password') === '' || !password_verify($str('password'), (string)($auth['hash'] ?? ''))) bad_credentials($ip);
        clear_fails($ip);
        do_login();
        out(['ok' => true, 'csrf' => $_SESSION['csrf'], 'login' => 'Sofik']);

    case 'setup':
        if ($left = lock_left($ip)) fail_out(lock_message($left), 429, ['locked' => true]);
        if (norm_login($str('login')) !== ADMIN_LOGIN) bad_credentials($ip);
        if ($e = password_error($str('password'), $str('password2'))) fail_out($e, 422);
        $done = with_lock(function () use ($str): bool {
            if (is_file(store_path('auth'))) return false;
            store_write('auth', ['login' => ADMIN_LOGIN, 'hash' => password_hash($str('password'), PASSWORD_DEFAULT), 'changedAt' => date('c')]);
            return true;
        });
        if (!$done) fail_out('Пароль уже задан. Войдите с логином и паролем.', 409);
        do_login();
        out(['ok' => true, 'csrf' => $_SESSION['csrf'], 'login' => 'Sofik']);

    case 'logout':
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(24));
        out(['ok' => true, 'csrf' => $_SESSION['csrf']]);

    case 'change_password':
        require_auth();
        if ($left = lock_left($ip)) fail_out(lock_message($left), 429, ['locked' => true]);
        $auth = store_read('auth');
        if ($str('current') === '' || !password_verify($str('current'), (string)($auth['hash'] ?? ''))) bad_credentials($ip, 'Текущий пароль указан неверно.');
        if ($e = password_error($str('password'), $str('password2'))) fail_out($e, 422);
        with_lock(function () use ($str): void {
            store_write('auth', ['login' => ADMIN_LOGIN, 'hash' => password_hash($str('password'), PASSWORD_DEFAULT), 'changedAt' => date('c')]);
        });
        clear_fails($ip);
        session_regenerate_id(true);
        out(['ok' => true]);

    case 'refs_list':
        require_auth();
        $s = refs_state();
        sort_links($s['links']);
        out(['ok' => true, 'links' => $s['links'], 'disclosure' => $s['disclosure'], 'catalogDisclosure' => catalog_disclosure() ?: null, 'published' => is_file($SITE_ROOT . '/data/referrals.json')]);

    case 'ref_save':
        require_auth();
        $lenderId = trim($str('lenderId'));
        $type = trim($str('type'));
        $url = trim($str('url'));
        $active = !empty($in['active']);
        if ($lenderId === '' || $type === '') fail_out('Выберите банк и услугу.', 422);
        $cat = load_catalog();
        if ($cat) {
            $ids = array_column($cat['lenders'] ?? [], 'id');
            if (!in_array($lenderId, $ids, true)) fail_out('Такого банка нет в каталоге сайта.', 422);
            if (!in_array($type, $cat['lenderTypes'][$lenderId] ?? [], true)) fail_out('У этого банка нет такой услуги на сайте.', 422);
        } elseif (!preg_match('/^[a-z0-9_-]{1,64}$/', $lenderId) || !preg_match('/^[a-z0-9_-]{1,64}$/', $type)) {
            fail_out('Некорректный банк или услуга.', 422);
        }
        if (!valid_url($url)) fail_out('Ссылка должна начинаться с https:// и быть корректным адресом.', 422);
        with_lock(function () use ($lenderId, $type, $url, $active): void {
            $s = refs_state();
            if ($active && !has_disclosure($s['disclosure'])) {
                fail_out('Сначала заполните «Текст пометки о рекламе» ниже и сохраните его: без него активную ссылку сохранить нельзя (закон о рекламе). Ссылку можно сохранить как неактивную.', 422, ['need_disclosure' => true]);
            }
            $rec = ['lenderId' => $lenderId, 'type' => $type, 'url' => $url, 'active' => $active, 'updatedAt' => date('Y-m-d')];
            $found = false;
            foreach ($s['links'] as $i => $l) {
                if ($l['lenderId'] === $lenderId && $l['type'] === $type) {
                    $s['links'][$i] = $rec;
                    $found = true;
                }
            }
            if (!$found) $s['links'][] = $rec;
            sort_links($s['links']);
            save_refs($s);
        });
        out(['ok' => true]);

    case 'ref_delete':
        require_auth();
        $lenderId = trim($str('lenderId'));
        $type = trim($str('type'));
        $n = with_lock(function () use ($lenderId, $type): int {
            $s = refs_state();
            $before = count($s['links']);
            $s['links'] = array_values(array_filter($s['links'], fn($l) => !($l['lenderId'] === $lenderId && $l['type'] === $type)));
            save_refs($s);
            return $before - count($s['links']);
        });
        if (!$n) fail_out('Такой ссылки не найдено.', 404);
        out(['ok' => true]);

    case 'disclosure_save':
        require_auth();
        $text = trim(preg_replace('/\s+/u', ' ', $str('disclosure')) ?? '');
        if (mb_strlen($text, 'UTF-8') > MAX_DISCLOSURE) fail_out('Текст слишком длинный (максимум ' . MAX_DISCLOSURE . ' символов).', 422);
        with_lock(function () use ($text): void {
            $s = refs_state();
            $hasActive = (bool)array_filter($s['links'], fn($l) => !empty($l['active']));
            if ($text === '' && $hasActive && catalog_disclosure() === '') {
                fail_out('Нельзя очистить текст, пока есть активные ссылки: сначала отключите их.', 422);
            }
            $s['disclosure'] = $text;
            save_refs($s);
        });
        out(['ok' => true]);
}
