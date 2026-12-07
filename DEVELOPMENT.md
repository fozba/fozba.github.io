# Local development

The project carries a reproducible toolchain in `.tools/`; Hugo, Go, Node, npm,
and their caches do not need system-wide installation. The pinned versions match
the active GitHub Pages workflow and the explicit Netlify settings where
applicable:

- Hugo Extended 0.146.4
- Node 24.20.0 LTS (the major version used by the GitHub Pages workflow)
- npm 10.9.2
- Go 1.24.2 (required for Hugo modules)

On a Linux x86-64 or ARM64 machine, start the site with:

```bash
make dev
```

The first run downloads the official release archives, verifies SHA-256
checksums, and runs `npm ci`. Later runs reuse the local tools. Open
<http://127.0.0.1:1313/> in Firefox; use Responsive Design Mode to test phone
layouts. Stop the server with `Ctrl+C`.

The server address can be changed without editing files:

```bash
make dev DEV_HOST=127.0.0.1 DEV_PORT=1414
```

Other commands:

```bash
make setup        # install or verify the pinned local toolchain
make build        # production build in public/
make audit-plots  # reject embedded Plotly runtimes and report raw/gzip sizes
make test         # production build followed by the plot audit
```

`make audit-plots` scans the active portfolio source files. After a build it
reports the actual `public/portfolio/` payload; before a build it reports source
payloads. The original standalone exports used to generate the compact figures
live under `scripts/portfolio/source_exports/` and are intentionally excluded
from deployment. Explicit paths may be passed when needed:

```bash
make audit-plots PLOT_AUDIT_PATHS="static/portfolio layouts/portfolio"
```

Downloaded archives remain in `.tools/downloads/`, making repeated setup runs
fast. Delete only `.tools/` if a completely clean toolchain reinstall is needed;
the directory is ignored by Git.

## Portfolio direct links

Portfolio projects support direct links using their article IDs, for example
`/portfolio/#project-switch`, `/portfolio/#project-sierra`, and
`/portfolio/#project-dcism`. These open the containing slide and position the
project heading below the fixed header. Existing `#slide-N` and `#act-N` links
still open the corresponding section. Hash changes and browser back/forward
navigation also resolve project links.

With a local server running and Playwright available, run
`node scripts/dev/test-portfolio-links.cjs` for browser regression checks.
`BASE_URL`, `BROWSER_EXECUTABLE`, and `PLAYWRIGHT_MODULE` can select another
server or an existing browser/tool installation.

## Switch competition showcase

The guided study is at `/portfolio/switch/` and loads inside the portfolio only
when its project reaches the viewport. It uses the original research atlas,
animated final deck, and saved final model outputs. The charts do not rerun the
Python model. Leaflet, fonts, map tiles, and study data are served locally; only
the atlas's optional online street map and external references need internet.

To refresh the imported artifacts from the competition workspace:

```bash
.tools/bin/node scripts/portfolio/import_switch.mjs /path/to/switch_competition
make test
```

The importer reads `output/final/199_JouleInitiative_R4_FinalDeck` and the locked
`research/round2_evidence/model/round4_final/round4_final_numbers.md`. It preserves
source geometry dates, reconciles the atlas's earlier outputs and Italy exchange
ratio to the finals, repairs local source links, and shares one atlas with the
deck. Building-footprint tiles are excluded. The guide's HTML, CSS, and JS remain
separate from the imported artifacts.

`test-switch.mjs` checks exported counts, budget bases, annual quantiles, tested
cut packages, consistency between the guide and atlas, and local artifact links.
