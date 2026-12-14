# Machine bodies and retrofit hardware

The catalogue in [retrofit.js](../game/retrofit.js) determines which parts can be fitted. [The renderer](../game/sprites/retrofit.js) reads that same path and the dates saved on the physical machine. It places each component in the coordinate system of its original casting. A change of orders may change the workpiece or die, while the assembly and its serial stay with the asset.

![Six stages on one can press](../art/03-spiel/ausbau-press.webp)

The maintenance overlay shows a [microscope](../art/03-spiel/ausbau-touch-research.webp) if the next part needs research. A [12 M balance](../art/03-spiel/ausbau-touch-short.webp) and a [200 M balance](../art/03-spiel/ausbau-touch.webp) give the same blue double chevron. The heading records the current installation even while the next part is being fitted.

## Bodies and sockets

| Physical asset | Base drawing | Local mounting points |
| --- | --- | --- |
| Original can presses and auxiliary press | `drawPress`, with cast arch, die and crank | `dieMounts` puts the drive on the crown, feed and arm on the right, controls on the upright and screen on the operator edge. |
| Founding brake and riveter | `drawFinishing` uses `sheetBrake` or `rivetingBench` | `shopMounts` leaves the outfeed row and the current buffer visible. |
| Founding edger and binder | `boardEdger` or `boardBinder` | `sawMounts` lowers the guide and narrows the feed under the blade. |
| Founding cloth inspection and winding | `clothFrame` | `shopMounts` places the dancer at the cloth edge. |
| Packing, including relief and line tables | `drawTable` with its original trestles | `packingMounts` puts the arm and rollers on the left and scale on the right. The underside stays open. |
| Two-post press cell | `twinDie` | `cellMounts` moves the input and screen forward to the second row. Both stations use one assembly. |
| Wood, furniture and paper cells | `boardEdger`, `cabinetJig`, `rollerStation` | `sawMounts` keeps the clamp, spindle and output clear. |
| Metal, electronics, assembly and textile cells | `straighteningBench`, `testingStation`, `fittingJig`, `weavingStation` | `shopMounts` follows the two-by-one cabinet. |
| Vehicle, aircraft and ship assembly | `assemblyHall` | `hallMounts` puts the ram on the truss, handling at the near end and the panel on the rail. |
| Component workshops | `industryStations` selects the original tool and colour | `sawMounts` for saws, planers and pulp rollers. All other tools use `shopMounts`. |

Coordinates are in floor units from the rear corner, ordered x, y, height. A turn interchanges both floor axes through the same horizontal reflection as the body. The press reflects the roller bed, arm and guard a second time to send stock towards its die. The other arms reach along local x. Two rigid links solve for the elbow while lifting the wrist clear on the return stroke. Reservoir fittings, flexible hose ends and the gauge share the ram origin. The rear transmission is painted before the frame. The tool, front parts and safety glass follow in that order. Each mechanic gets a reachable spot from the construction team's shared reservation set.

## What changes at each installation

| Catalogue ID | Hardware added | Earlier hardware |
| --- | --- | --- |
| `base` | Original body with its build-period fittings | The can press carries a belt, pulley and flywheel. |
| `drive` | Finned motor, turning shaft and formed belt cover | Covers the exposed belt on the can press. |
| `guide` | Graduated fence, lead screw and handwheel | Keeps the cutting or binding head. |
| `tension` | Twin spools, porcelain eyes and moving dancer | Keeps the original fabric path. |
| `rollers`, `roller` | Infeed rails, rotating cylinders and a moving strip or fabric | Retains the installed guide, drive or tensioner. |
| `ram` | Hydraulic cylinder, reservoir, hoses and pressure gauge | Removes the drive motor, original can-press belt, guard and flywheel. Keeps the rollers. |
| `control`, `cnc`, `sensor` | Cabinet, indicators and readout, plus a thread detector on textiles | Keeps the mechanical assembly. New housings integrate the display while old frames carry external cables. |
| `scale` | Scale pan, bent support and digital readout | Keeps the packing feed. |
| `robot` | Articulated arm with gripper, cable and transparent safety screen | Keeps the feed and controls. |

The frame follows `age`. Each addition follows its own installation month. The old, intermediate and modern designs use the existing workshop era boundaries of 1970, 1985 and 2005. Close views use the exact tool phase. Distant views reuse a stationary assembly keyed by sockets, family, installed eras and enclosure. The drawing cache, mechanic and completion effects live outside the save.

## Reproducing the visual checks

Run `node tools/pack.mjs`, then `python tests/retrofit-art.py --capture --all`. Chromium writes the comparison sheets and workshop photographs to `dist/retrofit-art/`. The suite also runs the canvas and fitting checks in Firefox and WebKit.

- `press.png` compares stages I–VI on the same casting with all markers hidden.
- `history.png` compares a 1950 frame retrofitted in 2020 with a new 2020 casting. It includes a stopped arm, both saw orientations, textile machinery, a packing bench, two finishing cells and a large assembly bed.
- `cans-*`, `timber-*` and `busy-*` follow the original press, edger and a second-line factory before work, during installation, at handover and afterwards. The busy sequence uses reduced motion.
- `blueprint.png`, `floor-1024.png` and `floor-390.png` check the relocation outline and smaller views.

The comparison plates use fixed poses and installation dates. The workshop sequences grant the required technology, fund the company and use the real order and installation functions. They isolate visual and payment behaviour from research timing and campaign balance.
