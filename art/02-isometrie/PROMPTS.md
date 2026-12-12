# Dosenfabrik · Isometrische Stilvorlagen

[Vergleich im Browser](../01-dosenfabrik/index.html) · [Spielkonzept](../../CONCEPT.md) · [Erste Stilrunde](../01-dosenfabrik/PROMPTS.md)

Die [Konstruktionszeichnung](grundraster.png) entstand aus dem [Projektionsmodell](grundraster.mjs). Eingaben für das integrierte Bildwerkzeug Imagegen waren zuerst die Konstruktion und dann die vom Nutzer als Referenz zurückgegebene [Tusche-Übersicht](../01-dosenfabrik/b-tusche-weit.png). Jede Bearbeitung nutzt den gemeinsamen Prompt und genau einen Zusatz. Die PNGs dienen der Stilfindung.

## Gemeinsamer Prompt

```text
Use case: style-transfer. This is a strict reskin of image 1, an orthographic production-game layout. Image 1 is the locked source drawing, trace it. Image 2 is ONLY the artistic brushwork, color, character design and GUI reference. Do NOT copy the camera or layout of image 2!
Maintain the EXACT geometry of image 1. Retain all the 30 degree edge slopes, precise AXONOMETRIC PARALLEL 120° isometry, locked high viewpoint from the front corner, the exact grid, tile count, layout and framing. Ground lines go up-right 30 degrees or down-right 30 degrees. Pin the back CORNER of the two perpendicular brick walls at x50%, y7%. Left wing tip x25% y33%. Right wing tip x82% y40%. Keep both parallel diagonal asphalt streets meeting as a V in the foreground. Square plot is built on a visible underlying diamond grid. Do not swivel or lower this camera! No vanishing points, sky, horizon, or perspective. This is by far the most important thing. Full bleed landscape 16:9.
Now hand-ink and color the surfaces of image 1 with ALL the warmth, beauty, high detail and delightful European comic strip style of image 2: lively, skilled fine dark ink contour lines, painterly small details, charming faces, bright planes of color with cool cel-shaded cast shadows and warm golden sunlight. An original 1950s German cookie tin factory, with the fine visual storytelling, bright sunny autumn foliage, greenery, industrial brick, cheerful turquoise, tomato red and signal yellow of reference 2. Crisp, intricate and authored, absolutely NO blocky voxels or primitive shapes from image 1 in the finished art. Preserve the very deliberate modular tile-based look. High resolution, appealing tiny details worth zooming into.
Reskin features of image 1 IN PLACE: turn the plain red walls into weathered brick, tall blue industrial mullioned windows, a clock, hanging green lamps, silver ventilation ducts. Two green stamping presses on left become beautifully curved cast-iron machines with round gold flywheels, yellow guards and actual workers at their controls. Little stacks of round metal tin lids. At the narrow central door in the partition two workers chatting block a worker with a cart. Elevated glass office center-right with stairs, brass lamp, visible cheerful boss wearing suit and a safe. Right side two oak packing benches, workers packing bright round red floral cookie tins and tin-filled shelves. The driver in a yellow forklift and a red round-nosed 1950s truck are on the paved apron at bottom left exactly as placed in image 1. Keep people small as in image 1, about 7 percent of canvas height, distinguishable tiny adults in period overalls, one woman with red headscarf, a worker smoking. Lively, amusing and busy. Embellish the surround of the exact layout with a rail fence, autumnal yellow trees, a garden bench, crates, small flowerbeds, a classic 1950s car and cyclist on the road, lush grass on the spare lot and a shed in back. Important: retain the legible geometric grid and isometry throughout.
```

## [01-linien](01-linien.png)

```text
A clear tile grid as in image 1: the floor is entirely constructed from equal, easily countable cream concrete square slabs with fine but very distinct blue-grey grout lines. Yard slabs and grass tile boundaries follow it.
Final overlay: include ONLY the same slim ivory illustrated toolbar as reference 2 pinned to the very top of the frame (not exceeding 6% height), icons with the German text "BAUEN", "BELEGSCHAFT", "MARKT", "BANK", "ZEITUNG", speed controls, "Nov 1950", "1.240 M" shown once. Small cream and turquoise floating panel bottom right titled "Presse 1" with "Zustand 38 %" and "Wartung". No other text.
```

## [02-kacheln](02-kacheln.png)

```text
This one is the clean in-game MAP ART ONLY. NO toolbar, NO UI, NO text. Keep the high isometric viewpoint, framing and 120 degree corners of image 1 EXACTLY. Make the TILE logic particularly crisp and prominent. Visible modular diamond tiles everywhere. Each floor cell about 5% of frame width. Carefully hand-drawn textures and real material seams rather than lines over objects. Big warm pale checkerboard concrete squares with contrasting outlines, lightly alternating between warm ivory and pale cool grey. Segmented yellow-and-white markings for walking paths along whole tiles; hazard edging defines rectangular machine footprints. Yard and road obey the same tile geometry. Lush alternating green grass tiles with fine grass strokes, tiny flowers and individual autumn trees also planted on the tile grid. As lovingly detailed as image 2, finely inked vintage comic style, no loss of charm. Use tiny busy workers to make the factory feel alive. No raster lines over any upright object.
```
