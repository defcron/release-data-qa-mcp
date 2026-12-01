# Check a MusicXML export before release

Compare a known-good score with the same score exported by a candidate build. The included synthetic pair moves from D major to C major in measure 3. The candidate keeps the new key and drops the explicit cancellation of the previous two sharps. The [expected report](result.json) shows one missing `key_cancellation` at the start of measure 3.

## Prepare and quote the comparison

Run from the repository root with Python 3 and Node.js 22 or later. The request helper reads `.musicxml`, `.xml`, and compressed `.mxl` files. It extracts the score named in the MXL container without unpacking files onto disk.

```sh
work=$(mktemp -d)
curl -fsSL https://musicxml-roundtrip-check.defcronyke.workers.dev/tools/prepare-musicxml-request.py -o "$work/prepare.py"
python3 "$work/prepare.py" examples/musicxml-roundtrip/baseline.musicxml examples/musicxml-roundtrip/export.musicxml > "$work/request.json"
(cd examples/buyer && npm ci)
node examples/buyer/buyer.mjs --http --quote compare_musicxml "$work/request.json"
```

The quote request sends the prepared score text to the service without signing a payment. Use the synthetic pair for a trial and submit only scores you can share with the service. The current price is **0.04 USDC on Base**. The [free worked result](https://musicxml-roundtrip-check.defcronyke.workers.dev/example/key-cancellation) is available without uploading a file.

For an authorized comparison, configure a buyer wallet as described in the [buyer guide](../../README.md#try-the-buyer-example) and use `--pay` in place of `--quote`. Retain the comparison result and payment receipt with the candidate build. For release review, inspect reported differences in the target editor. The comparison covers selected score data, including notes, timing, repeat marks, traditional keys, and explicit cancellations. Check engraving and editor import separately.

For a hands-on check of one exporter build in one agreed notation editor, see the [C$1,000 MusicXML export review](https://musicxml-roundtrip-check.defcronyke.workers.dev/team-review).

The [PDF and MusicXML fixture pairs](https://musicxml-roundtrip-check.defcronyke.workers.dev/team-review) cover repeat marks and a key change, independent voices, and note and rest placement across parts. Start with the PDF if you are testing a scanner or recognition workflow. Compare its original MusicXML output with the matching reference before re-exporting through another editor. The [missing repeat example](https://musicxml-roundtrip-check.defcronyke.workers.dev/example/repeat) shows one reported difference.

## Run a small fixture suite offline

The [MusicXML Round-Trip QA Starter Kit](https://shieldz.cash/unlock/5FXYXBGEQgp2jaLVxVoy) costs US$32.22. It includes two synthetic single-part MusicXML scores and a standard-library Python comparator. Run it locally to check rests, ties, nested tuplets, and normalized notes and durations. The checkout delivers the ZIP after payment confirmation.
