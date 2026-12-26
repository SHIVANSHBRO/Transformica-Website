# The lifters in AI form scan

`woman.bin` and `man.bin` are two figures made with the open-source
[MakeHuman](https://static.makehumancommunity.org) base mesh, body shapes,
clothes, hair and skins, all released under CC0 (public domain). They aren't
modelled on real people.

Each `.bin` is gzip: a length, a small JSON header (parts, joints), then
vertices, normals, texture positions, bone numbers, bone weights and triangles.
`src/three/lifter.js` reads them and moves the bones.

The shoe pictures (`woman-shoes.webp`, `man-shoes.webp`) are our own: plain,
unbranded trainers painted onto MakeHuman's shoe shapes.
