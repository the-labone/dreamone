# DreamOne

**Video-Only Dreaming Enables Self-Improving Unified World-Action Models**

[Read the paper](paper/DreamOne.pdf) · [Website entry point](index.html)

## Local preview

Run the following command from the repository root and open [localhost:8000](http://127.0.0.1:8000/). No build step is required.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Private deployment

The website is static and works at the domain root or under a path such as `/dreamone/`. Use this command to export a clean site from the current commit.

```sh
git archive --format=zip --output=../dreamone-site.zip HEAD index.html .nojekyll assets paper
```

Extract the archive into the document root of an access-controlled host. Require authentication for the entire directory, including videos and the PDF. The archive itself has no access controls.

The [GitHub Pages workflow](.github/workflows/pages.yml) runs manually from `main`. It requires an existing **private** Pages site configured for GitHub Actions. It stops if the site is public, missing, or its visibility cannot be verified. A push never publishes the site. See [GitHub’s private Pages requirements](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site).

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
