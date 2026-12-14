# Research and engine decision

How the reference game plays, and what we keep from it, is in [03-gameplay.md](03-gameplay.md).

## Engine: Godot 4.8

| | Cost | Fit | Main risk |
|---|---|---|---|
| **Godot 4.8** | Free, MIT | Native 2D, text project files, command-line builds, PC export | Ad and billing plugins are community-maintained |
| Unity 6 | Free to $200k revenue, then per seat | Strongest official ad and purchase SDKs | Heavy editor, vendor terms |
| Defold | Free | Tiny builds, official AdMob and IAP extensions | 2D lights only added in 2026 |
| Phaser + Capacitor | Free | Fastest to iterate, opens in any browser | WebView performance on mid-range phones |

**The prototypes are WebGL pages, not Godot projects.** They exist to compare looks, and a link you can open on your own phone does that best. Two things carry over to Godot: the shaders port almost directly, and the battle rules are kept apart from the drawing code. The prototypes themselves are throwaway.

### Platform constraints to plan for

- **iOS needs a Mac** with Xcode, or a cloud build service. This PC alone cannot produce the iOS build ([Godot docs](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html)).
- Google Play requires target API 36 ([source](https://developer.android.com/google/play/requirements/target-sdk)), and 16 KB memory pages, with non-compliant updates blocked from 1 February 2027 ([source](https://developer.android.com/guide/practices/page-sizes)).
- Play Billing Library 8 is the current minimum ([source](https://developer.android.com/google/play/billing/deprecation-faq)). The [Godot billing plugin](https://github.com/godot-sdk-integrations/godot-google-play-billing/releases) bundles 9.1.0.
- Unverified: a maintained StoreKit plugin for Godot, and lighting cost with 60 units on a mid-range phone. The second must be measured in the vertical slice.
