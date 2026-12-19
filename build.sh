set -eu
cd "$(dirname "$0")"
. ./tools.sh
"$builder" game.js --bundle --minify --outfile=out.js
python3 - <<'PY'
from pathlib import Path
lib = '/*\n'+Path('THREE-LICENSE.txt').read_text()+'*/\n'
js = Path('out.js').read_text()
assert '</script' not in js.lower()
Path('Golden Mile.html').write_text(Path('shell.html').read_text().replace('/*GAME*/',lib+js))
PY
