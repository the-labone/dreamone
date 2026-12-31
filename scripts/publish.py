import os, subprocess as sp, tempfile, pathlib, json


def git(*args, input=None):
    return sp.check_output(["git", *args], input=input).decode().strip()


commit = git("rev-parse", "HEAD")
if commit != git("ls-remote", "origin", "refs/heads/main").split()[0]:
    raise SystemExit("Publish only the current origin/main commit.")
if git("status", "--porcelain", "--untracked-files=no"):
    raise SystemExit("Commit the pending changes before publishing.")
keep = {
    "close-the-microwave",
    "close-the-top-drawer",
    "put-the-towel-on-the-plate",
    "move-the-green-grapes-from-the-blue-bowl-into-the-black-tray",
}
files = git(
    "ls-tree", "-r", "--name-only", commit, "assets", "index.html", ".nojekyll", "paper"
).splitlines()
remote = [
    f
    for f in files
    if f.startswith("assets/media/real/")
    and f.endswith(".mp4")
    and not f.endswith("-av1.mp4")
    and pathlib.Path(f).stem not in keep
]

js = git("show", commit + ":assets/js/site.js")
line = "  const candidate = av1Renditions.get(original);"
assert js.count(line) == 1
js = (
    js.replace(
        "function selectSource(video, original, rate) {",
        """// Keep the 4K fallback files outside the Pages size budget.
const remoteClips = new Set("""
        + json.dumps(remote, indent=2)
        + """);
function selectSource(video, original, rate) {""",
    ).replace(
        line,
        line
        + """
  if (remoteClips.has(original.split('?')[0])) {
    original = 'https://raw.githubusercontent.com/the-labone/dreamone/"""
        + commit
        + """/' + original;
  }""",
    )
    + "\n"
)
sp.run(["node", "--check"], input=js.encode(), check=True)
with tempfile.TemporaryDirectory() as temp:
    os.environ["GIT_INDEX_FILE"] = temp + "/index"
    git("read-tree", "--empty")
    git(
        "update-index",
        "--index-info",
        input=(
            git("ls-tree", "-r", commit, "assets", "index.html", ".nojekyll", "paper")
            + "\n"
        ).encode(),
    )
    git("update-index", "--force-remove", "--", *remote)
    blob = git("hash-object", "-w", "--stdin", input=js.encode())
    git("update-index", "--cacheinfo", "100644", blob, "assets/js/site.js")
    tree = git("write-tree")
    size = sum(int(l.split()[3]) for l in git("ls-tree", "-rl", tree).splitlines())
    if size >= 1000000000:
        raise SystemExit("Pages package too large.")
    print(size, tree)
    refs = git("ls-remote", "origin", "refs/heads/gh-pages")
    parent = ["-p", commit]
    if refs:
        git("fetch", "origin", "gh-pages")
        parent = ["-p", refs.split()[0]]
    rev = git(
        "commit-tree", tree, *parent, "-m", "Publish DreamOne from " + commit[:10]
    )
    git("push", "origin", rev + ":refs/heads/gh-pages")
    print(rev)
