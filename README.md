# Pist Seçmeli Yarış

Tarayıcıda oynanan 3D araba yarışı oyunu. Three.js ile yazıldı, telefonda da çalışır.

- **Pistler:** Istanbul Park, Nürburgring GP, Monza, Spa
- **Arabalar:** Berk 4x4, Göktuğ V3, Cihat V10, Mehmed GT, Atanur RS, Furkan Coupé ve Semihline
- **Koşullar:** gündüz veya gece, açık veya yağmurlu hava
- Drift, üç zorluk seviyesi, en iyi tur ve hayalet araba

## Oynamak

`index.html` dosyasını tarayıcıda aç. İnternet gerekir, çünkü Three.js ve yazı tipi dışarıdan yüklenir.

| Tuş | İşlev |
|---|---|
| Ok tuşları veya WASD | Sürüş |
| Space | Menüde başlat, yarışta el freni |
| R | Piste dön |
| M | Sesi aç, kapat |
| Esc veya P | Duraklat |

Telefonda yarış yatay oynanır. Menüdeki Ekran seçeneğinden dikeye alınabilir. Direksiyon kaydırarak, düğmelerle ya da telefonu eğerek kullanılır (eğerek sürüş için sayfa https üzerinden açılmalı).

## Geliştirmek

Oyun kodu `kaynak/game.js`, arayüz `kaynak/head.html` içinde. `index.html` elle düzenlenmez, şu komut onu yeniden üretir (Python 3 ve Node.js gerekir):

```
cd kaynak
python3 build.py
```

Araba gövdeleri Blender 4.0 betikleriyle üretilir. Değiştirmek için:

```
blender -b --factory-startup -P semi_body.py
python3 gen.py
blender -b --factory-startup -P bodies.py --
python3 quant.py
python3 build.py
```

## Kaynaklar

- Araba modelleri bu oyun için yapıldı.
- Istanbul Park rotası: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), MIT. Lisans metni `UCUNCU-TARAF-LISANSLARI.md` içinde.
- Diğer pist rotaları: [drjackyl/JRT-Trackmaps](https://github.com/drjackyl/JRT-Trackmaps), Unlicense.
- [Three.js](https://threejs.org), MIT.

Pist adları sahiplerine aittir. Bu proje pistlerle veya araba markalarıyla bağlantılı değildir.
