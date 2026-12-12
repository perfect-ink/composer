// Mixing and mastering notes, kept as plain data so other views (or an export)
// can reuse them. Frequencies are starting points to sweep from, not rules:
// every drum, room and mic differs, so trust your ears over the numbers.

/**
 * What a band is for:
 * - weight: low-end body or fundamental to keep (or gently boost)
 * - tone: character worth bringing out (attack, crack, sizzle, air)
 * - problem: where trouble usually lives (mud, boxiness, ring, harshness); cut candidates
 * - filter: content you usually remove with a high- or low-pass filter
 */
export type BandKind = "weight" | "tone" | "problem" | "filter";

export interface FreqBand {
  label: string;
  low: number;
  high: number;
  kind: BandKind;
  note: string;
}

export interface DrumElement {
  id: string;
  name: string;
  summary: string;
  /** Sorted by `low`. */
  bands: FreqBand[];
  tips: string[];
}

export const BAND_KINDS: { kind: BandKind; label: string; hint: string }[] = [
  { kind: "weight", label: "Body", hint: "low end to keep" },
  { kind: "tone", label: "Character", hint: "boost to bring out" },
  { kind: "problem", label: "Problem zone", hint: "cut if it's in the way" },
  { kind: "filter", label: "Filter out", hint: "high- or low-pass" },
];

