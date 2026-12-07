# Designs

Exported design screens (Google Stitch), one folder per spec: `docs/designs/NNN-<slug>/`. See D-35.

Each folder has a `README.md` with:

- the Stitch project and export date;
- a table mapping each screen file to its requirement IDs (`FR-*`, `BR-*`);
- responsive variants, kept in the same folder.

Exports are optimised images or static HTML. The `designer` agent reads these folders and returns a HEROUI mapping checklist; it does not change product code.
