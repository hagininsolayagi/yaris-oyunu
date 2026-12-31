# Pist Seçmeli Yarış

Tarayıcıda oynanan 3D araba yarışı oyunu. Three.js ile yazıldı, telefonda da çalışır.

- **Pistler:** Istanbul Park, Silverstone, Monaco, Imola, Nürburgring GP, Spa, Monza, COTA, Interlagos ve Çöl Sprinti (tur yok, 7,7 km noktadan noktaya)
- **Modlar:** tek yarış, 9 yarışlık sezon, online oda; yarışçı profili ve kariyer
- **Arabalar:** Berk 4x4, Göktuğ V3, Cihat V10, Mehmed GT, Atanur RS, Furkan Coupé ve Semihline
- **Koşullar:** gündüz veya gece, açık veya yağmurlu hava, çölde kum fırtınası; tur sayısı 1-12 arası seçilir
- Pistlerde gerçeğine yakın yokuşlar ve inişler (yaklaşık değerler, `kaynak/arazi.js`)
- Motor, egzoz ve lastik sesleri oyunun içinde hesaplanır (`kaynak/ses_uret.js`); çarpma ve sürtünme sesleri gerçek kayıtlardan katmanlandı (`kaynak/kaza_yap.py`)
- Çarpışma fiziği, görsel hasar ve hasar göstergesi, drift, üç zorluk seviyesi, en iyi tur ve hayalet araba

## Oynamak

`index.html` dosyasını tarayıcıda aç. İnternet gerekir, çünkü Three.js ve yazı tipi dışarıdan yüklenir.

| Tuş | İşlev |
|---|---|
| Ok tuşları veya WASD | Sürüş |
| Space | Menüde başlat, yarışta el freni |
| C | Kamera açısı: uzak, yakın, kaput, tampon, kokpit |
| R | Piste dön |
| M | Sesi aç, kapat |
| Esc veya P | Duraklat |

Telefonda yarış yatay oynanır. Menüdeki Ekran seçeneğinden dikeye alınabilir. Direksiyon kaydırarak, düğmelerle ya da telefonu eğerek kullanılır (eğerek sürüş için sayfa https üzerinden açılmalı).

## Online oynamak

En fazla 6 kişi aynı yarışa girebilir; telefon ve bilgisayar birlikte oynar.

1. Menüde **Online** seç, adını yaz, **Oda kur**'a bas.
2. **Davet et** ile bağlantıyı ya da 5 harfli kodu gönder.
3. Herkes katılınca odayı kuran yarışı başlatır.

Cihazlar WebRTC ile doğrudan birbirine bağlanır, bu yüzden odadakiler birbirinin IP adresini teknik olarak görebilir. Buluşma için PeerJS'in ücretsiz genel sunucusu kullanılır. Odayı kuran sayfayı açık tutmalı, kapatırsa oda da kapanır. Ağ kodu `kaynak/net.js` içinde.

## Geliştirmek

Oyun kodu `kaynak/game.js`, arayüz `kaynak/head.html` içinde. `index.html` elle düzenlenmez, şu komut onu yeniden üretir (Python 3 ve Node.js gerekir):

```
cd kaynak
python3 build.py
```

Araba gövdeleri Blender 4.0 betikleriyle üretilir; ölçüler `arac_spec.py`, üretici `arac_main.py` içinde. Değiştirmek için:

```
python3 gen2.py
blender -b --factory-startup -P arac_gen.py -- --bake
python3 quant.py
python3 build.py
```

## Kaynaklar

- Araba modelleri bu oyun için yapıldı.
- Istanbul Park, Silverstone ve Monaco rotaları: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), MIT. Lisans metni `UCUNCU-TARAF-LISANSLARI.md` içinde.
- Diğer pist rotaları: [drjackyl/JRT-Trackmaps](https://github.com/drjackyl/JRT-Trackmaps), Unlicense.
- [Three.js](https://threejs.org), MIT.
- [PeerJS](https://peerjs.com), MIT.
- [fflate](https://github.com/101arrowz/fflate), MIT (yalnızca eski tarayıcılarda yüklenir).

Pist adları sahiplerine aittir. Bu proje pistlerle veya araba markalarıyla bağlantılı değildir.
