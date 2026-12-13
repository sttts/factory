# First paid lot of each product

Run `node --test tests/catalog.test.cjs` to reproduce the campaign. Each `verified` line records one product's first settled bill. The company opens in November 1950 with 200 M, fits an extra door, and pays for its research, site, tools and materials. Between launches the company takes additional orders. Those repeat sales are excluded from this table.

The test checks the actual equipment, both operation counters, emptied buffers, the correct exit and the ledger receipt against the invoice. Asset IDs identify physical machines in this run. Operation counts refer to pieces processed at each station. Each finished unit needs both stages. Cost is the recorded operating cost for that lot in M including freight, rounded here to two decimals. The campaign books capital purchases separately. The dates are in game months. Customer and product names match the German catalogue.

## Browser walkthrough

Run `python tests/industries.py --capture` after packaging the game. The walkthrough grants wardrobe knowledge, then spends the money earned from timber. Compare the [original workshop](../art/03-spiel/production/factory-sawmill-before.webp), [proposed bench](../art/03-spiel/production/factory-sawmill-plan.webp), [construction](../art/03-spiel/production/factory-sawmill-building.webp), [bench at work](../art/03-spiel/production/factory-sawmill-in-use.webp), [shipment](../art/03-spiel/production/factory-sawmill-shipped.webp) and [return to timber](../art/03-spiel/production/factory-sawmill-timber.webp). The test checks the machine IDs, sprites and actual shipments after reloading. The separate [migration test](../tests/persistence.py) starts with a real version 4 save in which both sawmill stations are already labelled as presses.

Run `python tests/lab.py --all --capture` for the [vehicle research path](../art/03-spiel/production/factory-lab-cars.webp) and [phone preview](../art/03-spiel/production/factory-lab-phone.webp).

## First receipts

