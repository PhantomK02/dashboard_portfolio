# Google Flow Production Pack — CASE Promo Video

Guía completa de contexto, activos ("Ingredients") y prompts listos para pegar en **Google Flow** (Veo) para producir la versión cinematográfica de alto impacto de **CASE**, integrando la animación del flujo arquitectónico agéntico y eliminando el *AI slop*.

---

## 1. Activos ("Ingredients") para subir a Google Flow

Sube estos archivos al proyecto de Google Flow antes de generar las escenas:

1. **Núcleo TARS Chromium (Start Frame / End Frame / Ingredient)**:
   `C:\Users\adria\Desktop\proyectos\tars-hud-promo\demo\assets\chromium-core.jpg`
2. **Estética Editorial Clara en Cromo y Cristal (Style / Backdrop Ingredient)**:
   `C:\Users\adria\Desktop\proyectos\tars-hud-promo\demo\assets\chrome-editorial-bg.jpg`
3. **Vídeo base con la historia, textos legibles y chats reales (para intercalar en montaje)**:
   `C:\Users\adria\Desktop\proyectos\tars-hud-promo\demo\montaje-case\case-anuncio.mp4`
4. **Pista musical a 120 BPM (para cortar al ritmo en el editor / Flow)**:
   `C:\Users\adria\Desktop\proyectos\tars-hud-promo\demo\montaje-case\case-musica.mp3`

---

## 2. Reglas de oro para eliminar el AI Slop en Google Flow

- **Cero texto largo generado por IA**: nunca pidas a Veo que escriba frases o chats completos (deforma letras y canta al instante a IA). Genera en Flow **motion graphics 3D tangibles, transiciones de cámara y el diagrama arquitectónico vivo**, y mantén los chats legibles y titulares nítidos desde `case-demo.html` / `case-anuncio.mp4` o texto vectorial encima.
- **Usa *Frames to Video* (Start/End Frame)** con `chromium-core.jpg` en la apertura y el cierre para que el núcleo no mute de forma ni pierda coherencia.
- **Prompts en inglés**: Google Flow / Veo interpreta con mucha mayor precisión la terminología de dirección de fotografía, lentes, materiales y físicas en inglés.
- **Materiales físicos reales, nunca "hologramas azul neón"**: describimos titanio cepillado, cristal esmerilado, cromo líquido, luz de estudio tipo Apple / Teenage Engineering / Linear y profundidad de campo real (lente anamórfica o macro 85mm).

---

## 3. Biblia de estilo (Contexto general del proyecto en Flow)