export const DRUMS: DrumElement[] = [
  {
    id: "kick",
    name: "Kick",
    summary: "Owns the bottom of the mix with the bass. Decide which of the two gets the deepest sub and give the other the punch just above it.",
    bands: [
      { label: "Rumble", low: 20, high: 30, kind: "filter", note: "Subsonic energy you feel more than hear. A gentle high-pass around 25–30 Hz frees headroom." },
      { label: "Thump", low: 50, high: 100, kind: "weight", note: "The chest hit. 50–60 Hz for deep sub, 80–100 Hz for punch that translates to small speakers." },
      { label: "Mud and boxiness", low: 200, high: 500, kind: "problem", note: "Cardboard sound, often worst around 300–400 Hz. A wide 2–6 dB cut cleans it up and leaves room for the bass and guitars." },
      { label: "Beater click", low: 2000, high: 5000, kind: "tone", note: "The attack that lets the kick cut through on phones and laptops. Boost 3–4 kHz for metal, 2 kHz for a softer knock." },
      { label: "Spill", low: 10000, high: 20000, kind: "filter", note: "Above the click, a close kick mic is mostly cymbal bleed. A low-pass around 8–10 kHz tidies it." },
    ],
    tips: [
      "Sweep a narrow boost through 200–500 Hz to find the box, then cut it wide.",
      "If the kick vanishes on small speakers, add click, not more sub.",
      "Sidechain the bass to the kick (1–3 dB of ducking) when they fight.",
      "Kick in and kick out mics: check polarity and time-align before EQ.",
    ],
  },
  {
    id: "snare",
    name: "Snare",
    summary: "The backbeat. Body from the shell, crack from the stick and sizzle from the wires.",
    bands: [
      { label: "Kick bleed", low: 20, high: 80, kind: "filter", note: "Nothing useful lives here on a snare mic. High-pass around 80–100 Hz." },
      { label: "Body", low: 150, high: 250, kind: "weight", note: "Fatness and weight. Boost around 200 Hz for a bigger, rounder snare." },
      { label: "Boxiness", low: 300, high: 600, kind: "problem", note: "Hollow, cardboard tone. A cut around 400–500 Hz is one of the most common snare moves." },
      { label: "Ring", low: 800, high: 1500, kind: "problem", note: "Pitched ring or papery honk. Find it with a narrow boost and notch it out." },
      { label: "Crack", low: 2000, high: 5000, kind: "tone", note: "Stick attack. Boost 2–4 kHz to make the snare snap through guitars." },
      { label: "Wires", low: 6000, high: 10000, kind: "tone", note: "Snare-wire sizzle and air. A high shelf adds brightness; too much adds hi-hat bleed." },
    ],
    tips: [
      "Flip the polarity of the bottom mic and keep whichever setting sounds fuller.",
      "Gate or edit hi-hat bleed before boosting the top end.",
      "Reverb on the snare: high-pass the return so the body stays dry and tight.",
    ],
  },
  {
    id: "toms",
    name: "Toms",
    summary: "Big and boomy on fills, but they ring and pick up the whole kit between hits.",
    bands: [
      { label: "Rumble", low: 20, high: 60, kind: "filter", note: "High-pass below the tom's fundamental: about 50–60 Hz on floor toms, 80–100 Hz on rack toms." },
      { label: "Body", low: 80, high: 250, kind: "weight", note: "The tone and boom. Floor toms sit around 80–120 Hz, rack toms around 120–250 Hz." },
      { label: "Boxiness", low: 300, high: 800, kind: "problem", note: "Muddy, boxy overtones. Cut wide here, often around 400–600 Hz." },
      { label: "Attack", low: 3000, high: 5000, kind: "tone", note: "Stick definition so fills read in a busy mix." },
      { label: "Cymbal spill", low: 8000, high: 20000, kind: "filter", note: "Mostly cymbal bleed. A low-pass or high shelf cut keeps the overheads in charge of the cymbals." },
    ],
    tips: [
      "Remove the gaps between hits (edit or gate) before EQ so the bleed doesn't color the kit.",
      "Tune each tom's body boost to its actual pitch: solo a hit and sweep.",
      "Pan toms to match where they sit in the overheads.",
    ],
  },
  {
    id: "hihat",
    name: "Hi-hat",
    summary: "Keeps time in the top end. It rarely needs low end and is easy to make harsh.",
    bands: [
      { label: "Low cut", low: 20, high: 200, kind: "filter", note: "Kick and snare bleed. High-pass anywhere from 150 to 300 Hz." },
      { label: "Clang", low: 200, high: 500, kind: "problem", note: "Gong-like, trashy tone on cheaper or heavier hats." },
      { label: "Harshness", low: 2500, high: 5000, kind: "problem", note: "Brittle, tiring bite. A small cut here often beats turning the hat down." },
      { label: "Sizzle", low: 6000, high: 12000, kind: "tone", note: "Shimmer and definition. A high shelf adds crispness." },
      { label: "Air", low: 12000, high: 20000, kind: "tone", note: "Openness. Be careful: it adds hiss and amplifies any harshness." },
    ],
    tips: [
      "The hi-hat is often loud in the snare mic. Balance the two together.",
      "A de-esser on the hat tames sharp tips without dulling it.",
    ],
  },
  {
    id: "cymbals",
    name: "Cymbals",
    summary: "Crashes and rides: shimmer and wash that can quickly turn harsh or swamp the mix.",
    bands: [
      { label: "Low cut", low: 20, high: 250, kind: "filter", note: "Spot mics on cymbals don't need low end. High-pass around 200–400 Hz." },
      { label: "Clang", low: 250, high: 500, kind: "problem", note: "Gong-like, trashy tone." },
      { label: "Harshness", low: 2000, high: 5000, kind: "problem", note: "Ear-fatiguing range where the ear is most sensitive. Cut gently with a wide bell." },
      { label: "Shimmer", low: 8000, high: 16000, kind: "tone", note: "Sparkle and sheen. A high shelf here adds air without the harshness below." },
    ],
    tips: [
      "Mix cymbals mostly through the overheads; spot mics are for ride definition.",
      "If crashes are too loud, use a dynamic EQ or a short volume ride, not a static cut.",
    ],
  },
  {
    id: "overheads",
    name: "Overheads",
    summary: "The picture of the whole kit and the main source of cymbals and stereo image.",
    bands: [
      { label: "Low cut", low: 20, high: 120, kind: "filter", note: "High-pass 80–200 Hz when the close mics carry the low end. Keep more if the overheads are the kit sound." },
      { label: "Mud and boxiness", low: 300, high: 800, kind: "problem", note: "Low-mid build-up from the room and toms. A wide cut clears the kit." },
      { label: "Harshness", low: 2000, high: 5000, kind: "problem", note: "Cymbal bite. Cut gently, or use a dynamic EQ that only reacts to crashes." },
      { label: "Air", low: 10000, high: 16000, kind: "tone", note: "Sheen and openness. A high shelf of 1–3 dB." },
    ],
    tips: [
      "Time-align the overheads to the snare (or the snare to them) so the snare doesn't phase.",
      "Keep the kick and snare centered between the overheads before panning the close mics.",
      "Pick drummer or audience perspective and match tom and hi-hat panning to it.",
    ],
  },
  {
    id: "room",
    name: "Room",
    summary: "Size and excitement. Often compressed hard and tucked under the close mics.",
    bands: [
      { label: "Rumble", low: 20, high: 50, kind: "filter", note: "High-pass around 40–60 Hz." },
      { label: "Bloom", low: 60, high: 150, kind: "weight", note: "Low-end size and weight from the room." },
      { label: "Build-up", low: 200, high: 500, kind: "problem", note: "Room low-mids pile up quickly. Cut here first." },
      { label: "Cymbal wash", low: 6000, high: 20000, kind: "filter", note: "A low-pass around 6–8 kHz keeps the room dark and big while the overheads carry the cymbals." },
    ],
    tips: [
      "Crush a room mic with a fast compressor and blend it in for energy.",
      "Mute and unmute the room: you should miss it, not notice it.",
    ],
  },
];

