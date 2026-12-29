# Finding the story and writing the script

Claude does all of this alone. The user only has to say "make a short". Every film gets a **new** story: never retell, reword or translate a video from another channel.

## 1. Find a story (web search)
Run `node scripts/story.mjs` first: it lists the stories, shapes and subjects already used.

Collect **ten** candidates from at least three of these places. Search for the odd thing, not for "interesting facts":
- everyday things with a hidden reason (shapes, colours, holes, smells, rules);
- old objects and jobs with a secret purpose;
- plans, bets, prizes and laws that went the wrong way;
- a trick, a con or a loophole and how it was found out;
- strange effects on the brain, the body or a crowd;
- machines and buildings that work in a way nobody expects.

Good search words: "museum strange object used for", "why do ... have", "unintended consequences history", "guests did not notice", "engineers were laughed at", "banned because". Museums, archives, universities, patents and old newspapers are better than lists of fun facts.

Give each candidate 0 to 2 points per line and take the best one. Under 9: search again.
| Question | |
|---|---|
| Can the odd thing be said in one short sentence with a person doing something? | 0 1 2 |
| Is there **one object** that can be drawn and followed through the whole story? | 0 1 2 |
| Does somebody want something, and does somebody else think it is stupid? | 0 1 2 |
| Does it get worse, bigger or closer three times? | 0 1 2 |
| Is there a hidden reason that a child understands with a kitchen comparison? | 0 1 2 |
| Does it end in one huge picture? | 0 1 2 |

Leave out: real recent tragedies, private people, medical or safety advice, plain lessons without a mystery, and anything that is only a legend.

## 2. Check the facts
Write `films/<name>/story.json` before the script:
```json
{ "title": "Why A Hotel Got Taller", "shape": "slow clue", "subject": "buildings",
  "facts": [{ "say": "The hotel was lifted about six feet with guests inside", "sources": ["https://...", "https://..."] }] }
```
- Two independent sources for every claim the voice makes. Sources disagree? Say it more loosely ("thousands of screws").
- The event, the cause and the ending must be true. Small talk and a joke between unnamed people may be acted. Never put invented words into the mouth of a real, named person.
- Known only from one place, or a legend? Leave it out, or say "people say".

## 3. Choose a shape
Take one that the last two films did not use. This is what keeps the films different from each other.
| Shape | How it runs |
|---|---|
| `laughed at` | Somebody does a silly-looking thing, the boss mocks it, danger comes, the silly thing is the only one that works |
| `made worse` | Something odd keeps happening, every repair makes it worse, then the real reason |
| `you are there` | "If you ..." The viewer is inside: first it is comfortable, then step by step it is not |
| `two rivals` | Both want the same, one does it properly, one does it strangely, both are tested at the same moment |
| `trick turns round` | A clever cheat, a close call, and at the end the cheat is the one who loses |
| `hidden limit` | A cure or a rule works wonderfully, everybody copies it, then somebody goes one step too far |
| `slow clue` | Somebody notices a tiny wrong thing, every day a little more, until they see the whole picture |
| `greedy plan` | A reward is offered, people find the loophole, and the problem grows |

## 4. Write it
**Aim for about 170 words: that is about 1 minute 5 seconds.** Allowed are 133 to 178 words, 50 to 67 seconds. The voice says about 2.65 words a second, with its rests.

| Part | Where | What it does |
|---|---|---|
| First sentence | 0 to 5 s, 8 to 16 words | A person, a strange action, an object. Already happening. No name, no year, no question. |
| The want | to 15 % | Why they do it, or what is coming. Who thinks it is stupid. |
| The dry line | 15 to 30 % | Somebody says one sarcastic sentence. Nobody answers it. |
| Worse, worse, worse | 30 to 65 % | Three steps, each with a time ("the next morning", "by Friday"). Each step is a new picture. |
| The corner | about 65 % | It looks lost, or wonderfully won |
| The reason | 12 to 20 s, at 60 to 85 % | How it really works, with **one** thing everybody knows from the kitchen or the street. In `you are there` it comes piece by piece. |
| The last picture | last 3 to 6 s | The biggest moment, in the middle of the action. Stop there. No lesson, no goodbye. It should make people want to see the first picture again. |

**How it sounds**
- Like a friend telling it across the table: present tense after the first sentence, "he", "his boss", "the other guy". No names, no titles, no years.
- One action after another, tied with *but, so, then, until, because*, hardly ever with *and also*. Long sentence, long sentence, very short one.
- Something to **see** in every sentence. If you cannot draw it, throw it out.
- Things you can feel instead of measures: "as thick as your arm", "like stepping on a rake". Two or three numbers in the whole film.
- The voice never laughs. The funny part is that everybody in the story is serious.
- Mostly short everyday words. The important word comes last.
- Never: "did you know", "in this video", "fun fact", "believe it or not", "let that sink in", "the rest is history", "follow for more".

**Emotion tags**
The voice acts what stands in square brackets and never reads it aloud. A tag counts for the sentence behind it.
- `[curious]` before the first sentence, always.
- `[whispers]` before one secret or eerie sentence.
- `[deadpan]` before the dry line or the last sentence.
- Two to four tags in a film. Between them the voice finds its own way. Nothing else goes into brackets.

## 5. Test it
`node scripts/story.mjs films/<name>` counts words, seconds, first sentence, numbers, years, phrases, sources and repeated shapes. Then read it once as a stranger:
1. Would you still be there after four seconds?
2. Cover the end. Can you guess it? Then hide the clue better.
3. Is any sentence only information? Turn it into an action or delete it.
4. Is it told in your own words, with your own order, jokes and people? Search the hook: if a video with the same story and the same telling comes up, take another story.

## An example
Shape `slow clue`. Written for this guide with the rules above.

> [curious] His hotel gets a little taller every day, and nobody will tell him why. On Monday, he strolls up the front steps. By Wednesday, he's puffing. He asks at the desk if somebody is adding steps, and the man doesn't even look up. [deadpan] "Perhaps it's the breakfast, sir." But the next morning, the window he used to peek into is above his hat. So he follows a clinking noise down to the cellar and finds hundreds of men crouching, each holding an iron screw. [whispers] Nobody says a word. Then somebody blows a whistle, and all of them turn at once. You can't feel it upstairs, because the whole hotel rises together, like a cup on a tray. But why lift a hotel? Because this city is so flat that the dirty water has nowhere to go. So they build new streets on top of the old ones, and up goes the hotel, with the soup still inside. On the last day, he steps out of the front door, onto a street where the air used to be.

`films/hotel` tells the same story in a longer version.

True in it: Chicago, 1861, the Tremont House, raised about six feet on thousands of screws while guests stayed inside; streets were raised for drainage. Acted: the puzzled guest, the man at the desk and the visit to the cellar. Sources: [Raising of Chicago](https://en.wikipedia.org/wiki/Raising_of_Chicago), [WTTW](https://interactive.wttw.com/node/107), [Encyclopedia of Chicago](https://encyclopedia.chicagohistory.org/pages/3292.html).
