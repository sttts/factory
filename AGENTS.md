# Documentation

- Write all project documentation in English.

# Graphics in Factory

- Never use blocky graphics, even as placeholders. Give every vehicle, machine and other game object a distinctive silhouette, recognizable materials and carefully drawn details in the illustrated retro style. In construction mode, draw the wireframe around the actual object.
- The three isometric axes are 120° apart. Use the projection in `game/draw.js` for positions, movement, contact points and shadows. On straight roads, the line between the wheel hubs and the direction of travel must run parallel to the edge of the road at ±30°.
- Test vehicle changes in the running game in both directions, around corners and at different zoom levels. Test freight vehicles both loaded and empty. The reference artwork is in `game/sprites/` and the browser test is in `tests/freight.py`.
