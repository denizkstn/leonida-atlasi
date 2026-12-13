# Leonida Atlası

Mac’te PHP kuruluysa Baslat.command dosyasını aç. Alternatif olarak Leonida klasöründe `php -S 127.0.0.1:8096 -t public` komutunu çalıştır ve [rehberi aç](http://127.0.0.1:8096/). Yerel öğrenci projesidir. Keşif notları data/rehber.json dosyasında, favoriler ve ilerleme aynı tarayıcıda saklanır.

## Görseller ve yazı tipi

[Rockstar çizimleri](https://www.rockstargames.com/VI/media/artwork-wallpapers) ve [oyun içi görüntüler](https://www.rockstargames.com/VI/media/screenshots) © Rockstar Games. Galeride 6 çizim, 6 karakter görseli, 6 kartpostal ve 12 oyun içi kare bulunur. Oklarla gezilebilir. Çapraz ok orijinal dosyayı açar. Konumu bilinen galeri öğelerinden haritaya geçilebilir.

Kartların üzerinde fotoğrafın konusu veya bölgesi yazar. Temsili görseller ipucunun tam yerini göstermez. Hamlet ve Grayson için haritadan bölge kesitleri kullanıldı. Apple cihazlarda sistem yazı tipi San Francisco, diğer cihazlarda kullanılabilir sistem yazı tipi seçilir.

## 23 görsel efekt

| Bölüm | Efektler |
| --- | --- |
| Menü | 1. Cam bulanıklığı · 2. Kaydırmada gölge · 3. Bölüme özgü vurgu rengi · 4. Menü metninde ışık · 5. Palmiye logosunda ışık halesi |
| Kapak | 6. Koyu kenar geçişi · 7. İmleç ışığı · 8. Degrade yazı · 9. Başlık gölgesi · 10. Ana düğmede renk geçişi |
| Harita | 11. Bulanık şehir zemini · 12. Koordinat ızgarası · 13. Seçili bölge vurgusu · 14. Gezilen iğnelerin renk değişimi |
| Keşifler | 15. Kart çevresinde ışık · 16. Fotoğraf doygunluğu · 17. Fotoğraf alt yazısı gölgelendirmesi · 18. Favori kalbinin dolması · 19. Arama alanında odak halesi |
| Galeri | 20. Vurgulu filtre · 21. Yansıtıcı kart yüzeyi · 22. Karartılmış galeri fonu · 23. Yarı saydam yön düğmeleri |

## 23 animasyon

| Bölüm | CSS animasyonları ve kullanım yerleri |
| --- | --- |
| Menü ve düğmeler | 1. drop menü girişi · 2. ripple tıklama dalgası · 3. bump liste sayacı |
| Kapak | 4. camera yavaş kadraj · 5. tracking harf aralığı · 6. grow ilerleme çizgisi · 7. sunset renk döngüsü · 8. rise açıklama girişi · 9. flip öneri simgesi · 10. arrive yön düğmeleri |
| Harita | 11. place iğne belirmesi · 12. pulse seçili nokta · 13. rowIn sıralı liste girişi · 14. tick onay çizgisi |
| Keşifler | 15. card kart girişi · 16. heart favori tepkisi · 17. reveal ipucu açılışı · 18. refresh sonuç sayacı |
| Galeri | 19. openTile görselin açılması · 20. sheen ışık geçişi · 21. modal pencere girişi · 22. fade arka plan geçişi · 23. label başlık girişi |

Sistemden hareketi azaltma seçildiğinde CSS ve JavaScript geçişleri devre dışı kalır.
