# Formtall

Norsk statistikkoversikt for Premier League, Bundesliga, La Liga, Serie A, Ligue 1, NFL og NBA.

## Kjør lokalt

Start en lokal webserver fra prosjektmappen med Python 3.

```sh
python -m http.server 8000 --directory dist --bind 127.0.0.1
```

Åpne [Formtall lokalt](http://127.0.0.1:8000). På Windows kan du bruke `py` i stedet for `python`. Bruk en webserver fordi siden laster JSON-filer med fetch.

## Statistikk og lagring

- Mappen `dist` inneholder hele den statiske nettsiden. Den krever ingen bygging eller API-nøkler.
- Filene `0.json` til `6.json` inneholder lagrede data fra desember 2026 i samme rekkefølge som ligaene ovenfor. Kilder og datoer vises i appen.
- Velg **Spillere → Per kamp** i en fotballiga for å se gule kort, taklinger, skudd og skudd på mål per opptreden.
- **Oppdater data** støtter manuell import. Favoritter, importerte tabeller og spillhistorikk lagres lokalt i nettleseren og følger ikke med når du bytter nettadresse.
- Endringer i dette repoet publiseres ikke automatisk til den private Formtall-siden.
