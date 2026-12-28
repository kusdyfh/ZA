# ADR 0031: The 3D Doll on the Homepage

**Status**: Accepted
**Extends**: [ADR 0029](0029-za-identity-system-rollout.md). Replaces its
three painted looks of one girl in the homepage's first screen.

## Context

The client had a 3D model of the ZA doll made and asked for it in place of the
three painted characters that took turns in the first screen. The model is a
3.3 MB GLB with 134,590 triangles and no animation. The site had no 3D library.

## Decision

### 1. A viewer of our own

`components/brand/doll-3d` draws her with plain WebGL 2: one mesh, one light,
and the shadow she throws on herself. It needs one file format, one material
kind and no scene, so a general 3D library would be mostly unused weight. It
draws only while she turns.

### 2. A packed copy of the model

`node scripts/pack-doll.mjs` (in `apps/storefront`) turns `za-doll.glb` into
`za-doll.bin.gz`, about 760 KB, with every triangle kept. Run it again after
the model changes. A test compares the two files.

### 3. A still picture first

`za-doll-still.webp` shows at once and is replaced by the live drawing without
a visible change. It was taken with the same viewer, facing the visitor, on a
clear background, in the frame's own shape (199 by 300). Take it again when the
model, the light or the framing in `viewer.ts` changes.

The model is asked for only after the page has loaded. The picture stays for
visitors who save data, without WebGL 2, or when the download fails.

### 4. How she turns

- A sideways drag anywhere in the first screen turns her; an up-and-down one
  scrolls the page.
- After a flick she glides, waits, and faces the visitor again.
- She looks around once when she is ready, which shows she can be turned.
- With reduced motion she moves only under the finger.

## Consequences

- `za-doll.glb`, `za-doll.usdz` and `za-doll-views.png` are served from
  `/brand/za-doll/` for other uses; the site itself doesn't load them.
- The turning is decoration: nothing on the page depends on it, so it has no
  keyboard control.
