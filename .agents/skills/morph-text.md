---
name: morph-text-transition
description: Build or configure a reusable text-morph component that transforms one text value into another in place, with a liquid/blur transition and the full set of visual, timing, typography, and playback controls shown in the supplied Morph Text reference panel.
---

# Morph Text Transition Skill

## Purpose

Use this skill when the user asks to create, add, tune, or reuse a **morphing text transition** in a web interface.

The component's defining behavior is a transition from one text value to another **in the same visual position**. The outgoing text should dissolve, swell, blur, or liquefy while the incoming text resolves into place. It must look like one piece of typography transforming into its replacement, not like two unrelated labels being swapped.

The fundamental operation is:

`fromText  →  toText`

A sequence of words is an optional convenience built on top of that two-state operation. For example, `Imagine → Create → Launch` means the component performs one transition at a time: `Imagine → Create`, then `Create → Launch`, and optionally loops back to `Imagine`.

## When to use

Invoke this skill for requests such as:

- “Add a liquid morphing headline.”
- “Make this word melt into another word.”
- “Create a reusable MorphText component.”
- “Build a text animation playground with controls for blur, goo, stagger, colour, and timing.”
- “Use the Morph Text transition for this hero headline or status label.”

Do not use it for ordinary typing effects, vertical word carousels, split-text entrance reveals, 3D flip boards, or anagram rearrangements unless the user explicitly asks to combine those effects.

## Platform and source-of-truth rules

1. First inspect the project to identify its framework, styling system, component conventions, animation dependencies, and current route/page structure.
2. This skill targets **React web applications**. Do not paste DOM-based code into React Native. For React Native or Expo, implement a platform-native equivalent and explain any differences.
3. The public Shadcn Morph Text documentation describes a relatively small API: `texts`, `duration`, `stagger`, `className`, and the CSS variables `--morph-text-blur` and `--morph-text-stagger`. Its documented component can be installed with:

   ```bash
   npx shadcn@latest add https://www.shadcn.io/r/morph-text.json
   ```

4. The supplied reference image shows a **larger custom control set**. Do not claim that the Shadcn component already supports the screenshot's extra properties. If the project installs the Shadcn component, inspect its actual source and extend it with a wrapper or custom implementation. Do not pass unsupported props and assume they work.
5. Prefer the existing project stack. Do not add GSAP, Framer Motion, WebGL, or another animation dependency unless it is already in use or the required visual result genuinely needs it. A CSS/SVG implementation is a good default for a web component.
6. Preserve existing architecture, design tokens, accessibility conventions, and unrelated UI. Do not rebuild the application to add this effect.

## Required visual behavior

The component must satisfy all of the following:

- Morph exactly **one current string into one next string** during each transition.
- Keep both states anchored to the same visual origin and baseline.
- Make the outgoing text lose opacity and resolve into blur, scale, or liquid distortion as it exits.
- Make the incoming text emerge from the same area and settle into crisp, fully readable text.
- Use a smooth, intentional easing curve. Avoid abrupt swaps, default linear motion, harsh flicker, or an obvious two-label crossfade.
- Support text values of different lengths without moving adjacent content. Reserve the maximum required width for the configured sequence, or measure and reserve the widest string using the same font styles.
- Preserve spaces and punctuation. Split by grapheme clusters where character-level animation is used; do not split UTF-16 code units in a way that breaks emoji or combined characters.
- Treat `textColor` as the resting text colour and `morphColor` as the colour used by the transition treatment (for example, the liquid bridge, tint, glow, or temporary overlay). The final settled text must return to `textColor`.
- Keep the transition visually coherent at large display sizes and at small label sizes.

### Suggested layering model

Use a stable wrapper with two text states layered in the same coordinate space:

1. **Outgoing layer:** current string, positioned at the shared anchor.
2. **Incoming layer:** next string, positioned at that same anchor.
3. **Transition treatment:** blur/liquid treatment applied only during the active transition, not continuously at rest.
4. **Measurement layer:** visually hidden text used to calculate the widest layout when required.

For a liquid look, an SVG filter using Gaussian blur plus an alpha threshold/colour-matrix treatment can create a gooey merge between the two layers. Keep filter IDs unique per component instance. If using a canvas or WebGL path, provide a CSS/SVG fallback and make the quality control meaningful. Do not add an expensive rendering path solely to imitate the word “liquid”.

If a character-stagger implementation is used, animate grapheme clusters with stable keys. Characters at matching positions may cross over; excess characters in the longer string should fade/scale out or in. Keep spaces in layout even when they are not visibly animated.

