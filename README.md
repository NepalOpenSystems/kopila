# Kopila

Playful lessons that follow Nepal's school curriculum, in Nepali and English. One codebase makes the Android app, the iPhone and iPad app, and the web app. It is a monorepo, written in TypeScript and built with Expo (React Native).

**Status:** Grade 1 has a first lesson for every chapter of Nepali, English, Maths and Serofero (54 drafts, waiting for review, not recorded yet), "Everyone under the doko" with recorded voices in both languages, and an earlier sample, "Count with Yak". The chapter lists for all grades are in `packages/content/curriculum`. The app shows only subjects that have something to play.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or later, which runs the TypeScript tools without a build step.

    git clone https://github.com/NepalOpenSystems/kopila.git
    cd kopila
    npm install
    npm run web

## Edit content in Kopila Studio

Run `npm run cms` with Node 22.23.4 or later to start the [CMS](apps/cms/README.md). Its local database and media library work without a Cloudflare account. The sample imports the Union lesson into drafts. Publishing in Studio does not update the learning app.

## Try it on a phone

1. Install **Expo Go** from the Play Store or App Store.
2. Put the phone and the computer on the same Wi-Fi.
3. Run `npm start` on the computer. It shows a QR code.
4. On Android, scan the code inside Expo Go. On an iPhone, scan it with the Camera app.

If the phone cannot connect, try `npm start -- --tunnel`. If Expo Go says it does not support this project's SDK version (58), make an installable Android file instead. This needs a free Expo account:

    cd apps/learn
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
| Who the main character is | `guide` in `packages/content/cast/cast.json` | record their voice (below) |
| The app's name, identifier and colours | `packages/content/config/app.json` | |
| The app's own words, outside lessons | `packages/content/shared/app-words.json` | |
| A character's name, look or personality | their folder in `packages/content/cast/` | record again if the name or voice changed |
| The voice model or service | `packages/content/config/voice.json` | see "Voices" |
| Colours in lessons | `packages/content/config/theme.json` | |
| Words many lessons share ("How many altogether?") | `packages/content/shared/lines.json` | record again |
| Buttons and the grown-up page in lessons | `packages/content/shared/ui.json` | |
| The things children count | `packages/content/things/` | |
| A stand-in picture | add the real drawing to `packages/content/things/`, or change the recipe in `packages/tools/src/stand-ins/recipes.ts` | `npm run stand-ins` |
| How long before a nudge, how many tries, which lesson is on the front page | `packages/content/config/settings.json` | |
| A lesson | [YAML for Class 9](docs/lesson-writing/grade-9/README.md), otherwise its file in `packages/content/lessons/`, see [FORMAT.md](packages/content/FORMAT.md) | record again if spoken words changed |

Lessons never name a character. They say `{guide}`, and the cast file decides who that is, in the drawing, the words and the voice. To add a character, copy `packages/content/cast/juna`, keep the class names listed at the top of its `art.ts`, and point a role at it.

`npm run check` finds mistakes in the lessons and the code. `npm run lesson -- g1-maths-07-doko /tmp/try` makes one lesson into a page you can open through any local web server.

`npm run review -- 1 /tmp/grade-1` makes one page with every Grade 1 lesson except the doko one, for looking through and trying.

## Voices

Everything needed to record a line again is here: its words and acting note (in the lesson), the personality (`packages/content/cast`), the model (`packages/content/config/voice.json`) and the script. Beside the clips, `clips.json` records the words, note, model, voice and date behind each one.

    npm run voices                                                    what is missing or out of date; records nothing
    npm run voices -- --record --lesson g1-maths-07-doko              record what is missing, or whose words changed

When a better model comes out, hear it inside the lesson before switching:

    npm run voices -- --record --lesson g1-maths-07-doko --trial spring --model NEW-MODEL
    npm run lesson -- g1-maths-07-doko /tmp/listen --voices voice-trials/spring
    npm run voices -- --keep spring

Then set the new model in `packages/content/config/voice.json` and run `npm run voices -- --record --all --outdated` for the rest. More options are at the top of `packages/tools/src/make-voices.ts`. Another service is one more file in `packages/tools/src/voices/providers/`.

If a line's words change, its old clip is never played: the app uses the device's voice, then soft tones, until the line is recorded again. Recording needs `OPENAI_API_KEY` and ffmpeg, and costs money for each line.

## Where things are

| Path | What it holds |
|---|---|
| `apps/learn` | The app for children, on the web, Android and iOS: home screen, language, the frame around the lesson player |
| `packages/content` | Everything people edit: lessons, cast, things, shared words, voices, curriculum and, in `config/`, the settings |
| `packages/core` | Types and rules shared by the apps, the players and the tools: what is said, which clip fits, which steps can play |
| `packages/player` | The two lesson players, `src/doko` for the doko scene and `src/steps` for all other lessons. Each is one web page, used on the web and inside the phone app |
| `packages/tools` | Checking, recording voices, making pictures and sounds, exporting a lesson |
| `packages/curriculum-database` | Every grade's chapters and topics, where each list came from, and what is missing. `packages/content/curriculum` is made from it |
| `docs/lesson-writing` | How the lessons teach, a brief for writers, the pictures wanted, and which chapters have a lesson |

The code in `apps` uses the code in `packages`, never the other way round. The packages use each other by name, such as `@kopila/core`.

`packages/player/generated` is made by `npm run player`, which runs by itself before the app starts. While the app is running, run it by hand after changing the player, a drawing or the lesson colours.

### Add another app or package

Make a folder in `apps/` or `packages/` with a `package.json` that names it `@kopila/<name>`, and run `npm install` at the top. Nothing else needs to know about it.

- A new Expo app gets all lessons, characters, words and recordings from `@kopila/content/bundled`, the lesson pages from `@kopila/player/pages`, and the rules from `@kopila/core`. `apps/learn/src/lesson` shows how to put a lesson page on the screen.
- A native module for phones is also a package. The app finds it once it is listed in the app's `package.json`.

## Put the web app online

`npm run build:web` writes a plain website to `apps/learn/dist/`. The host must send every unknown address to `index.html`. `apps/learn/public/_redirects` does this on Netlify.

## Before releasing in the app stores

- Replace the identifier `com.example.kopila` in `packages/content/config/app.json`. The identifier cannot change after the first release.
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
- **Lessons and other content:** [Creative Commons Attribution-ShareAlike 4.0](packages/content/LICENSE) (CC BY-SA 4.0). This covers `packages/content/`, `packages/curriculum-database/` and `docs/`, except the code in them, which is MIT. You may reuse and change the lessons if you credit "Kopila contributors" and share your version under the same licence.

By contributing, you agree to share your work under these licences.

Some parts belong to others and keep their own licences:

- The Baloo 2 and Anek Devanagari fonts are under the SIL Open Font License. The text for Anek Devanagari, which is embedded in the lesson player, is in `packages/player/FONTS-LICENSE.txt`.
- Many stand-in pictures come from Microsoft's Fluent Emoji, under the MIT License, copyright Microsoft Corporation. The licence text is in `packages/content/things/STAND-INS-LICENSE.txt` and must travel with them.
- The official textbooks and curriculum documents belong to Nepal's Curriculum Development Centre. This repository holds only their chapter and topic titles, and our licences do not cover the books.
