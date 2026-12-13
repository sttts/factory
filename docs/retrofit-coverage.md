# Machine retrofits by project

Use the first table to find a machine's hardware family, then read the stages for that family in order. The [project index](#project-index) works in the other direction. For example, project 51 gives every machine in **wood** access to stage 4 once stages 2 and 3 have been fitted. The CNC mill itself belongs to **industry**.

## Machines in the main works

A founding pair has two independent machines. The two jobs on a purchased finishing cell share one drive and one bill. A fixed, relief or auxiliary packing table follows the same **bench** path. A spare table needs a staffed assignment to contribute to production.

| Family | Stage 1 | Machines |
| --- | --- | --- |
| press | Mechanical press | Base press, Lid press, Extra press, Can line |
| metal | Mechanical feed | Folding brake, Riveting bench, Stamping shop, Welding shop, Lathe shop, Rolling mill, Steel fabrication, Forming and cutting line |
| industry | Belt drive | Paint shop, Injection moulding, Electrical assembly, Circuit board plant, Metrology lab, Sensor shop, Reprocessing, Engine shop, Vulcanising press, CNC mill, Wheel mill, Mirror coating, Body shop, Wing assembly, Shipbuilding hall, Pick-and-place machine, Battery plant, Glass furnace, 3D printers, Solar cell line, Assembly bench, Electronics test bench, Vehicle assembly, Aircraft hangar, Shipyard |
| wood | Manual stop | Board edger, Bundling station, Frame saw, Planer, Paper machine, Timber line, Furniture bench, Paper and print line |
| textile | Manual feed | Cloth inspection, Fabric winder, Loom, Sewing machine, Dye works, Textile line |
| bench | Manual packing | Packing table |

## Hardware by family

Each row requires the preceding stage on that machine. Prices and downtime apply to one installation at normal speed. The rate and wear factors replace the previous values and refer to the original machine at equal settings. At stage 6 a press completes 190% of its original cycles per unit of time and loses 75% as much condition per stroke. Packing tables have no wear counter.

| Family and stage | Installed part | Required project IDs | Cost (M) | Downtime (s) | Cycle rate | Wear per stroke |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| press 2 | Improved drive | 1 | 24 | 6 | 115% | 96% |
| press 3 | Automatic feed | 9 | 55 | 9 | 130% | 92% |
| press 4 | Hydraulic drive | 72 | 105 | 12 | 150% | 90% |
| press 5 | Electronic control | 5 | 190 | 15 | 165% | 80% |
| press 6 | Robotic handling | 16 + 56 | 340 | 20 | 190% | 75% |
| metal 2 | Improved drive | 25 | 24 | 6 | 115% | 96% |
| metal 3 | Automatic feed | 9 | 55 | 9 | 130% | 92% |
| metal 4 | Hydraulic drive | 72 | 105 | 12 | 150% | 90% |
| metal 5 | Electronic control | 5 | 190 | 15 | 165% | 80% |
| metal 6 | Robotic handling | 16 + 56 | 340 | 20 | 190% | 75% |
| industry 2 | Improved drive | 4 | 24 | 6 | 115% | 96% |
| industry 3 | Automatic feed | 9 | 55 | 9 | 130% | 92% |
| industry 4 | Hydraulic drive | 72 | 105 | 12 | 150% | 90% |
| industry 5 | Electronic control | 5 | 190 | 15 | 165% | 80% |
| industry 6 | Robotic handling | 16 + 56 | 340 | 20 | 190% | 75% |
| wood 2 | Precision guide | 20 | 24 | 6 | 115% | 90% |
| wood 3 | Automatic feed | 9 | 55 | 9 | 130% | 92% |
| wood 4 | CNC stop | 51 | 145 | 14 | 165% | 78% |
| textile 2 | Fabric tensioner | 27 | 24 | 6 | 115% | 92% |
| textile 3 | Automatic feed | 9 | 55 | 9 | 130% | 92% |
| textile 4 | Thread sensor | 5 | 128 | 12 | 155% | 72% |
| bench 2 | Roller feed | 9 | 32 | 6 | 115% | — |
| bench 3 | Checkweigher | 13 | 70 | 8 | 132% | — |
| bench 4 | Robotic handling | 16 + 56 | 340 | 20 | 190% | — |

Faster feeding on wood equipment increases wear slightly from stage 2 to stage 3. Textile equipment, including the sewing machine, gets fabric tension control, automatic feed and a thread sensor. The extra speed affects only the upgraded tool. A missing input, slower partner or blocked dispatch can leave shipments unchanged.

## Project index

These are direct requirements using the research IDs in [technology.js](../game/technology.js). Follow the lab's prerequisite path to fund a project early, or wait for the public year. A plus sign in the hardware table requires both projects. Industrial robots become public in 1996, while the separate Robotics requirement becomes public in 2017. Knowledge alone never installs a part.

| Project ID | Research | Public year | Eligible families and stages |
| ---: | --- | ---: | --- |
| 1 | Bending & joining | 1955 | press 2 |
| 4 | Electrical assembly | 1970 | industry 2 |
| 5 | Electronics | 1985 | press 5, metal 5, industry 5, textile 4 |
| 9 | Roller conveyors | 1957 | press 3, metal 3, industry 3, wood 3, textile 3, bench 2 |
| 13 | Test bench | 1981 | bench 3 |
| 16 | Robotics | 2017 | press 6, metal 6, industry 6, bench 4 |
| 20 | Wooden chairs | 1955 | wood 2 |
| 25 | Steel beams | 1956 | metal 2 |
| 27 | Shirts | 1956 | textile 2 |
| 51 | CNC mills | 1987 | wood 4 |
| 56 | Industrial robots | 1996 | press 6, metal 6, industry 6, bench 4 |
| 72 | Hydraulics | 1963 | press 4, metal 4, industry 4 |

## Verification

Run `node --test tests/retrofit-coverage.test.cjs`. The test checks the tables against [retrofit.js](../game/retrofit.js), the building catalogue and the English labels. It follows each research path, orders successive stages and compares production and wear with the original equipment. These controlled checks supply materials and staff and isolate individual cycles. They do not measure campaign profitability.
