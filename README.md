# DreamOne

**Video-Only Dreaming Enables Self-Improving Unified World-Action Models**

[Read the paper](paper/DreamOne.pdf) · [Project website](https://projects.thelabone.org/dreamone/)

## Local preview

Run the following command from the repository root and open [localhost:8000](http://127.0.0.1:8000/). No build step is required.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## GitHub Pages

The site is published from the root of the `gh-pages` branch. To publish a new version, push the reviewed changes to `main`, then run the following command from the repository root with Git, Python 3 and Node.js installed.

```sh
python3 scripts/publish.py
```

The script publishes only the static site and paper. To stay below the [GitHub Pages size limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), it serves some 4K H.264 fallback videos from the corresponding commit on GitHub. Keep the repository public for these links to work. All AV1 videos are included directly in the site.

## Project files

| Path | Contents |
| --- | --- |
| [index.html](index.html) | Page content and paper links |
| [paper/](paper/) | DreamOne PDF |
| [assets/css/](assets/css/) | Styles and responsive layouts |
| [assets/js/](assets/js/) | Video players, animations and experiment charts |
| [assets/figures/](assets/figures/) | Artwork for the method and training pipeline |
| [assets/fonts/](assets/fonts/) | Web fonts and licenses |
| [assets/media/](assets/media/) | Homepage reel, overview film, robot demos and experiment videos |

The paper links for Figures 1, 2 and 4 open PDF pages 1, 3 and 7. Check their page numbers when replacing the PDF.
