# Design reference

Export every board of the redesign canvas here as a PNG, 1440 px wide, named after the board
(`Home.png`, `Job-search.png`, `Vacancy.png`, ...). The autonomous redesign compares each built page
against its image, so `run.py redesign` refuses to start while this folder has no PNG.

The canvas is private, so an unattended run cannot capture it. Export once by hand, or in an
interactive session, and commit the images.

The canvas has no mobile boards. 390 px and 768 px are checked against rules (no sideways scroll,
44 px touch targets), not against pictures.
