# Captured homepage animation

Source: `replica/public/_astro/`, captured from https://developers.openai.com/.
The title outline drawing, hover animation, synchronized entrance, character
expressions, pointer tracking, mode cycling, and reduced-motion behavior use the
original captured components and stylesheet. Eye assets are copied unchanged to
`docs/public/images/devday/`.

The two React bridges share the host application's React dispatcher. The unused
preload helper is replaced by a local dynamic-import bridge. Title text and its
color range are adapted to Elexvx; desktop type keeps the reference's visual
height rather than stretching the shorter copy to the full column width.
Its outline font is a static weight-500 WOFF subset of the
existing licensed Source Han Sans font (`docs/public/fonts/LICENSE.txt`).

The original capture and desktop archive remain unchanged.

Current Elexvx title: `../SignalHeroTitle.tsx` replaces the captured title drawing with independent letter hover signals. The captured title file is retained for reference; only the character and entrance coordinator are used by the current homepage.
