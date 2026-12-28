# yoginiexibit

**Only the yantra remains.** A yantra that is also a real QR code. Scan it, and a yogini appears.

For Anushray Singh. Prototype with one yogini, Śrī Aiṅgiṇī (Bhedaghat). All words are drafts awaiting his approval.

## Open it
On a Mac with Node installed:

    node serve.mjs          # this Mac only
    node serve.mjs --wifi   # phones on the same wifi can scan it

Then open http://localhost:4340/

## Change it
- Words: `words.json`, then restart.
- The code is redrawn at each start for the current address. For the public site: `node tools/publish.mjs` makes a copy in `.publish/`, which goes to the `gh-pages` branch.

## What is and is not claimed
- The yantra is a new drawing. No traditional yantra for this yogini was found.
- Yantra / dharma, tantra / krama, mantra / karma is our interpretation.
- The spelling of her name is likely, not confirmed. Dress, crown and ornaments are invented; her hands are empty because her attributes are unchecked.

Fonts and three.js are open source; licences are in `public/licenses`.
