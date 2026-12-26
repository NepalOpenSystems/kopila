# School learning platform

Playful lessons that follow Nepal's school curriculum, in Nepali and English. One codebase makes the Android app, the iPhone and iPad app, and the web app. It is built with Expo (React Native) and TypeScript.

**Status:** Grade 1 has a first lesson for every chapter of Nepali, English, Maths and Serofero (54 drafts, waiting for review, not recorded yet), "Everyone under the doko" with recorded voices in both languages, and an earlier sample, "Count with Yak". The chapter lists for all grades are in `content/curriculum`. The app shows only subjects that have something to play.

## Run it

You need [Node.js](https://nodejs.org) 22 or later.

    git clone https://github.com/NepalOpenSystems/kopila.git
    cd kopila
    npm install
    npm run web

## Try it on a phone

1. Install **Expo Go** from the Play Store or App Store.
2. Put the phone and the computer on the same Wi-Fi.
3. Run `npm start` on the computer. It shows a QR code.
4. On Android, scan the code inside Expo Go. On an iPhone, scan it with the Camera app.

If the phone cannot connect, try `npx expo start --tunnel`. If Expo Go says it does not support this project's SDK version (58), make an installable Android file instead. This needs a free Expo account:

    npx eas-cli@latest build --platform android --profile preview

An installable iPhone build needs a paid Apple Developer account.

### What to check on a real phone

Everything here has been played in a desktop browser at phone, tablet and computer sizes, but not yet on a phone.

- The doko lesson opens, plays its recorded voices and remembers where you were. On phones it runs in a web view, which has only been tried in a desktop browser.
- The home button on the lesson's first screen, and Android's back button, lead out of the lesson.
- The mountains look right, and Nepali letters are not cut off at the top or bottom.
- Tones play, and on an iPhone they also play with the silent switch on.
- Speech works in English. For Nepali, see "Known limits".
- Nothing sits under the notch or the system buttons, upright and sideways.
- Android's back button returns from a lesson to the home screen.
- The language choice is still there after closing the app.
- With an installed build, a lesson plays in flight mode. Expo Go needs the computer.

## Change one thing, everywhere

| To change | Edit | Then |
|---|---|---|
| Who the main character is | `guide` in `content/cast/cast.json` | record their voice (below) |
| A character's name, look or personality | their folder in `content/cast/` | record again if the name or voice changed |
| The voice model or service | `content/voice.json` | see "Voices" |
| Colours in lessons | `content/theme.json` | |
| Words many lessons share ("How many altogether?") | `content/shared/lines.json` | record again |
| Buttons and the grown-up page | `content/shared/ui.json` | |
| The things children count | `content/things/` | |
| A stand-in picture | add the real drawing to `content/things/`, or change the recipe in `tools/make-stand-ins.js` | `npm run stand-ins` |
| How long before a nudge, how many tries, which lesson is on the front page | `content/settings.json` | |
| A lesson | its file in `content/lessons/`, see [FORMAT.md](content/FORMAT.md) | record again if spoken words changed |

Lessons never name a character. They say `{guide}`, and the cast file decides who that is, in the drawing, the words and the voice. To add a character, copy `content/cast/juna`, keep the class names listed at the top of its `art.js`, and point a role at it.

`npm run check` finds mistakes. `npm run lesson -- g1-maths-07-doko /tmp/try` makes one lesson into a page you can open through any local web server.

`npm run review -- 1 /tmp/grade-1` makes one page with every Grade 1 lesson except the doko one, for looking through and trying.

## Voices

Everything needed to record a line again is here: its words and acting note (in the lesson), the personality (`content/cast`), the model (`content/voice.json`) and the script. Beside the clips, `clips.json` records the words, note, model, voice and date behind each one.

    npm run voices                                                    what is missing or out of date; records nothing
    npm run voices -- --record --lesson g1-maths-07-doko              record what is missing, or whose words changed

When a better model comes out, hear it inside the lesson before switching:

    npm run voices -- --record --lesson g1-maths-07-doko --trial spring --model NEW-MODEL
    npm run lesson -- g1-maths-07-doko /tmp/listen --voices voice-trials/spring
    npm run voices -- --keep spring

Then set the new model in `content/voice.json` and run `npm run voices -- --record --all --outdated` for the rest. More options are at the top of `tools/make-voices.mjs`. Another service is one more file in `tools/providers/`.

If a line's words change, its old clip is never played: the app uses the device's voice, then soft tones, until the line is recorded again. Recording needs `OPENAI_API_KEY`, Node 22 and ffmpeg, and costs money for each line.

## Where things are

| Path | What it holds |
|---|---|
| `content/` | Everything people edit: lessons, cast, things, shared words, voices, curriculum, settings |
| `core/` | Rules shared by the app and the tools: what is said, which clip fits, which steps can play |
| `player/` | The two lesson players, each one web page used on the web and inside the phone app: `engine.js` for the doko scene, `steps.js` for all other lessons |
| `src/` | The app around it: home screen, language, the earlier sample's player |
| `tools/` | Checking, recording voices, packing the player, exporting a lesson |
| `curriculum-database/` | Every grade's chapters and topics, where each list came from, and what is missing. `content/curriculum` is made from it |
| `docs/lesson-writing/` | How the lessons teach, a brief for writers, the pictures wanted, and which chapters have a lesson |

`src/generated` is made by `npm run player`, which runs by itself before the app starts. While the app is running, run it by hand after changing `player/`, a drawing or the theme.

## Put the web app online

`npm run build:web` writes a plain website to `dist/`. The host must send every unknown address to `index.html`. `public/_redirects` does this on Netlify.

## Before releasing in the app stores

- Choose the app's name, and replace `com.example.schoollearning` in `app.json`. The identifier cannot change after the first release.
- Follow each store's rules for children's apps.

## Known limits

- Most pictures in the Grade 1 lessons are stand-ins until they are drawn.
- The Grade 1 lessons use the device's voice until they are recorded. Without a Nepali voice, a child hears soft tones and sees the words.
- `read` and `answer` steps do not play yet; Grade 1 does not use them.
- "Count with Yak" still uses the voices on the child's device, and many devices have no Nepali voice.
- Every recorded clip is packed into the phone app, about 1.4 MB for each lesson in one language. With many lessons, clips should be downloaded when needed instead.
- The Nepali text needs a check by a fluent reader and, ideally, a Grade 1 teacher.
- Lessons are packed into the phone app, so they work offline, and new lessons arrive with an app update. The web app needs a connection to open.

## Licence

- **Code:** [MIT](LICENSE).
- **Lessons and other content:** [Creative Commons Attribution-ShareAlike 4.0](LICENSE-CONTENT) (CC BY-SA 4.0). This covers `content/`, `docs/` and `curriculum-database/`, except the scripts in them, which are MIT. You may reuse and change the lessons if you credit "Kopila contributors" and share your version under the same licence.

By contributing, you agree to share your work under these licences.

Some parts belong to others and keep their own licences:

- The Baloo 2 and Anek Devanagari fonts are under the SIL Open Font License. The text for Anek Devanagari, which is embedded in `player/fonts.css`, is in `player/FONTS-LICENSE.txt`.
- Many stand-in pictures come from Microsoft's Fluent Emoji, under the MIT License, copyright Microsoft Corporation. The licence text is in `content/things/STAND-INS-LICENSE.txt` and must travel with them.
- The official textbooks and curriculum documents belong to Nepal's Curriculum Development Centre. This repository holds only their chapter and topic titles, and our licences do not cover the books.
