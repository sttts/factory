# First paid lot of each product

Run `node --test tests/catalog.test.cjs` to reproduce the campaign. The [reference run](https://github.com/sttts/factory/actions/runs/49166087588/job/151245844293) uses the combined game at `c4a9e17`. Each `verified` line records one product's first settled bill. The company opens in November 1950 with 200 M, fits an extra door, and pays for its research, site, tools and materials. Between launches the company takes additional orders. Those repeat sales are excluded from this table.

The test checks the actual equipment, both operation counters, emptied buffers, the correct exit and the ledger receipt against the invoice. Asset IDs identify physical machines in this run. Operation counts refer to pieces processed at each station. Each finished unit needs both stages. Cost is the recorded operating cost for that lot in M including freight, rounded here to two decimals. The campaign books capital purchases separately. The dates are in game months. Customer and product names match the German catalogue.

## Browser walkthrough

Run `python tests/industries.py --capture` after packaging the game. The walkthrough grants wardrobe knowledge, then spends the money earned from timber. Compare the [original workshop](../art/03-spiel/production/factory-sawmill-before.webp), [proposed bench](../art/03-spiel/production/factory-sawmill-plan.webp), [construction](../art/03-spiel/production/factory-sawmill-building.webp), [bench at work](../art/03-spiel/production/factory-sawmill-in-use.webp), [shipment](../art/03-spiel/production/factory-sawmill-shipped.webp) and [return to timber](../art/03-spiel/production/factory-sawmill-timber.webp). The test checks the machine IDs, sprites and actual shipments after reloading. The separate [migration test](../tests/persistence.py) starts with a real version 4 save in which both sawmill stations are already labelled as presses.

Run `python tests/lab.py --all --capture` for the [vehicle research path](../art/03-spiel/production/factory-lab-cars.webp) and [phone preview](../art/03-spiel/production/factory-lab-phone.webp).

## First receipts

| ID | Product | Ship | Assets | Operations | Units | Exit | Customer | Cost (M) | Paid (M) | Receipt |
| ---: | --- | --- | --- | --- | ---: | --- | --- | ---: | ---: | --- |
| 0 | Blechdosen | 1951-05 | 1, 2 | 120 + 120 | 120 | truck | Keksfabrik Krümel | 142.80 | 360 | 1951-06 |
| 1 | Werkzeugkästen | 1953-11 | 3 | 36 + 36 | 36 | truck | Kaufhaus Soll & Haben | 136.67 | 155 | 1953-12 |
| 2 | Schmuckdosen | 1956-12 | 1, 2 | 48 + 48 | 48 | truck | Großmarkt Winzig | 373.36 | 386 | 1957-01 |
| 3 | Isolierkannen | 1963-09 | 8 | 60 + 60 | 60 | truck | Handel Klein & Menge | 369.14 | 518 | 1963-10 |
| 4 | Tischventilatoren | 1966-08 | 8 | 48 + 48 | 48 | truck | Handel Klein & Menge | 503.64 | 558 | 1966-09 |
| 5 | Radiowecker | 1982-01 | 12 | 60 + 60 | 60 | truck | Handel Klein & Menge | 2664.43 | 1666 | 1982-02 |
| 6 | Messgeräte | 1991-03 | 12 | 60 + 60 | 60 | truck | Kaufhaus Soll & Haben | 1329.71 | 2091 | 1991-04 |
| 7 | Energiemessgeräte | 2006-06 | 12 | 84 + 84 | 84 | truck | Versandhaus Eil & Weile | 2633.51 | 5791 | 2006-07 |
| 8 | Recyclingmodule | 2021-06 | 8 | 36 + 36 | 36 | truck | Versandhaus Eil & Weile | 1651.85 | 2400 | 2021-08 |
| 9 | Schnittholz | 1960-06 | 7 | 70 + 70 | 70 | truck | Großmarkt Winzig | 600.96 | 376 | 1960-07 |
| 10 | Holzstühle | 1958-08 | 6 | 42 + 42 | 42 | truck | Kaufhaus Soll & Haben | 197.52 | 331 | 1958-09 |
| 11 | Motorräder | 1973-06 | 8 | 74 + 74 | 74 | truck | Kaufhaus Soll & Haben | 3012.48 | 3655 | 1973-07 |
| 12 | Autos | 1972-06 | 10 | 33 + 33 | 33 | truck | Versandhaus Eil & Weile | 2391.91 | 3709 | 1972-07 |
| 13 | Propellerflugzeuge | 1971-01 | 11 | 25 + 25 | 25 | flight | Kaufhaus Soll & Haben | 4218.01 | 4913 | 1971-02 |
| 14 | Küstenfrachter | 1970-01 | 9 | 34 + 34 | 34 | launch | Versandhaus Eil & Weile | 4992.45 | 7541 | 1970-02 |
| 15 | Stahlträger | 1958-02 | 3 | 29 + 29 | 29 | truck | Großmarkt Winzig | 351.04 | 377 | 1958-03 |
| 16 | Stoffballen | 1959-09 | 4 | 51 + 51 | 51 | truck | Versandhaus Eil & Weile | 255.82 | 294 | 1959-10 |
| 17 | Hemden | 1957-06 | 4 | 69 + 69 | 69 | truck | Kaufhaus Soll & Haben | 695.14 | 849 | 1957-07 |
| 18 | Regenschirme | 1959-04 | 4 | 51 + 51 | 51 | truck | Kaufhaus Soll & Haben | 481.59 | 570 | 1959-05 |
| 19 | Reifen | 1959-12 | 3 | 52 + 52 | 52 | truck | Großmarkt Winzig | 460.60 | 788 | 1960-01 |
| 20 | Rückspiegel | 1962-12 | 3 | 33 + 33 | 33 | truck | Versandhaus Eil & Weile | 308.78 | 358 | 1963-01 |
| 21 | Motoren | 1962-01 | 8 | 43 + 43 | 43 | truck | Kaufhaus Soll & Haben | 664.20 | 1238 | 1962-02 |
| 22 | Fahrräder | 1966-12 | 3 | 49 + 49 | 49 | truck | Handel Klein & Menge | 1052.70 | 1288 | 1967-01 |
| 23 | Schreibtische | 1962-08 | 6 | 30 + 30 | 30 | truck | Kaufhaus Soll & Haben | 685.32 | 418 | 1962-09 |
| 24 | Kleiderschränke | 1962-05 | 6 | 38 + 38 | 38 | truck | Kaufhaus Soll & Haben | 905.44 | 758 | 1962-06 |
| 25 | Papierrollen | 1958-11 | 5 | 39 + 39 | 39 | truck | Handel Klein & Menge | 266.38 | 317 | 1958-12 |
| 26 | Bücher | 1958-05 | 5 | 30 + 30 | 30 | truck | Handel Klein & Menge | 211.60 | 287 | 1958-06 |
| 27 | Fensterglas | 1956-08 | 3 | 61 + 61 | 61 | truck | Großmarkt Winzig | 346.42 | 786 | 1956-09 |
| 28 | Nähmaschinen | 1967-04 | 8 | 34 + 34 | 34 | truck | Kaufhaus Soll & Haben | 956.61 | 1077 | 1967-05 |
| 29 | Jeans | 1963-04 | 4 | 39 + 39 | 39 | truck | Handel Klein & Menge | 819.86 | 566 | 1963-05 |
| 30 | Regenmäntel | 1965-05 | 4 | 65 + 65 | 65 | truck | Großmarkt Winzig | 1711.21 | 1598 | 1965-06 |
| 31 | Sofas | 1966-02 | 6 | 51 + 51 | 51 | truck | Kaufhaus Soll & Haben | 897.70 | 1710 | 1966-04 |
| 32 | Schnellboote | 1973-01 | 9 | 65 + 65 | 65 | launch | Großmarkt Winzig | 3989.90 | 4536 | 1973-02 |
| 33 | Lastwagen | 1972-02 | 10 | 30 + 30 | 30 | truck | Großmarkt Winzig | 6239.73 | 3930 | 1972-03 |
| 34 | Traktoren | 1970-10 | 10 | 21 + 21 | 21 | truck | Versandhaus Eil & Weile | 1280.46 | 1797 | 1970-11 |
| 35 | Güterwagen | 1971-07 | 10 | 55 + 55 | 55 | rail | Versandhaus Eil & Weile | 2211.35 | 3925 | 1971-08 |
| 36 | Verkehrsflugzeuge | 1973-10 | 11 | 14 + 14 | 14 | flight | Versandhaus Eil & Weile | 6268.06 | 6832 | 1973-11 |
| 37 | Kühlgeräte | 1969-05 | 8 | 84 + 84 | 84 | truck | Versandhaus Eil & Weile | 1672.68 | 5787 | 1969-06 |
| 38 | Waschmaschinen | 1970-07 | 8 | 55 + 55 | 55 | truck | Handel Klein & Menge | 3789.90 | 4188 | 1970-08 |
| 39 | Fernseher | 1975-11 | 12 | 55 + 55 | 55 | truck | Großmarkt Winzig | 1792.27 | 4993 | 1975-12 |
| 40 | Leiterplatten | 1981-08 | 12 | 95 + 95 | 95 | truck | Handel Klein & Menge | 1427.78 | 5072 | 1981-09 |
| 41 | CNC-Fräsen | 1983-02 | 8 | 37 + 37 | 37 | truck | Versandhaus Eil & Weile | 4399.10 | 8936 | 1983-04 |
| 42 | Alufelgen | 1983-10 | 3 | 41 + 41 | 41 | truck | Handel Klein & Menge | 1002.24 | 1725 | 1983-11 |
| 43 | Container | 1966-04 | 3 | 20 + 20 | 20 | truck | Handel Klein & Menge | 1133.60 | 622 | 1966-06 |
| 44 | Containerschiffe | 1971-11 | 9 | 11 + 11 | 11 | launch | Großmarkt Winzig | 3066.14 | 4899 | 1971-12 |
| 45 | Computer | 1985-03 | 12 | 55 + 55 | 55 | truck | Versandhaus Eil & Weile | 3103.15 | 8423 | 1985-04 |
| 46 | Industrieroboter | 1992-08 | 8 | 37 + 37 | 37 | truck | Großmarkt Winzig | 4301.44 | 10870 | 1992-09 |
| 47 | Mountainbikes | 1987-06 | 3 | 20 + 20 | 20 | truck | Kaufhaus Soll & Haben | 1113.90 | 1018 | 1987-07 |
| 48 | Mobiltelefone | 1994-03 | 12 | 68 + 68 | 68 | truck | Handel Klein & Menge | 5588.48 | 8003 | 1994-04 |
| 49 | Solarmodule | 1995-04 | 12 | 83 + 83 | 83 | truck | Handel Klein & Menge | 4217.55 | 11036 | 1995-05 |
| 50 | Windkraftanlagen | 1997-04 | 8 | 12 + 12 | 12 | heavy | Versandhaus Eil & Weile | 2818.91 | 7258 | 1997-05 |
| 51 | Laptops | 1999-08 | 12 | 43 + 43 | 43 | truck | Versandhaus Eil & Weile | 3548.39 | 9527 | 1999-09 |
| 52 | Akkupacks | 2002-01 | 12 | 54 + 54 | 54 | truck | Großmarkt Winzig | 3552.97 | 7119 | 2002-02 |
| 53 | Elektroautos | 2009-06 | 10 | 21 + 21 | 21 | truck | Kaufhaus Soll & Haben | 4160.75 | 8050 | 2009-07 |
| 54 | E-Bikes | 2007-08 | 3 | 59 + 59 | 59 | truck | Handel Klein & Menge | 6596.67 | 15311 | 2007-09 |
| 55 | Smartphones | 2010-04 | 12 | 38 + 38 | 38 | truck | Versandhaus Eil & Weile | 4958.41 | 8171 | 2010-05 |
| 56 | 3D-Drucker | 2012-02 | 8 | 38 + 38 | 38 | truck | Großmarkt Winzig | 6700.30 | 10071 | 2012-03 |
| 57 | Paketdrohnen | 2017-02 | 8 | 19 + 19 | 19 | truck | Versandhaus Eil & Weile | 2938.49 | 5925 | 2017-03 |
| 58 | Wärmepumpen | 2019-03 | 8 | 16 + 16 | 16 | truck | Kaufhaus Soll & Haben | 2337.37 | 4739 | 2019-04 |
| 59 | Elektrofähren | 2022-05 | 9 | 21 + 21 | 21 | launch | Kaufhaus Soll & Haben | 11322.14 | 17286 | 2022-06 |
| 60 | Elektroflugzeuge | 2026-09 | 11 | 14 + 14 | 14 | flight | Großmarkt Winzig | 7793.91 | 13771 | 2026-10 |
| 61 | Recyclingjacken | 2023-07 | 4 | 94 + 94 | 94 | truck | Kaufhaus Soll & Haben | 3283.80 | 12866 | 2023-08 |
