# Photo 51, recreated

A virtual recreation of Photo 51, the X-ray photograph of B-form DNA taken in May 1952 by Raymond Gosling, working with Rosalind Franklin at King's College London. A DNA fibre stands in a model of the Philips micro-camera that took the original, and the photograph is calculated from the positions of DNA's atoms.

**Open it:** https://kyledent.github.io/photo-51/

## What you can do

- Turn the micro-camera in 3D and cut its body open, or swap it for [Bernal's larger 1928 camera](https://github.com/kyledent/bernal-xray-camera).
- Expose a film for 62 hours (about seven seconds here) and develop it.
- Measure the 3.4 Å step between base pairs from the heavy arcs.
- Fit a helix to the cross by changing its pitch and radius.
- Remove one strand and watch the missing fourth layer line return.
- Lean the fibre towards the tube, or disorder its molecules.

## What is real and what is assumed

- **Micro-camera body:** scaled from a ruler in published photographs of the original, which survives at King's College London Archives as KDBP 6/4/7. Expect errors of several millimetres. Its hidden parts are guessed.
- **Film distance:** 15 mm, from [Sponsel and Sutton (2026)](https://pmc.ncbi.nlm.nih.gov/articles/PMC13680526). As a check, the [Photo 49 plate](https://wellcomecollection.org/works/qzrpnjsy), taken with the same camera, gives about 14.6 mm if it is a same-size copy on a standard quarter plate.
- **Film opening:** 18 mm across. In Franklin's print of Photo 51, four rows of the pattern all put the film distance at about 1.66 times the radius of the exposed circle. The paper gives roughly 25 mm for the surviving holder, which does not fit the print at 15 mm.
- **Bernal's camera:** a comparison only. Its 90 mm plate distance was chosen to fit his 10 cm plate.
- **Starts from the answer:** the pattern is calculated from a later, refined model of B-DNA. It shows that this structure makes this pattern. It does not derive the structure afresh.
- **Assumed:** copper Kα X-rays, 5° of disorder, thermal motion, background haze and overall darkness.
- **Left out:** interference between neighbouring molecules, and the dry A form of DNA.

## Physics

Layer-line intensities use the helical diffraction theory of Cochran, Crick and Vand, summed over every non-hydrogen atom, with atomic scattering factors and the water each atom displaces. Bases are averaged over a random sequence. The result is spread over the fibre's disorder and projected onto a flat plate through the Ewald construction. The checks compare it with a direct atom-by-atom sum.

## Files

| File | Contents |
|---|---|
| `dna.js` | B-DNA coordinates, helical diffraction, disorder and film geometry |
| `app.js` | The plate, measuring, helix fitting and controls |
| `physics.js`, `instrument.js`, `style.css` | From Bernal's X-ray camera. `instrument.js` gains a fibre specimen |
| `microcam.js` | The 3D model of the Philips micro-camera |
| `tests/` | Physics checks, including a comparison with Franklin's print |

## Run it yourself

```
python -m http.server 8000
```

Run the checks by opening `/tests/`, or with `node tests/check.js`.

## Credits

- Atom positions: Arnott's fibre model of B-DNA, from the `abdna` table in [`fd_helix.c`](https://github.com/Amber-MD/AmberClassic/blob/main/src/nabc/fd_helix.c), copyright 2018 David A. Case. That file doesn't say which paper each table came from. The likely origin is S. Arnott, P. J. Campbell Smith and R. Chandrasekaran in the *Handbook of Biochemistry and Molecular Biology*, 3rd edition, Nucleic Acids volume II (CRC Press, 1976), pp. 411–422.
- The micro-camera and its use: [Sponsel and Sutton, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13680526), and photographs at the [Science History Institute](https://www.sciencehistory.org/about/news/new-research-challenges-misconceptions-about-photo-51/). None of their images are included.
- History: [King's College London](https://www.kcl.ac.uk/the-story-behind-photograph-51), and [Franklin and Gosling, 1953](https://doi.org/10.1107/S0365110X53001939).
- Drawn with [three.js](https://threejs.org).

The original photograph is not included.

Built with [Claude Code](https://claude.com/claude-code).

## Licence

Copyright 2026 Kyle Dent. Licensed under the [Apache License 2.0](LICENSE). The B-DNA coordinates in `dna.js` are the exception: see [third-party notices](THIRD_PARTY_NOTICES.md).
