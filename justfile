_default:
    @just --list

# Make Avil-Page the active gh account (git push uses it via the gh credential helper)
switch:
    gh auth switch --hostname github.com --user Avil-Page

# Push master, then trigger GitHub Actions deploy (builds index.html, pushes to gh-pages)
deploy: switch
    #!/usr/bin/env bash
    set -euo pipefail
    [ "$(git branch --show-current)" = master ] || { echo "Not on master"; exit 1; }
    git diff --quiet HEAD || { echo "Uncommitted changes to tracked files; commit first"; exit 1; }
    # CI commits the merged index.csv back to master after each deploy; pick it up first.
    git pull --rebase origin master
    git push origin master
    gh workflow run deploy.yml --ref master

# Build site into _site/ locally (merged CSV goes to a temp file, index.csv untouched) and open it
html:
    ./build_html.sh "$(mktemp -d)/index.csv"
    open _site/index.html