| ID | Product | Ship | Assets | Operations | Units | Exit | Customer | Cost (M) | Paid (M) | Receipt |
| ---: | --- | --- | --- | --- | ---: | --- | --- | ---: | ---: | --- |
| 0 | Blechdosen | 1951-05 | 1, 2 | 120 + 120 | 120 | truck | Keksfabrik Krümel | 142.80 | 360 | 1951-06 |
| 1 | Werkzeugkästen | 1953-11 | 3 | 36 + 36 | 36 | truck | Kaufhaus Soll & Haben | 136.67 | 155 | 1953-12 |
| 2 | Schmuckdosen | 1957-01 | 1, 2 | 48 + 48 | 48 | truck | Großmarkt Winzig | 396.36 | 386 | 1957-02 |
| 3 | Isolierkannen | 1963-01 | 8 | 48 + 48 | 48 | truck | Handel Klein & Menge | 832.88 | 314 | 1963-02 |
| 4 | Tischventilatoren | 1966-05 | 8 | 36 + 36 | 36 | truck | Kaufhaus Soll & Haben | 397.48 | 352 | 1966-06 |
| 5 | Radiowecker | 1981-05 | 12 | 96 + 96 | 96 | truck | Großmarkt Winzig | 1383.38 | 2498 | 1981-07 |
| 6 | Messgeräte | 1991-05 | 12 | 48 + 48 | 48 | truck | Handel Klein & Menge | 3387.77 | 1455 | 1991-06 |
| 7 | Energiemessgeräte | 2006-09 | 12 | 60 + 60 | 60 | truck | Versandhaus Eil & Weile | 2243.57 | 2435 | 2006-10 |
| 8 | Recyclingmodule | 2021-09 | 8 | 48 + 48 | 48 | truck | Versandhaus Eil & Weile | 2131.31 | 3012 | 2021-10 |
| 9 | Schnittholz | 1961-02 | 7 | 96 + 96 | 96 | truck | Großmarkt Winzig | 419.88 | 581 | 1961-03 |
| 10 | Holzstühle | 1958-04 | 5 | 43 + 43 | 43 | truck | Handel Klein & Menge | 268.58 | 283 | 1958-05 |
| 11 | Motorräder | 1969-06 | 8 | 53 + 53 | 53 | truck | Großmarkt Winzig | 2999.77 | 2534 | 1969-07 |
| 12 | Autos | 1966-01 | 9 | 13 + 13 | 13 | truck | Kaufhaus Soll & Haben | 1017.29 | 1089 | 1966-03 |
| 13 | Propellerflugzeuge | 1972-04 | 11 | 24 + 24 | 24 | flight | Kaufhaus Soll & Haben | 3863.09 | 5912 | 1972-05 |
| 14 | Küstenfrachter | 1971-01 | 10 | 22 + 22 | 22 | launch | Großmarkt Winzig | 2380.78 | 3903 | 1971-02 |
| 15 | Stahlträger | 1957-12 | 3 | 31 + 31 | 31 | truck | Kaufhaus Soll & Haben | 501.22 | 405 | 1958-01 |
| 16 | Stoffballen | 1957-05 | 4 | 55 + 55 | 55 | truck | Versandhaus Eil & Weile | 303.04 | 345 | 1957-06 |
| 17 | Hemden | 1958-11 | 4 | 48 + 48 | 48 | truck | Handel Klein & Menge | 525.88 | 516 | 1958-12 |
| 18 | Regenschirme | 1960-01 | 4 | 65 + 65 | 65 | truck | Großmarkt Winzig | 621.28 | 907 | 1960-02 |
| 19 | Reifen | 1957-09 | 3 | 43 + 43 | 43 | truck | Versandhaus Eil & Weile | 426.70 | 762 | 1957-10 |
| 20 | Rückspiegel | 1959-07 | 3 | 40 + 40 | 40 | truck | Handel Klein & Menge | 715.40 | 514 | 1959-08 |
| 21 | Motoren | 1962-02 | 8 | 46 + 46 | 46 | truck | Versandhaus Eil & Weile | 775.40 | 1233 | 1962-03 |
| 22 | Fahrräder | 1963-05 | 3 | 37 + 37 | 37 | truck | Kaufhaus Soll & Haben | 1171.61 | 832 | 1963-06 |
| 23 | Schreibtische | 1958-07 | 5 | 46 + 46 | 46 | truck | Kaufhaus Soll & Haben | 502.03 | 753 | 1958-08 |
| 24 | Kleiderschränke | 1961-06 | 5 | 53 + 53 | 53 | truck | Großmarkt Winzig | 741.37 | 1377 | 1961-07 |
| 25 | Papierrollen | 1960-07 | 6 | 83 + 83 | 83 | truck | Handel Klein & Menge | 842.86 | 799 | 1960-08 |
| 26 | Bücher | 1959-04 | 6 | 62 + 62 | 62 | truck | Handel Klein & Menge | 406.64 | 833 | 1959-05 |
| 27 | Fensterglas | 1956-08 | 3 | 61 + 61 | 61 | truck | Großmarkt Winzig | 346.42 | 786 | 1956-09 |
| 28 | Nähmaschinen | 1966-10 | 8 | 40 + 40 | 40 | truck | Kaufhaus Soll & Haben | 1197.36 | 1044 | 1966-11 |
| 29 | Jeans | 1962-08 | 4 | 55 + 55 | 55 | truck | Kaufhaus Soll & Haben | 1040.88 | 932 | 1962-10 |
| 30 | Regenmäntel | 1965-10 | 4 | 48 + 48 | 48 | truck | Großmarkt Winzig | 1373.61 | 767 | 1965-12 |
| 31 | Sofas | 1965-04 | 5 | 59 + 59 | 59 | truck | Versandhaus Eil & Weile | 1080.11 | 2167 | 1965-05 |
| 32 | Schnellboote | 1974-12 | 10 | 38 + 38 | 38 | launch | Kaufhaus Soll & Haben | 2295.86 | 3341 | 1975-01 |
| 33 | Lastwagen | 1971-04 | 9 | 19 + 19 | 19 | truck | Versandhaus Eil & Weile | 4296.23 | 2812 | 1971-05 |
| 34 | Traktoren | 1971-08 | 9 | 44 + 44 | 44 | truck | Versandhaus Eil & Weile | 2708.78 | 3612 | 1971-09 |
| 35 | Güterwagen | 1970-02 | 9 | 46 + 46 | 46 | rail | Versandhaus Eil & Weile | 1754.61 | 4189 | 1970-03 |
| 36 | Verkehrsflugzeuge | 1974-01 | 11 | 11 + 11 | 11 | flight | Kaufhaus Soll & Haben | 3609.92 | 5552 | 1974-02 |
| 37 | Kühlgeräte | 1968-06 | 8 | 76 + 76 | 76 | truck | Handel Klein & Menge | 1522.52 | 4575 | 1968-07 |
| 38 | Waschmaschinen | 1970-09 | 8 | 43 + 43 | 43 | truck | Großmarkt Winzig | 1130.14 | 2559 | 1970-10 |
| 39 | Fernseher | 1975-12 | 12 | 61 + 61 | 61 | truck | Kaufhaus Soll & Haben | 1966.29 | 5858 | 1976-01 |
| 40 | Leiterplatten | 1981-09 | 12 | 43 + 43 | 43 | truck | Handel Klein & Menge | 764.14 | 1850 | 1981-11 |
| 41 | CNC-Fräsen | 1983-05 | 8 | 37 + 37 | 37 | truck | Versandhaus Eil & Weile | 4654.09 | 7149 | 1983-06 |
| 42 | Alufelgen | 1983-08 | 3 | 34 + 34 | 34 | truck | Versandhaus Eil & Weile | 843.39 | 1284 | 1983-09 |
| 43 | Container | 1971-12 | 3 | 41 + 41 | 41 | truck | Kaufhaus Soll & Haben | 951.25 | 1505 | 1972-01 |
| 44 | Containerschiffe | 1974-07 | 10 | 10 + 10 | 10 | launch | Großmarkt Winzig | 2570.53 | 2835 | 1974-08 |
| 45 | Computer | 1984-12 | 12 | 49 + 49 | 49 | truck | Großmarkt Winzig | 2902.32 | 6702 | 1985-01 |
| 46 | Industrieroboter | 1992-08 | 8 | 39 + 39 | 39 | truck | Versandhaus Eil & Weile | 4738.22 | 11147 | 1992-09 |
| 47 | Mountainbikes | 1987-04 | 3 | 40 + 40 | 40 | truck | Kaufhaus Soll & Haben | 2156.64 | 2458 | 1987-05 |
| 48 | Mobiltelefone | 1994-01 | 12 | 84 + 84 | 84 | truck | Großmarkt Winzig | 6141.78 | 11353 | 1994-02 |
| 49 | Solarmodule | 1995-03 | 12 | 82 + 82 | 82 | truck | Kaufhaus Soll & Haben | 3999.31 | 11359 | 1995-04 |
| 50 | Windkraftanlagen | 1997-04 | 8 | 21 + 21 | 21 | heavy | Großmarkt Winzig | 4702.13 | 15829 | 1997-05 |
| 51 | Laptops | 1999-09 | 12 | 42 + 42 | 42 | truck | Kaufhaus Soll & Haben | 3339.59 | 9613 | 1999-10 |
| 52 | Akkupacks | 2001-12 | 12 | 32 + 32 | 32 | truck | Kaufhaus Soll & Haben | 2072.38 | 3045 | 2002-01 |
| 53 | Elektroautos | 2009-06 | 9 | 21 + 21 | 21 | truck | Handel Klein & Menge | 4201.56 | 7725 | 2009-07 |
| 54 | E-Bikes | 2007-02 | 3 | 53 + 53 | 53 | truck | Handel Klein & Menge | 6908.59 | 12205 | 2007-03 |
| 55 | Smartphones | 2010-04 | 12 | 38 + 38 | 38 | truck | Großmarkt Winzig | 4789.28 | 8613 | 2010-05 |
| 56 | 3D-Drucker | 2012-02 | 8 | 38 + 38 | 38 | truck | Großmarkt Winzig | 6688.31 | 10071 | 2012-03 |
| 57 | Paketdrohnen | 2017-04 | 8 | 19 + 19 | 19 | truck | Kaufhaus Soll & Haben | 2927.21 | 6074 | 2017-05 |
| 58 | Wärmepumpen | 2019-08 | 8 | 29 + 29 | 29 | truck | Handel Klein & Menge | 3793.11 | 11791 | 2019-09 |
| 59 | Elektrofähren | 2022-06 | 10 | 20 + 20 | 20 | launch | Handel Klein & Menge | 7400.55 | 16743 | 2022-07 |
| 60 | Elektroflugzeuge | 2026-06 | 11 | 21 + 21 | 21 | flight | Versandhaus Eil & Weile | 13971.70 | 22576 | 2026-07 |
| 61 | Recyclingjacken | 2023-06 | 4 | 94 + 94 | 94 | truck | Kaufhaus Soll & Haben | 3046.65 | 12866 | 2023-07 |