> **Visual Style Bible (copiar como contexto base si Flow te pide descripción del proyecto):**
> High-end minimalist product launch commercial in the style of Apple Hardware, Linear, and Superside motion design. Tangible physical materials only: brushed anodized titanium, mirror-polished liquid chrome, thick frosted optical glass blocks, and precision matte obsidian surfaces (#050A0D) alternating with clean architectural off-white studio lighting (#EEF2F6). Accent palette strictly limited to electric lime (#D8FF7A), crisp teal (#3FD9C9), and alert coral (#FF5E5B). Real cinema camera physics: smooth motorized dolly, macro rack focus, shallow depth of field, crisp studio softbox reflections. Strictly NO generic sci-fi holograms, NO glowing neon brains, NO floating cybernetic particle soup, NO garbled UI text, NO morphing letters.

---

## 4. Prompts escena por escena (listos para copiar y pegar)

### Escena 1 — Apertura: Macro Dive dentro del núcleo Chromium de TARS (3–4 s)
- **Modo en Flow**: *Frames to Video* → **Start Frame**: `chromium-core.jpg`
- **Prompt**:
```text
Ultra-photorealistic 3D product film macro shot starting on the exact brushed-titanium and mirror-chrome gimbal core. The precision-machined concentric metallic rings smoothly counter-rotate with subtle mechanical weight and crisp studio specular highlights reflecting teal (#3FD9C9) and electric lime (#D8FF7A). After 1.5 seconds, the cinema camera accelerates into a seamless, confident macro dolly-in directly through the gap of the rotating chrome rings straight into the mirror-polished liquid-chrome center sphere, transitioning into a clean luminous white-and-lime optical bloom. Shot on 85mm macro cinema lens, shallow depth of field, zero text, zero HUD overlays, zero generic sci-fi particles, Apple hardware commercial quality.
```

---

### Escena 2 — HERO: Animación del Flujo Arquitectónico Agéntico (5–6 s)
*(El diagrama vivo en 3D que explica cómo colaboran los agentes de CASE sin una sola palabra borrosa)*
- **Modo en Flow**: *Text to Video* o *Ingredients to Video* (añadiendo `chrome-editorial-bg.jpg` como referencia de material)
- **Prompt**:
```text
High-end 3D isometric motion-graphics architectural flow diagram on a clean bright architectural off-white studio surface (#EEF2F6), inspired by Linear and Apple keynote motion design. Precision-machined translucent frosted-glass modules and brushed-chrome nodes are connected by recessed glass channels like an ultra-clean physical circuit board. A bright electric-lime (#D8FF7A) energy pulse enters the central glass prism (orchestrator) and splits cleanly along sculpted curved chrome rails to sequential physical stations: first a cluster of translucent research plates lighting up in teal (#3FD9C9); next a sharp coral-red (#FF5E5B) optical ring strikes the prism to stress-test it, causing the module to lock and reinforce with an emerald-green (#34D399) crystal shield; then the pulse flows forward through three precision mechanical glass blocks snapping into alignment in sequence, scanned from above by a gliding brushed-chrome optical lens. The camera glides smoothly along the physical flow in one continuous dynamic tracking shot with subtle tilt, crisp softbox reflections, and natural studio shadows. Ultra-tangible physical motion design, zero text, zero letters, zero neon cyber clichés, zero AI artifacts.
```

---

### Escena 3 — Metáfora visual del Refutador: Prueba de estrés en cromo y cristal (2–3 s)
- **Modo en Flow**: *Text to Video*
- **Prompt**:
```text
Dramatic high-contrast macro studio shot on deep matte obsidian (#050A0D). A sleek floating frosted-glass architectural block glows softly in teal (#3FD9C9). Suddenly, a razor-sharp coral-red (#FF5E5B) optical laser line slices across the glass block to stress-test it; the camera executes a micro-whip push-in as a tiny amber fracture appears, then liquid chrome and emerald-green (#34D399) light instantly flow along the seam, sealing and reinforcing the block into an indestructible beveled chrome-and-glass cube. Tactile physical refraction, crisp specular highlights, motorized cinema camera, zero text, zero particles, zero sci-fi slop.
```

---

### Escena 4 — Zoom-out a escala: La Carpeta CASE organizando todo (3–4 s)
- **Modo en Flow**: *Ingredients to Video* (usando `chrome-editorial-bg.jpg`)
- **Prompt**:
```text
Tactile 3D motion-graphics crane pull-back shot on a bright warm off-white architectural studio surface (#EEF2F6). Starts tight macro on a single beveled frosted-glass and brushed-chrome tile glowing with an electric-lime (#D8FF7A) accent edge. The camera pulls back rapidly and smoothly with crisp easing to reveal twelve precision-machined modular glass-and-chrome blocks sliding magnetically into a clean symmetrical 4x3 architectural grid vault, locking into place with subtle synchronized light pulses in teal and lime. Overhead studio softbox lighting, crisp soft shadows, Apple and Superside commercial aesthetic, zero text, zero letters, clean geometric perfection.
```

---

### Escena 5 — Cierre: Pull-back al núcleo Chromium de TARS (3 s)
- **Modo en Flow**: *Frames to Video* → **End Frame**: `chromium-core.jpg`
- **Prompt**:
```text
Reverse macro dolly pull-back emerging smoothly from a bright luminous teal (#3FD9C9) and electric-lime (#D8FF7A) optical core into a deep matte obsidian studio (#050A0D). As the camera pulls back with silky deceleration, precision-machined brushed-titanium and mirror-chrome gimbal rings gently settle into calm, balanced counter-rotation around the mirror-polished center sphere, holding a clean centered hero composition with generous breathing room for a logo lockup. 85mm cinema lens, subtle studio rim light, zero text, zero particles.
```

---

## 5. Escaleta ajustada a **30 segundos máximo** (60 beats a 120 BPM)

1. Genera las 5 escenas en **Google Flow** (clips cortos de 3–6 s para recortar solo lo más potente).
2. Montaje exacto en **30.0 s**:
   - **0:00–0:03 (3 s)** → **Escena 1 de Flow** (Dive al núcleo Chromium) + titular nítido *«¿Tus proyectos con IA acaban en chats sueltos?»* → corte a **`CASE`**.
   - **0:03–0:09 (6 s)** → **Escena 2 de Flow** (**Flujo arquitectónico agéntico 3D**) con etiquetas limpias encima (`PM → Investigador → Refutador → Dev → Revisor → Git`).
   - **0:09–0:14 (5 s)** → **Chat real legible** de `case-anuncio.mp4` (`0:08–0:13`, el PM creando `SHOP-012` con cursores en vivo).
   - **0:14–0:18 (4 s)** → **Escena 3 de Flow** (1.5 s impacto visual del Refutador) → corte seco al plano del Refutador de `case-anuncio.mp4` (`0:16–0:18.5`).
   - **0:18–0:22 (4 s)** → **Cinta de flujo** de `case-anuncio.mp4` (`0:20–0:24`, `CONSTRUYE → REVISA → ENTREGA`).
   - **0:22–0:25 (3 s)** → **Escena 4 de Flow** (Zoom-out a escala de la Carpeta CASE) con overlay limpio de la carpeta.
   - **0:25–0:27 (2 s)** → **Tipografía cinética** (*Añade orden · criterio · velocidad con CASE*).
   - **0:27–0:30 (3 s)** → **Escena 5 de Flow** (pull-back al núcleo Chromium) + lockup final **`CASE`** · *Tu equipo de agentes de IA, en orden.*
3. Pista de audio: corta [case-musica.mp3](file:///C:/Users/adria/Desktop/proyectos/tars-hud-promo/demo/montaje-case/case-musica.mp3) a 30.0 s (60 beats a 120 BPM) o genera una versión exacta de 30 s.

---

## 6. Modo 100 % Google Flow (6 clips × 5 s = 30 s, sin HTML ni texto mecánico)

Si quieres generar **el vídeo entero dentro de Google Flow** (usando el **Scene Builder / Escenas** para pegar los 6 clips y eliminar por completo el aspecto mecánico de las animaciones por código), el truco anti-*AI slop* es usar **solo palabras cortas y potentes (1–4 palabras por plano)** para que Veo clave la tipografía con rebote orgánico sin deformar letras.

### Clip 1 (0:00–0:05) — Núcleo Chromium → Zoom-in → `CASE`
- **Adjuntar**: `chromium-core.jpg` (*Start Frame*)
```text
Ultra-photorealistic 3D hardware commercial shot starting on the exact brushed-titanium and mirror-chrome gimbal core. The metallic rings smoothly counter-rotate with crisp teal (#3FD9C9) and electric-lime (#D8FF7A) reflections. After 1.5 seconds, the camera performs a silky, fast macro dolly-in straight through the rings into the liquid-chrome center sphere, blooming cleanly into a deep obsidian studio where huge sculpted liquid-chrome 3D letters "CASE" snap into frame with organic elastic physics and soft volumetric rim light. 85mm cinema lens, Apple commercial polish, crisp typography, zero artifacts.
```

### Clip 2 (0:05–0:10) — Equipo de 12 agentes (Marquesina 3D física)
- **Adjuntar**: `chrome-editorial-bg.jpg` (*Ingredient*)
```text
Dynamic 3D motion-graphics commercial shot on a deep matte obsidian background (#050A0D). Three angled rows of tactile physical pills made of brushed chrome, matte obsidian, and glowing electric-lime (#D8FF7A) glide smoothly in opposite directions with real shallow depth of field and soft specular highlights. Short crisp bold labels appear cleanly on the foreground pills: "PM", "RESEARCH", "REFUTER", "DEV", "REVIEW", "GIT". Camera sweeps smoothly across the tilted 3D plane with energetic editorial rhythm, Superside and Linear launch film quality, razor-sharp edges, zero garbled text.
```

### Clip 3 (0:10–0:15) — Flujo Arquitectónico Agéntico en 3D (HERO)
- **Adjuntar**: `chrome-editorial-bg.jpg` (*Ingredient*)
```text
High-end 3D isometric motion-graphics architectural flow diagram on a bright warm off-white studio surface (#EEF2F6), inspired by Apple keynote and Linear motion design. Translucent frosted-glass modules and brushed-chrome nodes are connected by recessed glass channels like an ultra-clean physical circuit board. An electric-lime (#D8FF7A) energy pulse enters the central glass prism and travels rapidly along curved chrome rails, lighting up sequential glass stations in teal (#3FD9C9), emerald (#34D399), and chrome while a sleek cursor clicks a floating lime button. Smooth continuous tracking camera glide, crisp softbox shadows, ultra-tangible materials, zero cluttered text.
```

### Clip 4 (0:15–0:20) — El Refutador (Prueba de estrés en cromo y cristal)
- **Adjuntar**: ninguna imagen
```text
Dramatic high-contrast macro product shot on deep matte obsidian (#050A0D). A glowing teal frosted-glass cube floats in mid-air. Suddenly a razor-sharp coral-red (#FF5E5B) optical beam slices across it to stress-test the structure; the camera does a snappy micro push-in as a tiny crack flashes, then liquid chrome and emerald-green (#34D399) light surge through the seam, instantly fusing and reinforcing the cube into an indestructible polished chrome-and-glass monolith. Ultra-crisp physical refraction, cinema camera inertia, zero sci-fi clichés, zero text.
```

### Clip 5 (0:20–0:25) — Zoom-out a escala: La Carpeta CASE
- **Adjuntar**: `chrome-editorial-bg.jpg` (*Ingredient*)
```text
Tactile 3D crane pull-back shot on a bright off-white architectural surface (#EEF2F6). Starts tight macro on a single beveled frosted-glass and brushed-chrome tile with an electric-lime edge. The camera pulls back rapidly with silky deceleration to reveal twelve modular glass-and-chrome blocks sliding magnetically into a perfectly organized 4x3 architectural vault, locking into place with crisp synchronized teal and lime light pulses. Overhead softbox studio lighting, tangible shadows, Superside commercial energy, zero garbled text.
```

### Clip 6 (0:25–0:30) — Tipografía cinética con rebote real + Cierre `CASE`
- **Adjuntar**: `chromium-core.jpg` (*End Frame*)
```text
High-energy modern kinetic typography sequence on a vibrant electric-lime (#D8FF7A) studio background. Bold matte-black sans-serif words pop, squash, and bounce organically on a snappy 120 BPM beat with fluid After Effects motion blur: "ORDEN" bounces in, swiftly morphs with a crisp whip-pan into "CRITERIO", then snaps into "VELOCIDAD". On the final beat, a sleek dark obsidian wipe reveals the exact brushed-titanium TARS Chromium Core gently rotating in the center with clean metallic white-to-lime letters "CASE" settling smoothly over it. Razor-sharp lettering, fluid editorial motion design, zero AI slop.
```

