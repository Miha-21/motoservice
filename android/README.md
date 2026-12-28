# MotoService – Android

Odjemalec za lastnika motocikla (Kotlin, Jetpack Compose).

## Zasloni

- prijava (žeton za dostop se samodejno osveži)
- seznam motociklov z najnujnejšim posegom (V REDU / KMALU / ZAMUDA)
- podrobnosti: naslednji posegi in zgodovina servisov
- vpis stanja števca
- vnos servisa s postavkami

Registracija, dodajanje motocikla ter urejanje in brisanje servisov so v spletni aplikaciji.

## Zagon

1. Mapo `android/` odpri v Android Studiu in počakaj na Gradle sync.
2. Izberi emulator ali telefon (Android 8.0 ali novejši) in klikni **Run**.
3. Prijavi se z računom lastnika, ustvarjenim na <https://motoservice-web.onrender.com>.

Aplikacija uporablja zaledje na Renderju. Prvi klic po mirovanju traja približno minuto.
Naslov zaledja je `BASE_URL` v `app/src/main/java/si/motoservice/app/data/ApiClient.kt`.

## Testi

V Android Studiu z desnim klikom na `app/src/test` izberi **Run Tests**, ali v terminalu:

```
./gradlew testDebugUnitTest
```
