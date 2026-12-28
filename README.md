# Pist Seçmeli Yarış

Tarayıcıda oynanan 3D araba yarışı oyunu. Three.js ile yazıldı, telefonda da çalışır.

- **Pistler:** Istanbul Park, Nürburgring GP, Monza, Spa
- **Arabalar:** Semihline ve dört GT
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

`semi_body.py`, Semihline gövdesini Blender 4.0'da üretir. `car.py`, diğer arabaların gövdesini Car Concept modelinden (`orj.glb` adıyla aynı klasöre konur) hazırlar.

## Kaynaklar

- Araba modeli: [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), Khronos glTF Sample Assets, CC BY 4.0. Sadeleştirildi, tekerlekleri ve dokuları değiştirildi. Temel model: Unity Fan, CC0.
- Istanbul Park rotası: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), MIT. Lisans metni `UCUNCU-TARAF-LISANSLARI.md` içinde.
- Diğer pist rotaları: [drjackyl/JRT-Trackmaps](https://github.com/drjackyl/JRT-Trackmaps), Unlicense.
- [Three.js](https://threejs.org), MIT.

Pist adları sahiplerine aittir. Bu proje pistlerle veya araba markalarıyla bağlantılı değildir.
