# Formtall

Norsk statistikkoversikt for Premier League, Bundesliga, La Liga, Serie A, Ligue 1, NFL og NBA.

## Kjør lokalt

### Windows

1. Installer [Python 3](https://www.python.org/downloads/) hvis du ikke allerede har det.
2. [Last ned prosjektet som ZIP](https://github.com/theoklems/Formtall/archive/refs/heads/main.zip) og velg **Pakk ut alle**.
3. Dobbeltklikk på **Start_Formtall.bat** i den utpakkede mappen. Filen skal ligge ved siden av mappen `dist`.

Nettleseren åpner [Formtall lokalt](http://localhost:8000/). La kommandovinduet stå åpent mens du bruker siden. Lukk det for å stoppe serveren. Hvis port 8000 er opptatt, sjekk om Formtall allerede kjører i et annet vindu.

### Manuell oppstart

Start en lokal webserver fra prosjektmappen med Python 3.

```sh
python -m http.server 8000 --directory dist --bind 127.0.0.1
```

Åpne [Formtall lokalt](http://127.0.0.1:8000). På Windows kan du bruke `py` i stedet for `python`. Bruk en webserver fordi siden laster JSON-filer med fetch.

## Statistikk og lagring

- Mappen `dist` inneholder hele den statiske nettsiden. Den krever ingen bygging eller API-nøkler.
- Filene `0.json` til `6.json` inneholder statistikk for sesongen 2026/27 i samme rekkefølge som ligaene ovenfor. Kilder og datoer vises i appen.
- Velg **Spillere → Per kamp** i en fotballiga for å se gule kort, taklinger, skudd og skudd på mål per opptreden.
- **Oppdater data** støtter manuell import. Favoritter, importerte tabeller og spillhistorikk lagres lokalt i nettleseren og følger ikke med når du bytter nettadresse.
- Endringer i dette repoet publiseres ikke automatisk til den private Formtall-siden.

## Daglig oppdatering

[Oppdater Formtall](https://github.com/theoklems/Formtall/actions/workflows/formtall.yml) er satt opp for kl. 08.23 i Europe/Oslo. GitHub kan forsinke kjøringen. Velg **Run workflow** på main for å kjøre manuelt. Jobben bruker GitHubs innebygde tilgang til repoet og trenger ingen personlige nøkler. Den lagrer bare endrede JSON-filer på main. Den private nettsiden henter JSON fra GitHub ved åpning. Ved nettfeil bruker den siste validerte kopi eller innebygde data. Kodeendringer må publiseres separat.

Jobben gjelder sesongen 2026/27 (NFL 2026). Etter 30. juni 2027 må sesong, klubber og kildeadresser gjennomgås. På en maskin med Python 3.12 kan du kjøre fra prosjektmappen:

```sh
python -m pip install beautifulsoup4==4.14.3
python scripts/update.py
```

Kontrollene avviser blant annet feil tabellstruktur, tilbakegang i antall lagkamper og store bortfall av spillere. Ved kildefeil beholdes berørte tabeller, andre gyldige oppdateringer lagres og jobben melder feil. Se Actions-loggen. Egne importer i nettleseren har prioritet inntil de tilbakestilles.

### Kilder og avgrensninger

- Fotballtabeller beregnes fra [open-matchday](https://github.com/oladeeayo/open-matchday) for ikke-kommersiell bruk med kreditering. Tabellen bruker poeng, målforskjell og scorede mål. Særregler, innbyrdes oppgjør og poengtrekk kan gi andre offisielle plasseringer.
- [StatsNext](https://statsnext.com/) gir sesongtall. [StatsBench](https://blog.statsbench.com/) gir kampgrunnlag, kort, taklinger, skudd, skudd på mål samt NBA-spillere. Navnevarianter står i scripts/names.json. Manglende felt beholdes tomme. Datoene for disse tabellene er kildenes egne.
- [nflverse](https://github.com/nflverse/nflverse-data) og [nfldata](https://github.com/nflverse/nfldata) gir NFL-resultater, sesongtall og enkeltspill. [SportsDataverse](https://github.com/sportsdataverse/sportsdataverse-data) leverer NBA-tabellen. For tabeller uten egen kildedato vises datoen da dataene sist ble endret lokalt.
- Bruken er til personlig, ikke-kommersiell statistikk. Kildenes egne vilkår gjelder.