## Component contract

Create or extend a reusable component named `MorphText` (or follow the project's established naming convention). Keep the transition primitive separate from any optional settings/playground panel.

### Text input contract

Support both of these modes:

**A. Explicit pair — one requested transformation**

```tsx
<MorphText fromText="Imagine" toText="Create" />
```

- The component starts with `fromText` and transitions to `toText` when triggered.
- A controlled update to either value may initiate a new transition only if that behavior is explicitly documented.
- In manual mode, expose a documented imperative or controlled trigger; do not invent a hidden global event.

**B. Word sequence — repeated two-state transformations**

```tsx
<MorphText words={["Imagine", "Create", "Launch"]} />
```

- Transition from one entry to the next, one pair at a time.
- When `loop` is enabled, wrap from the last entry to the first.
- When `loop` is disabled, stop after the last entry has settled.
- A single entry remains static and must not run an empty animation.
- If both an explicit pair and a sequence are supplied, define and document precedence; preferably reject the ambiguous combination with a development warning rather than guessing.

## Configuration properties

Expose the following options as real component props/configuration values. Group them logically in code. Defaults below reproduce the visible values in the supplied control-panel screenshot where they are legible. Treat these as **reference defaults**, not as proof that the original Shadcn component supports them.

### A. Content and typography

| UI label | Suggested prop | Reference value | Meaning |
|---|---|---:|---|
| Preset | `preset` | `"liquid"` | Selects the baseline visual treatment. Provide `liquid` and `custom`; keep the preset system extensible. |
| Words | `words` | `["Imagine", "Create", "Launch"]` | Text sequence; each adjacent pair is a separate morph. |
| Text Colour | `textColor` | `#FAFAFA` | Resting/final text colour. |
| Font | `fontFamily` | `"inherit"` | Inherit the parent font or use a specified font family. |
| Align | `align` | `"center"` | Text alignment: `start`, `center`, or `end`. |
| Font Size | `fontSize` | `132px` | Font size; accept CSS lengths or a numeric pixel value. |
| Font Weight | `fontWeight` | `700` | Font weight. |
| Letter Spacing | `letterSpacing` | `-0.040em` | Letter spacing. |

### B. Morph appearance

| UI label | Suggested prop | Reference value | Meaning |
|---|---|---:|---|
| Morph Colour | `morphColor` | `#8B5CF6` | Accent colour used during the morph treatment. |
| Morph | `morphMode` | `"blur"` | Selects the morph treatment. Implement the `blur` mode first; add other modes only when requested and tested. |
| Tint | `tint` | `0.30` | Amount of transition-colour influence; normalized from `0` to `1`. |
| Travel | `travel` | `0.50` | Amount of positional travel during the transition; normalized from `0` to `1`. Keep the default subtle enough that the text still morphs in place. |
| Goo | `goo` | `0.10em` | Strength/threshold of the liquid merge. Define its units and mapping consistently in the implementation. |
| Swell | `swell` | `0.020em` | Small expansion around the transition midpoint. |
| Softness | `softness` | `0.80` | Softness/blur character of the transition; normalized from `0` to `1`. |
| Scale | `scale` | `0.04` | Relative scale excursion; `0.04` represents approximately a 4% change. |
| Quality | `quality` | `1.00` | Rendering quality/resolution factor; normalized from `0` to `1`. At lower settings, preserve legibility and avoid jagged text. |

### C. Timing and sequencing

| UI label | Suggested prop | Reference value | Meaning |
|---|---|---:|---|
| Trigger | `trigger` | `"auto"` | How a transition begins. `auto` advances on the configured schedule; implement manual/event modes only when the UI or task requires them. |
| Stagger From | `staggerFrom` | `"start"` | Direction/origin from which character staggering proceeds. The screenshot shows `Start`; add other choices only when their behavior is implemented. |
| Interval | `interval` | `2.6s` | Hold/wait time between completed states before the next automatic transition. Keep separate from transition duration. |
| Duration | `duration` | `1.10s` | Time for one morph transition. |
| Stagger | `stagger` | `0.25s` | Delay between successive character/cluster transitions. Cap total accumulated stagger so long strings do not create an excessively long transition. |
| Loop | `loop` | `true` | Continue through the sequence and wrap to its beginning. |
| Intro | `intro` | `true` | Play a first-arrival/intro treatment before normal cycling. Do not silently reinterpret this as an extra word transition. |

### D. Playback controls

| UI label | Suggested prop | Reference value | Meaning |
|---|---|---|---|
| Pause On Hover | `pauseOnHover` | `true` | Pause automatic cycling while the pointer is over the component; resume with a full interval after pointer leave. |
| Paused | `paused` | `false` by default | Externally controlled playback pause state. Keep this separate from `pauseOnHover`. |

The numeric values in the screenshot are presentation values. Internally, use one consistent unit system (prefer milliseconds for timer values and seconds only in the settings UI). Convert values at the boundary. Do not mix seconds and milliseconds in a single prop.

### E. Standard component props

Also support normal integration properties where appropriate:

- `className` for the wrapper.
- `style` for caller-supplied inline styles, without overriding internal animation state.
- `aria-label` or a semantically appropriate accessible label when needed.
- A transition-complete callback such as `onTransitionComplete`, if the application needs to synchronize other UI.

Do not add props that have no effect. Every exposed setting must be connected to the rendered animation or be clearly marked as reserved/not implemented.

## Recommended TypeScript shape

Adapt names and types to project conventions, but preserve the behavioral contract:

```tsx
 type MorphTextConfig = {
   preset?: "liquid" | "custom";
   textColor?: string;
   morphColor?: string;
   morphMode?: "blur" | string;
   fontFamily?: string;
   align?: "start" | "center" | "end";
   fontSize?: number | string;
   fontWeight?: number | string;
   letterSpacing?: number | string;
   tint?: number;
   interval?: number; // milliseconds internally
   duration?: number; // milliseconds internally
   stagger?: number; // milliseconds internally
   staggerFrom?: "start" | "center" | "end";
   travel?: number;
   goo?: number | string;
   swell?: number | string;
   softness?: number;
   scale?: number;
   quality?: number;
   trigger?: "auto" | "manual";
   loop?: boolean;
   intro?: boolean;
   pauseOnHover?: boolean;
   paused?: boolean;
 };

 type MorphTextProps = MorphTextConfig & {
   fromText?: string;
   toText?: string;
   words?: string[];
   className?: string;
   onTransitionComplete?: () => void;
 };
```

This is a proposed extended API for the custom component. It is not the official Shadcn API. If the project needs additional trigger choices or morph modes, design and document them deliberately instead of accepting arbitrary strings at runtime.

## Suggested reference configuration

Use this configuration as the starting point when a user asks to reproduce the attached control-panel example:

```tsx
const referenceMorphConfig = {
  preset: "liquid",
  words: ["Imagine", "Create", "Launch"],
  textColor: "#FAFAFA",
  morphColor: "#8B5CF6",
  morphMode: "blur",
  trigger: "auto",
  staggerFrom: "start",
  fontFamily: "inherit",
  align: "center",
  fontSize: "132px",
  fontWeight: 700,
  letterSpacing: "-0.040em",
  tint: 0.30,
  interval: 2600,
  duration: 1100,
  stagger: 250,
  travel: 0.50,
  goo: "0.10em",
  swell: "0.020em",
  softness: 0.80,
  scale: 0.04,
  quality: 1.00,
  loop: true,
  intro: true,
  pauseOnHover: true,
  paused: false,
};
```

When implementing a settings panel, show time units in the UI (for example `2.6s`, `1.10s`, `0.25s`) even if the component stores milliseconds.

## Optional settings/playground panel

Only create the full settings panel when the user asks for a playground, editor, tuning panel, or a live preview. For ordinary usage, expose the props and keep the UI itself minimal.

When a panel is requested, group the controls in this order:

1. **Content & typography:** Preset, Words, Text Colour, Font, Align, Font Size, Font Weight, Letter Spacing.
2. **Morph appearance:** Morph Colour, Morph, Tint, Travel, Goo, Swell, Softness, Scale, Quality.
3. **Timing & sequence:** Trigger, Stagger From, Interval, Duration, Stagger, Loop, Intro.
4. **Playback:** Pause On Hover, Paused.

Every control must update the actual preview immediately. Use suitable controls: text input/textarea for words, colour inputs for colours, selects for discrete modes, sliders for bounded numeric controls, and switches for booleans. Display the current value beside each slider. Add sensible min/max/step values based on the effect and test them; do not copy arbitrary slider ranges without verifying their behavior.

Include a reset-to-reference button only when useful. The panel should remain responsive, keyboard accessible, and usable on narrow screens. Do not let the panel's styling leak into the reusable text component.

## Accessibility requirements

- Provide one stable screen-reader-readable text representation. The animated visual layers should be hidden from assistive technology (`aria-hidden="true"`) to avoid duplicate or fragmented announcements.
- Do not announce every frame or every character as a new live update.
- Respect `prefers-reduced-motion`: replace the animated morph with a direct text update, without blur, scale, travel, or goo effects.
- Ensure keyboard focus is not trapped. If the component has an interactive trigger, it must be keyboard operable and show a visible focus indicator.
- Hover pause must not be the only way to pause. Keep the external `paused` control available to the containing application.
- Maintain sufficient contrast for both the settled text and any text visible during the transition.

## Animation and timing rules

- `interval` and `duration` are different: `interval` controls the wait between settled states; `duration` controls the morph itself.
- Avoid scheduling a new transition before the previous one completes. If `interval` is shorter than `duration`, clamp or define the schedule so transitions never overlap accidentally.
- `stagger: 0` means all characters/segments begin together.
- For `staggerFrom: "start"`, progress from the first grapheme toward the last. Implement other directions only when they are exposed in the UI.
- Pause timers cleanly on hover, external pause, component unmount, and when the page is not active if the project already has a visibility-aware animation policy.
- Clean up all timers, animation frames, observers, and event listeners.
- Do not restart the intro on every render. It should play once per mount or when explicitly replayed.
- Keep animation transforms on the text layers rather than moving the entire surrounding layout.

## Implementation workflow

When this skill is invoked:

1. Inspect the existing app and locate the intended component/page.
2. Confirm that the target is a React web interface. If it is React Native, switch to a native-compatible implementation plan.
3. Check whether a MorphText component already exists. Reuse and extend it instead of creating a duplicate.
4. If using Shadcn's implementation, install it only if appropriate, then read its source file and verify the real supported props. Remember that the extended controls in this skill require custom implementation.
5. Implement the two-string transition primitive first (`fromText` to `toText`).
6. Add sequence cycling (`words`) on top of the primitive.
7. Add the reference configuration and connect every setting to a real animation parameter.
8. Add the optional settings panel only if requested.
9. Test at large and small font sizes, short and long strings, different-length strings, punctuation, spaces, and non-ASCII graphemes.
10. Test auto cycling, looping, non-looping completion, hover pause, external pause, intro behavior, and reduced motion.
11. Verify that no layout shift occurs, no text clips unexpectedly, and the timer does not leak after unmount.
12. Summarize files changed, supported props, any unsupported controls, and how to use the component.

## Acceptance checklist

Before considering the implementation complete, verify:

- [ ] The component morphs from a source string to a target string in place.
- [ ] Only one source/target pair is actively transitioning at a time.
- [ ] A `words` array advances one adjacent pair at a time.
- [ ] Different string lengths do not shift the surrounding layout.
- [ ] The settled text uses `textColor`; transition accents use `morphColor`.
- [ ] Preset, typography, appearance, timing, and playback settings are wired to the animation.
- [ ] `interval`, `duration`, and `stagger` have distinct, documented meanings and consistent units.
- [ ] Loop, intro, pause-on-hover, and externally controlled pause behave independently.
- [ ] Reduced-motion mode removes the morph motion while retaining the text update.
- [ ] Screen readers receive a single clean text representation.
- [ ] The implementation is responsive and does not modify unrelated parts of the application.

## Usage examples

### One-time source-to-target morph

```tsx
<MorphText
  fromText="Imagine"
  toText="Create"
  preset="liquid"
  morphColor="#8B5CF6"
  textColor="#FAFAFA"
  duration={1100}
  stagger={250}
/>
```

### Automatically cycle through three words

```tsx
<MorphText
  words={["Imagine", "Create", "Launch"]}
  preset="liquid"
  trigger="auto"
  interval={2600}
  duration={1100}
  stagger={250}
  loop
  pauseOnHover
/>
```

### Small status label

```tsx
<MorphText
  words={["Reading brief", "Generating model", "Validating output"]}
  fontSize="14px"
  fontWeight={500}
  align="start"
  interval={3000}
  duration={650}
  stagger={30}
  loop={false}
/>
```

## References

- Shadcn.io Morph Text documentation: https://www.shadcn.io/text/morph-text.md
- Shadcn.io Morph Text component page: https://www.shadcn.io/text/morph-text

The official documentation is the source of truth for the base Shadcn component. The extended configuration in this skill is a custom component contract derived from the supplied settings-panel reference image.
