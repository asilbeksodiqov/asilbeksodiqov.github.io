# 040.uz

Shaxsiy sayt. Cheksiz **shaxmat taxtasi**, hamma narsa mayda bloklardan yig‘ilgan. Lekin narsalarning soyasi
o‘ziniki emas: piyodaning soyasi farzin, bo‘sh joyda qal’aning soyasi, bloklar uyumida tarozi, yolg‘iz otda ikki ot.

Menyu, o‘tish tugmasi va klaviatura bilan o‘tish ataylab yo‘q. Mehmon taxtani sichqoncha yoki barmoq bilan tortadi,
yoki g‘ildirakni aylantiradi. Sichqoncha yorug‘likni ham siljitadi. "Aloqa"dan keyin yana "Salom" keladi.

## Fayllar

- `index.html`: matnlar. Shu yerda o‘zgartirsangiz, `script.js` sarlavhani bloklardan o‘zi teradi va sig‘diradi.
- `style.css`: matn, joylashuv, telefon o‘lchamlari
- `script.js`: taxta ranglari (`SAHNA`), buyumlar (`BUYUM`), soyalar (`SOYA`), qaysi buyumga qaysi soya (`JUFT`), harakat
- `404.html`: topilmagan sahifa (GitHub Pages avtomatik ishlatadi)
- `CNAME`: domen (`040.uz`)
- `.nojekyll`: GitHub Pages fayllarni o‘zgartirmasdan chiqarishi uchun

Kutubxona ishlatilmaydi, hammasi oddiy 2D canvas’da chiziladi: WebGL yoki 3D tezlatkich kerak emas.

## Yangi bo‘lim qo‘shish

1. `index.html` ga `<section class="part part--nom" id="nom" data-title="…">` qo‘shing, ichida `.text` va `.stage` bo‘lsin.
2. `script.js` da `SAHNA` ga `nom` uchun ranglarni, `JUFT` ga buyum va soyani yozing.

Ko‘rish uchun `index.html` ni ikki marta bosib oching.
