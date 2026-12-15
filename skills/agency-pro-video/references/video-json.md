# video.json reference

```json
{
  "format": "9:16",
  "fps": 30,
  "brand": {
    "name": "Shown under the 3D logo when there is no wordmark image",
    "gradient": ["#light", "#main", "#accent", "#deep", "#optional fifth"],
    "dark": "#background of warm scenes", "paper": "#cold background", "ink": "#text on paper",
    "on_gradient": "#text on pills (default white; use a dark colour when the gradient is light)",
    "logo_svg": "logo.svg (filled paths, optional)", "wordmark": "wordmark.png (transparent, light, optional)"
  },
  "audio": {"voice": "voice.wav", "voice_start": 0, "music": "music.mp3", "music_volume": 0.3, "sfx_volume": 0.35},
  "scenes": []
}
```

File paths are relative to video.json. Formats: `9:16`, `4:5`, `1:1`, `16:9`. Music loops, ducks under the voice
and fades at the end. The user must own or have a licence for the music.

## Shared scene fields

- `type` and `dur` (seconds; `pivot3d` is always 6.6).
- `vo`: the spoken line, used for captions.
- `at`: list of times in seconds from the scene start, one per word (`hook`, `shift`, `cta`) or per item (others).
  Without it, elements appear at an even pace.
- `world`: `"cold"` (paper) or `"warm"` (brand dark). Defaults: hook, problem, chat, shift are cold; the rest warm.
- In headline text, `*phrase*` becomes the brand pill and counts as ONE word in `at`. Use one per headline.

## Scene types

| type | fields | safe amount of text (9:16) |
|---|---|---|
| `clip` | `src`, `start` (trim in seconds), `audio` (false mutes it) | fills the frame by cropping the centre |
| `hook` | `text`, `sub` | up to 7 words |
| `problem` | `title`, `items` (strings) | 3-4 items, 5 words each |
| `chat` | `title`, `contact`, `messages` [{`text`, `me`}] | 3-4 short messages |
| `shift` | `old` (gets struck out), `strike_at`, `new` | old 4 words, new 6 |
| `pivot3d` | `small`, `big` (struck out), `line`, `pill` | big 3 words, pill 3 |
| `steps` | `title`, `items` [{`title`, `text`}] | 3 items |
| `checks` | `title`, `items` (strings) | 3-4 items |
| `cta` | `text`, `button`, `sub`, `contact` | text 5 words, button 3 |

`chat` is an illustration of a typical conversation. Never present it as a real customer's messages.
On-camera scenes: give the clip its own audio, or set `audio: false` and use one continuous `voice` file.