/** The broad regions of the spectrum, for a general EQ map. */
export const SPECTRUM: FreqBand[] = [
  { label: "Sub", low: 20, high: 60, kind: "weight", note: "Felt more than heard. Kick and bass fundamentals; rumble on everything else." },
  { label: "Bass", low: 60, high: 250, kind: "weight", note: "Warmth and fullness. Too much is boomy." },
  { label: "Low mids", low: 250, high: 500, kind: "problem", note: "Mud and boxiness collect here when many tracks overlap." },
  { label: "Mids", low: 500, high: 2000, kind: "tone", note: "Body and honk. Most instruments and the voice live here." },
  { label: "Upper mids", low: 2000, high: 4000, kind: "problem", note: "Attack and clarity. The ear is most sensitive here, so it turns harsh fast." },
  { label: "Presence", low: 4000, high: 6000, kind: "tone", note: "Definition and closeness. Vocals and snare crack." },
  { label: "Brilliance", low: 6000, high: 20000, kind: "tone", note: "Air, sizzle and sibilance." },
];

export interface GuideCard {
  title: string;
  intro: string;
  tips: string[];
  /** Optional label/value rows, like the Reference cards. */
  rows?: [string, string][];
}

export const MIXING: GuideCard[] = [
  {
    title: "Gain staging",
    intro: "Set healthy levels before any processing so plugins, especially analog emulations, behave as designed.",
    tips: [
      "Aim for tracks averaging around −18 dBFS with peaks near −10 to −6 dBFS.",
      "Use clip gain or a trim at the start of the chain, not the fader, to set input level.",
      "Leave the mix bus peaking around −6 to −3 dBFS. Headroom is free in a 32-bit float session.",
      "Level-match before and after a plugin when judging it: louder always sounds better.",
    ],
  },
  {
    title: "EQ",
    intro: "Clean up first, then shape. Small moves add up across a session.",
    tips: [
      "Cut narrow, boost wide.",
      "Find problems by sweeping a narrow boost, then cut where it sounds worst.",
      "High-pass tracks that don't need low end, but listen: too high thins the mix.",
      "EQ in context. Soloed tracks lie about how they'll sit.",
      "If two parts fight, carve a little from each in different places rather than a lot from one.",
    ],
  },
  {
    title: "Compression",
    intro: "Controls dynamics and shapes transients. Attack and release matter more than ratio.",
    tips: [
      "Slow attack (10–30 ms) lets the transient through for punch; fast attack tames peaks and thickens.",
      "Set release so the meter recovers before the next hit, in time with the groove.",
      "3–6 dB of gain reduction is typical on a source; 1–3 dB on a bus.",
      "Ratios: 2:1–4:1 for most sources, 4:1–8:1 for drums that need control.",
      "Parallel compression: smash a copy of the drums and blend it under the dry kit for density without losing transients.",
    ],
  },
  {
    title: "Drum bus",
    intro: "Glue the kit into one instrument.",
    tips: [
      "Check polarity and phase (kick in/out, snare top/bottom, overheads) before anything else.",
      "Glue compressor: 2:1–4:1, attack 10–30 ms, auto or fast release, 1–3 dB of reduction.",
      "A little saturation or tape adds density and evens out peaks.",
      "Balance kick, snare and overheads first; most of the drum sound is in that balance.",
    ],
  },
  {
    title: "Low end",
    intro: "Most mixes are won or lost below 200 Hz.",
    tips: [
      "Decide whether kick or bass owns the sub and let the other sit just above it.",
      "Keep everything below about 100–150 Hz in mono.",
      "Sidechain the bass to the kick for 1–3 dB of ducking when they clash.",
      "Check the low end on headphones and a small speaker, not only monitors.",
    ],
  },
  {
    title: "Panning",
    intro: "Width comes from contrast between the center and the sides.",
    tips: [
      "Keep kick, snare, bass and lead vocal in the center.",
      "Pan drums from one perspective (drummer or audience) and match the overheads.",
      "Double-tracked guitars hard left and right; single parts off-center against something similar on the other side.",
      "Check the mix in mono: nothing important should disappear.",
    ],
  },
  {
    title: "Reverb and delay",
    intro: "Depth and space. Use sends so many tracks share the same few spaces.",
    tips: [
      "High-pass the reverb return around 200–300 Hz and low-pass around 8–10 kHz to keep it out of the way.",
      "Pre-delay of 10–30 ms keeps the source upfront while the tail adds size.",
      "Short rooms for drums, a plate for snare and vocals, a hall for long sustained parts.",
      "Tempo-synced delays (1/8, 1/4, dotted 1/8) sit in the groove; duck them under the vocal.",
    ],
  },
  {
    title: "Listening",
    intro: "Your ears and room are the real meter.",
    tips: [
      "Mix at a moderate level, around a normal conversation, and check loud only briefly.",
      "Compare to level-matched reference tracks in the same genre.",
      "Check on phones, earbuds, a car and in mono before calling it done.",
      "Take breaks: ears adapt to harshness and low end within minutes.",
    ],
  },
];

