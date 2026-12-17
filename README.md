# Photo 51, recreated

A virtual recreation of Photo 51, the X-ray photograph of B-form DNA taken in May 1952 by Raymond Gosling, working with Rosalind Franklin at King's College London. A DNA fibre stands in a working copy of [Bernal's 1928 X-ray camera](https://github.com/kyledent/bernal-xray-camera), and the photograph is calculated from the positions of DNA's atoms.

**Open it:** https://kyledent.github.io/photo-51/

## What you can do

- Expose a plate for 62 hours (about seven seconds here) and develop it.
- Measure the 3.4 Å step between base pairs from the heavy arcs.
- Fit a helix to the cross by changing its pitch and radius.
- Remove one strand and watch the missing fourth layer line return.
- Lean the fibre towards the tube, or disorder its molecules.

## What is real and what is assumed

- **Different camera:** Franklin and Gosling did not use Bernal's camera. The dimensions of theirs are unconfirmed here, and the 90 mm plate distance was chosen to fit Bernal's 10 cm plate.
- **Starts from the answer:** the pattern is calculated from a later, refined model of B-DNA. It shows that this structure makes this pattern. It does not derive the structure afresh.
- **Assumed:** 5° of disorder, thermal motion, background haze and overall darkness.
- **Left out:** interference between neighbouring molecules, and the dry A form of DNA.

## Physics

Layer-line intensities use the helical diffraction theory of Cochran, Crick and Vand, summed over every non-hydrogen atom, with atomic scattering factors and the water each atom displaces. Bases are averaged over a random sequence. The result is spread over the fibre's disorder and projected onto a flat plate through the Ewald construction. The checks compare it with a direct atom-by-atom sum.

## Files

| File | Contents |
|---|---|
| `dna.js` | B-DNA coordinates, helical diffraction, disorder and film geometry |
| `app.js` | The plate, measuring, helix fitting and controls |
| `physics.js`, `instrument.js`, `style.css` | From Bernal's X-ray camera. `instrument.js` gains a fibre specimen |
| `tests/` | Physics checks |

## Run it yourself

```
python -m http.server 8000
```

Run the checks by opening `/tests/`, or with `node tests/check.js`.

## Credits

- Atom positions: Arnott's fibre model of B-DNA, from the `abdna` table in [`fd_helix.c`](https://github.com/Amber-MD/AmberClassic/blob/main/src/nabc/fd_helix.c), copyright 2018 David A. Case. That file doesn't say which paper each table came from. The likely origin is S. Arnott, P. J. Campbell Smith and R. Chandrasekaran in the *Handbook of Biochemistry and Molecular Biology*, 3rd edition, Nucleic Acids volume II (CRC Press, 1976), pp. 411–422.
- History: [King's College London](https://www.kcl.ac.uk/the-story-behind-photograph-51), and [Franklin and Gosling, 1953](https://doi.org/10.1107/S0365110X53001939).
- Drawn with [three.js](https://threejs.org).

The original photograph is not included.

Built with [Claude Code](https://claude.com/claude-code).

## Licence

Copyright 2026 Kyle Dent. Licensed under the [Apache License 2.0](LICENSE). The B-DNA coordinates in `dna.js` are the exception: see [third-party notices](THIRD_PARTY_NOTICES.md).
