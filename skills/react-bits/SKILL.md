---
name: React Bits
license: MIT + Commons Clause
description: Reuse React Bits animated components, backgrounds, text animations and micro-interactions in React apps — 240 components across Animations, Backgrounds, Components, Micro and TextAnimations, installed with the shadcn CLI (@react-bits/<Name>-TS-TW) or copied from the bundled sources. Use when a project wants a React Bits effect (SplitText, BlurText, LightTunnel, Prism, Magnet, CountUp, TiltedCard), its install command, props, or source files to copy or port.
---

# React Bits

David Haz's open-source collection of animated React components at
[reactbits.dev](https://reactbits.dev). This skill carries the component
sources (JS + CSS flavor) copied from `DavidHDev/react-bits` @ `957dd1c`,
so any component can be copied into a React project without a network fetch.

## Files

- `references/src/content/<Category>/<Component>/` — upstream sources:
  240 components, 466 files (`.jsx` / `.css`) across Animations (39),
  Backgrounds (69), Components (48), Micro (51) and TextAnimations (33).
- `references/catalog.md` — every component with its files, by category.
- `LICENSE.md` — MIT + Commons Clause (see License below).

Demo-site assets (`public/`, ~466 MB upstream) are intentionally not copied;
only the component sources are included.

## Install in a React app

With the shadcn CLI — the suffix picks the flavor, `JS` or `TS`, then `CSS`
or `TW` (Tailwind):

```bash
npx shadcn@latest add @react-bits/SplitText-TS-TW
# flavors: -JS-CSS, -JS-TW, -TS-CSS, -TS-TW
```

Or with jsrepo:

```bash
npx jsrepo@latest add https://reactbits.dev/r/SplitText-TS-TW
```

For agent/MCP setups, register the registry in `components.json`:
`"@react-bits": "https://reactbits.dev/r/{name}.json"`.

## Copy by hand / port

1. Find the component in `references/catalog.md`.
2. Copy its folder from `references/src/content/<Category>/<Component>/`
   (the bundled copy is the JS + CSS flavor) into the project, or install
   the TS/TW flavor with the CLI above.
3. Import the component (and its `.css` for the CSS flavor) and pass props —
   defaults and prop names are at the top of each source file.

## Vanilla / no-build projects

Components are React; static sites cannot use them directly. The LightTunnel
and Prism backdrops already have dependency-free vanilla ports in this book —
use the `light-tunnel` and `prism` skills for those. Any other component
needs React or a manual port.

## License

MIT + Commons Clause v1.0 (© David Haz, see `LICENSE.md`): free to use in
personal and commercial applications — including paid products — so long as
the components themselves are not sold, sublicensed or redistributed (alone,
in a bundle, or as a ported version). Keep the copyright and permission
notice in copies. What you build with the components is yours.

## Credits

David Haz — [reactbits.dev](https://reactbits.dev) ·
`github.com/DavidHDev/react-bits` @ `957dd1c`.