export const MASTERING: GuideCard[] = [
  {
    title: "Loudness targets",
    intro: "Streaming services normalize playback, so a louder master is turned down, not played louder. Target what the music needs; these are what platforms play back at.",
    rows: [
      ["Spotify", "−14 LUFS integrated, true peak below −1 dBTP (−2 dBTP if the master is louder than −14). Published by Spotify."],
      ["Apple Music", "About −16 LUFS with Sound Check. Not a published spec; Apple asks for 24-bit masters with headroom."],
      ["YouTube", "About −14 LUFS, observed rather than published. Loud masters are turned down, quiet ones are not boosted."],
      ["Loud genres", "Rock, EDM and hip-hop are often mastered around −9 to −6 LUFS for density, accepting that they will be turned down."],
      ["Club / CD", "No normalization. Loudness is set by taste and genre."],
    ],
    tips: [
      "Measure integrated loudness over the whole song, not the loudest section.",
      "A true-peak ceiling of −1 dBTP avoids clipping after lossy encoding; use −2 dBTP for very loud masters.",
    ],
  },
  {
    title: "Preparing the mix",
    intro: "Mastering works best on a mix that's already right.",
    tips: [
      "Peaks around −6 to −3 dBFS, with no limiter on the mix bus (or bypass it for the master).",
      "Export WAV at the session sample rate, 24-bit or 32-bit float.",
      "Leave a little silence at the start and let tails ring out at the end.",
      "If something needs more than about 2 dB of EQ in mastering, fix it in the mix.",
    ],
  },
  {
    title: "EQ balance",
    intro: "Broad, gentle moves that shape the whole tonal balance.",
    tips: [
      "Use wide bells and shelves, usually ±0.5–2 dB.",
      "Compare the tonal balance with level-matched references.",
      "Control the low end first: a high-pass around 20–30 Hz removes inaudible energy that eats headroom.",
      "A high shelf adds air; a dip around 2–5 kHz tames harshness.",
    ],
  },
  {
    title: "Compression",
    intro: "Gentle glue, not obvious squashing.",
    tips: [
      "1–2 dB of gain reduction at 1.5:1–2:1.",
      "Slow attack (30 ms or more) to keep the transients, auto or medium release.",
      "Multiband compression only for a specific problem, such as a bass that jumps out on certain notes.",
    ],
  },
  {
    title: "Limiting",
    intro: "The final stage that sets loudness and catches peaks.",
    tips: [
      "Ceiling at −1 dBTP with true-peak (oversampled) detection on.",
      "Spread loudness across stages (compressor, clipper, limiter) rather than pushing one limiter hard.",
      "If the limiter takes more than 3–4 dB and you hear pumping or distortion, back off or fix the mix.",
      "Level-match the limited version to the unlimited one to hear what it actually costs.",
    ],
  },
  {
    title: "Stereo and checks",
    intro: "Make it translate everywhere.",
    tips: [
      "Keep the low end mono below about 100–120 Hz.",
      "Widen sparingly and check mono: the correlation meter should stay mostly positive.",
      "Listen on several systems and at low volume.",
      "Dither once, only when reducing bit depth (for example to 16-bit for CD).",
    ],
  },
];
