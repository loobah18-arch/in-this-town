# In This Town

A brand-new, from-scratch repo. No other project, video, or asset was reused.

**"In This Town"** is a silent 15-second drawn animation: sunrise in a small
town, the bakery opens, neighbours walk by, a car passes, and at dusk the
windows and street lamps light up.

## Made entirely in GitHub

Nothing is rendered on a personal computer. Press **Actions →
Render In This Town → Run workflow** and GitHub's computer:

1. draws every picture (`render.py`, Pillow),
2. joins the pictures into one video (ffmpeg),
3. saves the video as a downloadable artifact (`in-this-town-video`).

- Vertical 720x1280, 24 fps, 15 seconds, no voice (pictures only).
- To change the story, edit `CAPTIONS` and the scene timing in `render.py`,
  push, and run the workflow again.
