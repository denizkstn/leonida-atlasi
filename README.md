# Leonida Atlası

İnternet Programcılığı II dönem projesi. GTA VI oyuncuları tam haritayı inceleyebilir, gizli özellikleri öğrenebilir ve easter egg’leri bölgeye göre takip edebilir.

![Leonida Atlası kapak çizimi](public/img/Jason_and_Lucia_01_landscape.jpg)

## Çalıştırma

PHP 8.1 veya üzeri kurulu bir bilgisayarda projenin ana klasöründe Terminal’i açın ve aşağıdaki komutu çalıştırın.

```sh
php -S 127.0.0.1:8096 -t public
```

Tarayıcıda [Leonida Atlası’nı açın](http://127.0.0.1:8096/). Sunucuyu durdurmak için Terminal’de Control + C tuşlarına basın. Mac kullanıcıları Baslat.command dosyasını da kullanabilir. Ek paket veya veritabanı kurulumu gerekmez.

## Teknik gereksinimler

| Bileşen | Uygulamadaki karşılığı |
| --- | --- |
| PHP | public/index.php, rehber verilerini okuyarak sayfayı oluşturur. Keşif ekleme formunu doğrular. |
| JSON | data/rehber.json, bölgeleri ve keşifleri saklar. Yeni keşifler PHP tarafından dosya kilidiyle yazılır. |
| JavaScript ve localStorage | Favoriler, gezilen bölgeler, rota, notlar ve temalar tarayıcıda saklanır. |

Keşif eklemek için PHP işleminin data klasörüne yazabilmesi gerekir. PHP sunucusunun web kökü public klasörüdür. Örnek sunucu yerel kullanım içindir.

## Örnek inceleme

1. Haritada Vice Beach’i seçin ve bölgenin ipuçlarını açın.
2. Bir keşfi kalp simgesiyle listeye ekleyin. Sayfayı yenileyin ve Listem sekmesinde favorinin korunduğunu kontrol edin.
3. Keşif ekle formuna yeni bir kayıt girin. Kaydın ilgili kategoride ve data/rehber.json içinde göründüğünü kontrol edin.
4. Gezi planında bir rota seçin ve durakları haritada inceleyin.

[Özellikler ve sunum akışı](FINAL.md) · [Görsel tasarım](TASARIM.md)

## Kaynaklar

Bağımsız öğrenci projesidir. Harita, çizimler ve oyun görüntüleri Rockstar Games’e aittir. [Rockstar Games medya galerisi](https://www.rockstargames.com/VI/media) ve ilgili topluluk rehberleri uygulamada kaynak olarak belirtilmiştir. İşaretler yaklaşık bölge merkezlerini, çizgiler ziyaret sırasını gösterir.
