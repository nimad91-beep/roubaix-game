# Xbox Edge · Investigating 3D startup

The console initially showed HUD elements over white, then reported “Error creating WebGL context”. A failure to create a context happens before drawing. The earlier white scene could have a separate cause.

In v43, `race/play.js` imports the engine before creating the renderer and decodes textures afterwards. In `race/view.js`, Compatibility tries WebGL 2 with normal, reduced and default attributes. It skips WebGL 1. The earlier Three.js path tried both versions. `?canvas=1` bypasses all WebGL calls. Keep that recovery option.

## Next console check

[Open the published Xbox graphics check](https://nimad91-beep.github.io/roubaix-game/xbox-check.html). It runs without a game import or service worker registration. On Xbox, close other Edge tabs, quit Edge, reopen the browser and photograph the results including the boxes and Edge version. Record the Xbox model. The probe makes no network requests for test results. A pass verifies triangle readback. A visible triangle also checks presentation.

| Observation | Next experiment |
| --- | --- |
| WebGL 2 draws at 720p | Request the context before importing the engine. Instrument creation errors, context loss and first-frame output. Compare the lean attributes first if only they work. |
| 180p passes but 720p fails | Try 540p and smaller buffers. Check the actual drawing buffer dimensions and context loss. |
| Only WebGL 1 works | Prototype a separate renderer profile. Audit instancing, shader texture LOD and texture limits before enabling it. WebGL 2 shader calls cannot simply be assumed to work. |
| Readback passes but a box looks blank | Investigate compositing, presentation and context loss separately from shader compilation. |
| Neither context opens | Record the browser status text. Compare with the [independent WebGL 2 check](https://get.webgl.org/webgl2/). Page code cannot force a browser to expose WebGL. |

Chromium software-rendering tests passed on all three paths and correctly reported unavailable contexts with WebGL disabled. The Xbox user-agent test uses a desktop graphics stack. It cannot establish console compatibility.

## Evidence

- [Xbox Series X tester](https://github.com/MicrosoftEdge/WebView2Feedback/issues/4370#issuecomment-2063564832) reported that WebGL Aquarium worked in Edge.
- [Series S report in the same issue](https://github.com/MicrosoftEdge/WebView2Feedback/issues/4370#issuecomment-2123149808) describes an incomplete framebuffer and lost context. The thread covers WebView2 as well as browser reports. These are clues, not a diagnosis of Roubaix.
- [Chromium SwiftShader documentation](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md) explains why automatic software fallback cannot be assumed. No Xbox-specific policy was established.
