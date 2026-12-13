<?php
declare(strict_types=1);

$dataPath = dirname(__DIR__) . '/data/rehber.json';
$types = ['secret' => 'Gizli Özellikler', 'egg' => 'Easter Egg’ler'];

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function visual(array $item, bool $card = false): string
{
    global $regions;
    $region = $regions[$item['region'] ?? $item['id']] ?? null;
    $map = $item['image'] === 'overview';
    $label = $map ? $region['name'].' · Harita kesiti' : ($item['caption'] ?? $region['name'] ?? 'Leonida');
    $style = $map ? ' style="--x:'.(float)$region['x'].'%;--y:'.(float)$region['y'].'%"' : '';
    return '<div class="visual'.($map?' slice':'').'"'.$style.'><img loading="lazy" src="img/'.escape($map?'preview':$item['image']).'.jpg" alt="'.($card?escape($label):'').'">'.($card?'<span>'.escape($label).'</span>':'').'</div>';
}

function loadGuide(string $path): array
{
    $contents = file_get_contents($path);
    if ($contents === false) {
        throw new RuntimeException('Rehber dosyası okunamadı.');
    }
    return json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
}

function saveDiscovery(string $path, array $record): void
{
    $lock = fopen($path . '.lock', 'c');
    if ($lock === false) {
        throw new RuntimeException('Kayıt kilidi açılamadı.');
    }

    $temporary = null;
    try {
        if (!flock($lock, LOCK_EX)) {
            throw new RuntimeException('Kayıt kilitlenemedi.');
        }
        $guide = loadGuide($path);
        $guide['discoveries'][] = $record;
        $json = json_encode($guide, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        $temporary = tempnam(dirname($path), '.rehber-');
        if ($temporary === false || file_put_contents($temporary, $json) !== strlen($json) || !rename($temporary, $path)) {
            throw new RuntimeException('Rehber güncellenemedi.');
        }
        $temporary = null;
    } finally {
        if (is_string($temporary) && is_file($temporary)) {
            unlink($temporary);
        }
        fclose($lock);
    }
}

$guide = loadGuide($dataPath);
$regions = array_column($guide['regions'], null, 'id');
$sources = [
    'secret'=>'https://www.pcgamer.com/games/grand-theft-auto/15-hidden-gta-6-controls-and-features-you-should-know-about/',
    'egg'=>'https://viceliveshere.com/guides/easter-eggs'
];
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $record = [];
    foreach (['title','description','region','type'] as $key) {
        $record[$key] = is_string($_POST[$key] ?? null) ? trim($_POST[$key]) : '';
    }
    if (!isset($regions[$record['region']], $types[$record['type']]) ||
        !$record['title'] || !$record['description'] || strlen($record['title']) > 240 || strlen($record['description']) > 2400) {
        http_response_code(422);
        $error = 'Başlık, tür, bölge ve ipucunu kontrol et.';
    } else {
        try {
            saveDiscovery($dataPath, $record + [
                'id'=>bin2hex(random_bytes(12)), 'place'=>'Oyuncu notu', 'personal'=>true,
                'image'=>$regions[$record['region']]['image']
            ]);
            header('Location: ./#'.$record['type'], true, 303);
            exit;
        } catch (Throwable $exception) {
            http_response_code(500);
            $error = 'Kayıt yapılamadı. data klasörünün yazma iznini kontrol et.';
        }
    }
}
?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Leonida Atlası • GTA VI</title>
<meta name="theme-color" content="#0c0c10"><link rel="preload" as="image" href="img/Jason_and_Lucia_01_landscape.jpg"><link rel="stylesheet" href="style.css?v=6">
<script src="atlas.js?v=6" defer></script>
<link rel="stylesheet" href="final.css?v=6"><script src="final.js?v=6" defer></script></head>
<body>
<header><div class="wrap bar">
<a href="#map" class="brand" aria-label="Leonida ana sayfa"><svg viewBox="0 0 52 52" width="40" height="40" aria-hidden="true"><defs><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffdf94"/><stop offset="1" stop-color="#ff579b"/></linearGradient><clipPath id="disc"><circle cx="26" cy="26" r="24"/></clipPath></defs><g clip-path="url(#disc)"><circle cx="26" cy="26" r="24" fill="url(#sun)"/><path stroke="#141219" stroke-width="2" d="M0 37h52M0 42h52M0 47h52"/><path fill="#141219" d="M19 46Q30 31 31 17Q28 35 25 46M31 18Q24 21 19 32Q17 23 25 19Q18 18 11 23Q14 14 26 16Q20 12 13 13Q19 6 29 14Q25 8 28 2Q32 6 32 14Q38 4 48 10Q40 10 35 16Q45 13 49 23Q40 18 35 19Q43 23 40 32Q37 24 31 18"/></g></svg>Leonida</a>
<nav aria-label="Ana menü"><i id="slider"></i><a href="#map">Harita</a><a href="#secret">Gizli özellikler</a><a href="#egg">Easter egg’ler</a><a href="#gallery">Galeri</a><a href="#saved">Listem <span id="total">0</span></a></nav>
<div class="shortcuts"><button id="find" title="Hızlı ara (⌘ K)" aria-label="Hızlı ara" data-icon="search"></button><button id="colors" data-icon="sun" aria-label="Görünüm" title="Görünüm"></button><button id="add" data-icon="plus" aria-label="Keşif ekle" title="Keşif ekle">Keşif ekle</button></div>
</div><div id="reading"></div></header>
<div class="hero">
<div class="scene live"></div><div class="scene"></div>
<div class="wrap">
<small class="eyebrow">Grand Theft Auto VI</small>
<h1>Leonida<br><em>Atlası</em></h1>
<p id="intro"></p>
<div class="strip"><button id="shuffle" data-icon="shuffle">Beni şaşırt</button>
<a id="meter" href="#saved" title="Pasaportum"><span></span><progress value="0" max="1" aria-label="Keşif ilerlemesi"></progress></a></div>
<div class="slides"><button id="destination" title="İllüstrasyonu aç"></button><button id="prev" data-icon="left" aria-label="Önceki çizim"></button><button id="next" data-icon="right" aria-label="Sonraki çizim"></button></div>
</div></div>
<dialog id="pick" aria-label="Keşif önerisi"><div class="heading"><button id="again" data-icon="shuffle">Başka öneri</button><button id="dismiss" aria-label="Kapat">×</button></div><div id="spot"></div></dialog>
<main class="wrap">
<?php if ($error): ?><p role="alert"><?= escape($error) ?></p><?php endif ?>
<div id="features">
<button id="daily"><small>Günün keşfi</small><b></b></button>
<button id="plan"><small>Gezi planı</small><b>Rota oluştur</b></button>
<button id="passport"><small>Pasaportum</small><b>İlerlemem</b></button></div>
<div class="heading sectionTitle" id="sectionTitle"><h2 id="sectionName">Tam harita</h2><button id="jump" data-icon="down">Kartpostallar</button></div>
<div id="mapBar" class="flow"><button id="newRegion" data-icon="shuffle">Yeni bölge</button><button id="labels">İsimler</button><button id="visitedOnly">Gezmediklerim</button><button id="routeButton" data-icon="map">Rotam</button><button id="nextStop" hidden>Sonraki durak</button><span id="scaleText"></span></div>
<section id="atlas">
<div id="viewport" tabindex="0" aria-label="Haritada yön tuşlarıyla hareket et, artı ve eksi ile yakınlaştır.">
<div id="surface"><img id="poster" draggable="false" alt="Rockstar Games’in tam Leonida haritası" src="img/preview.jpg">
<svg id="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline/></svg>
<?php foreach ($regions as $r): ?>
<button class="pin" aria-label="<?= escape($r['name']) ?>" data-id="<?= escape($r['id']) ?>" style="left:<?= (float)$r['x'] ?>%;top:<?= (float)$r['y'] ?>%" title="<?= escape($r['name']) ?>"><span><?= escape($r['name']) ?></span></button>
<?php endforeach ?>
</div>
<div class="tools">
<button id="in" title="Yakınlaştır">+</button><button id="out" title="Uzaklaştır">−</button>
<button id="fit" title="Tümünü göster">⊡</button><button id="expand" title="Tam ekran">⛶</button>
</div>
<button class="related" id="quick" hidden></button>
<button id="pins">İşaretleri gizle</button>
<a id="original" href="img/leonida.jpg" target="_blank">Orijinal harita ↗</a>
</div>
<aside>
<div class="heading"><h2>Bölgeler</h2><span id="count"></span></div>
<input type="search" id="regionSearch" placeholder="Bölge ara…" aria-label="Bölge ara">
<div id="regions">
<?php foreach ($regions as $r): ?>
<div class="region" data-id="<?= escape($r['id']) ?>">
<button class="row"><?= visual($r) ?><b><?= escape($r['name']) ?><small></small></b><span><?= escape($r['grid']) ?></span></button>
<div class="info" hidden><p><?= escape($r['description']) ?></p>
<button data-mark="<?= escape($r['id']) ?>">Gezdim</button><button class="stop">Rotaya ekle</button>
<?php if (array_filter($guide['discoveries'],fn($d)=>$d['region']===$r['id'] && $d['type']==='egg')): ?>
<button class="related" data-icon="arrow">İpuçları</button>
<?php endif ?>
</div></div>
<?php endforeach ?>
<p id="noRegion" hidden>Bölge bulunamadı.</p>
</div></aside>
</section>
<section id="catalog" hidden>
<div class="filters">
<input type="search" id="query" placeholder="Keşiflerde ara…" aria-label="Keşiflerde ara">
<select id="filter" aria-label="Bölge seç"><option value="">Tüm bölgeler</option>
<?php foreach ($regions as $r): ?><option value="<?= escape($r['id']) ?>"><?= escape($r['name']) ?></option><?php endforeach ?>
</select>
<label><input id="pending" type="checkbox"> Bulmadıklarım</label>
<label><input id="spoilers" type="checkbox"> İpuçlarını aç</label>
</div>
<div class="flow" id="refine">
<select id="order" aria-label="Sıralama"><option value="">En yeni</option><option value="abc">Başlığa göre</option><option value="region">Bölgeye göre</option><option value="recent">Son bulunanlar</option></select>
<select id="kind" aria-label="İçerik türü"><option value="">Her tür</option><option value="egg">Easter egg</option><option value="secret">Gizli özellik</option></select>
<button id="finished">Bulduklarım</button><button id="annotated">Not aldıklarım</button><button id="mine">Eklediklerim</button><button id="compact">Liste görünümü</button><button id="suggest">Sonuçlardan öner</button></div>
<div class="heading results"><span id="result" aria-live="polite"></span><button id="clear">Filtreleri temizle</button></div><div id="cards">
<?php foreach (array_reverse($guide['discoveries']) as $d): ?>
<article data-personal="<?= empty($d['personal'])?'0':'1' ?>" data-type="<?= escape($d['type']) ?>" data-id="<?= escape($d['region']) ?>">
<button class="heart" data-love="<?= escape($d['id']) ?>" aria-label="Listeme ekle">♡</button><?= visual($d, true) ?>
<small><?= escape(($regions[$d['region']]['name'] ?? 'Leonida').' · '.$d['place']) ?></small>
<h2><?= escape($d['title']) ?></h2>
<details><summary>İpucu</summary><p><?= escape($d['description']) ?></p></details>
<div class="actions"><button class="note" aria-label="Not yaz" title="Not yaz" data-icon="note"></button><button data-mark="<?= escape($d['id']) ?>">Buldum</button>
<?php if ($d['region']!=='all'): ?><button class="locate">Bölgeye git</button><?php endif ?>
<?php if (empty($d['personal'])): ?><a target="_blank" href="<?= escape($d['source'] ?? $sources[$d['type']]) ?>">Kaynak ↗</a><?php endif ?>
</div></article>
<?php endforeach ?>
</div><p id="empty" hidden>Bu filtrelerle eşleşen keşif yok.</p>
</section>
<section id="cast"><div class="heading"><h2>Leonida’nın yüzleri</h2><button id="mixCast" data-icon="shuffle">Karıştır</button></div><div id="faces"></div></section>
<section id="art">
<div class="heading"><h2 id="artTitle">Leonida’dan kartpostallar</h2><a href="#gallery" id="more" data-icon="arrow">Tüm galeri</a></div>
<div id="artFilters" class="flow"><input type="search" id="artSearch" placeholder="Galeride ara…" aria-label="Galeride ara"><button id="portraitGrid">Portreler</button><button id="artOnly" data-icon="heart">Beğendiklerim</button><button id="slideShow" data-icon="play">Slayt gösterisi</button><span id="artCount"></span></div><div id="tabs" hidden></div><div id="collection"></div>
</section>
<dialog id="light" aria-label="Görsel galerisi">
<button id="exitLight" aria-label="Kapat" data-icon="close"></button>
<img id="fullArt" alt="">
<div class="heading"><div><small id="artIndex"></small><h2 id="artName"></h2></div><button id="artLike" data-icon="heart" title="Beğen" aria-label="Beğen"></button><button id="auto" aria-label="Slayt gösterisi" data-icon="play"></button><a download id="download" data-icon="download" title="Orijinali indir" aria-label="Orijinali indir"></a><a id="toMap" href="#map" data-icon="map">Harita</a><a target="_blank" id="native" data-icon="expand" aria-label="Tam çözünürlükte aç"></a>
<button id="prevArt" data-icon="left" aria-label="Önceki görsel"></button><button id="nextArt" data-icon="right" aria-label="Sonraki görsel"></button></div>
</dialog>
<details class="sources"><summary>Harita nasıl açılır? · Kaynaklar</summary>
<p>İlk bölümde serbest dolaşıma geçtiğinde karartılmış alanlar yürüdükçe, araçla gezdikçe veya uçtukça görünür. Burada tam haritayı görebilir ve gezdiğin bölgeleri elle işaretleyebilirsin. İğneler yaklaşık bölge merkezlerini gösterir. Kartlardaki oyun görselleri temsilidir. İpuçları topluluk rehberlerinden derlendi. Liste ve ilerleme bu tarayıcıda saklanır.</p>
<a target="_blank" href="https://www.rockstargames.com/VI/media/screenshots">Rockstar Games · Ekran görüntüleri ↗</a><a target="_blank" href="https://www.rockstargames.com/VI/media/artwork-wallpapers">Rockstar Games · Harita ve görseller ↗</a>
<a href="https://gtadojo.com/guides/how-to-unlock-full-map">GTA Dojo · Harita keşfi ↗</a>
<a href="<?= escape($sources['secret']) ?>">PC Gamer · Kontroller ↗</a>
<a href="<?= escape($sources['egg']) ?>">Vice Lives Here · Topluluk keşifleri ↗</a>
</details>
<button id="top" data-icon="up" title="Yukarı çık" aria-label="Yukarı çık" hidden></button>
<dialog id="drawer" aria-labelledby="drawerTitle"><div class="heading"><h2 id="drawerTitle"></h2><button id="quit" data-icon="close" aria-label="Kapat"></button></div><div id="content"></div></dialog>
<div id="status" role="status" hidden></div><footer>Bağımsız öğrenci projesi · Harita ve oyun görselleri © Rockstar Games</footer>
</main>
<dialog id="editor"><form method="post">
<div class="heading"><h2>Keşif ekle</h2><button type="button" id="close" aria-label="Kapat">×</button></div>
<label>Tür<select name="type"><option value="secret">Gizli özellik</option><option value="egg">Easter egg</option></select></label>
<label>Bölge<select name="region"></select></label>
<label>Başlık<input name="title" required maxlength="60"></label>
<label>İpucu<textarea name="description" required maxlength="600" rows="4"></textarea></label>
<button class="primary">Kaydet</button>
</form></dialog></body></html>
