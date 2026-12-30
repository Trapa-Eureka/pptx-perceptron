# pptx-perceptron

A tiny neural network inside a slide deck. No macros, no code, no AI server.

![Drawing a plus sign in Google Slides. The plus box turns darkest, so the answer is plus](docs/demo.gif)

**[Try it in your browser](https://docs.google.com/presentation/d/1MVK-ct531xdbZ7mcCZcy4Ltui7XAbqFKr9gjRIik8wY/present)**. It opens in
Google Slides. You do not need to sign in or install anything. Use the mouse, not the arrow keys.

Draw `+`, `×`, `−` or `□` on the squares. Four boxes get darker as you draw. The darkest
box is the answer.

한국어 설명은 [README.ko.md](README.ko.md)에 있습니다.

## How it works

Each square you paint puts a see-through black layer on the answer boxes. How dark each
layer is comes from training. Those numbers are the weights of the network.

Layers on top of each other multiply the light that gets through. In logarithms, that is a
sum. So when the app draws the slide, it adds up the weights:

```
brightness = 255 × (1 − a₁) × (1 − a₂) × …
−ln(brightness / 255) = w₁ + w₂ + …     where w = −ln(1 − a)
```

The answer is not written in the file. You can see all 36 numbers in the deck: click
**Look inside the AI**.

**Is it really a neural network?** It is the smallest kind: one layer, called a
[perceptron](https://en.wikipedia.org/wiki/Perceptron). It has no hidden layer.

**How does it remember what you drew?** Every possible drawing on 3×3 squares has its own
slide: 512 of them. A square is a link to the slide where that square is flipped. So the
clicks only choose which layers are there. The stacking gives the answer.

## Files

| File | Squares | Made for | Tested |
| --- | --- | --- | --- |
| [pptx-perceptron-links.pptx](dist/pptx-perceptron-links.pptx) | 3×3 | Google Slides | Works in Google Slides |
| [pptx-perceptron.pptx](dist/pptx-perceptron.pptx) | 5×5 | PowerPoint on a computer | **Not tested in PowerPoint yet** |

The 5×5 deck fits on one slide. It uses click animations and no links. If you have
PowerPoint, please [tell me if it works](https://github.com/Trapa-Eureka/pptx-perceptron/issues).

Neither deck works in Keynote. Keynote goes to the next step on every click, wherever you click.

To use your own copy, upload the 3×3 file to Google Drive, open it with Google Slides and
start the slideshow.

## How good is it?

| Deck | Test | Right |
| --- | --- | --- |
| 3×3 | The four shapes | 4 of 4 |
| 3×3 | The four shapes with one wrong square | 34 of 36 |
| 5×5 | 2,045 drawings it never saw, up to 3 wrong squares | 98.8% |

- The two misses in the 3×3 deck cannot be fixed: there, `+` and `−` become the same picture.
- The 5×5 numbers are calculated from the file, not measured in PowerPoint.
- In the 3×3 deck, draw `−` in the middle row. In the top or bottom row, it says `□`.
- It always picks one of the four shapes, even for a drawing that is none of them.

## Build it yourself

This needs Node.js 22 or later.

```sh
git clone https://github.com/Trapa-Eureka/pptx-perceptron.git
cd pptx-perceptron
npm install
npm run check
```

`npm run check` trains the 5×5 and 3×3 models, builds both decks, checks that they are the same as
the files here, and runs the tests. The tests open the finished decks and follow the links and
animations like a person who clicks.

To change the shapes of the 3×3 deck, edit `DRAWINGS` in [src/links-model.mjs](src/links-model.mjs)
and run `npm run build`.

## Related

- Tom Wildenhain built a [Turing machine from PowerPoint animations](https://boingboing.net/2017/04/21/nerd-humor-ar-ar.html) in 2017.
- [pg-checknet](https://github.com/Trapa-Eureka/pg-checknet) puts a small network inside a Postgres `CHECK` constraint.
- [cel-checknet](https://github.com/Trapa-Eureka/cel-checknet) puts one inside Kubernetes and Protovalidate rules.

## License

MIT
