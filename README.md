# Replication of Bloom, Sadun and Van Reenen (2015)

Replication package for our Problem Set 3 report in Empirical Methods (University of Zurich, HS 2026).

**Authors:** Jakub Kyr, Andrew Arthur, Ziying Shao and Adrian Cazar Rubio

**Paper:** Bloom, N., Sadun, R. and Van Reenen, J. (2015). "Do Private Equity Owned Firms Have Better Management Practices?" *American Economic Review: Papers & Proceedings*, 105(5), 442-446. https://doi.org/10.1257/aer.p20151000

**Original replication package (authors):** openICPSR project 113354, https://doi.org/10.3886/E113354V1

**Website (Problem Set 4):** https://jakubkyr.github.io/pe-management-replication/

## Folder structure

```
.
├── docs/                       the website, served by GitHub Pages
│   ├── index.html, style.css, app.js
│   └── data.js                 every number on the site (generated, do not edit)
├── website/
│   ├── export_data.R           writes docs/data.js from the data and code/extension_results.csv
│   └── check_values.txt        plain list of every exported number, for checking the site
├── code/
│   ├── ps3_analysis.R          the only script: produces every table and figure in the report
│   ├── figure1.png             output of the script (Figure 1 in the report)
│   ├── figure2.png             output of the script (Figure 2 in the report)
│   └── extension_results.csv   output of the script (Tables 2 and 3 in the report)
└── Replication package (openICPSR 113354)/PE/
    └── petopost.dta            the data we used (from the authors' package)
```

The data folder keeps the same name as in the authors' package so that the script runs exactly as printed in Appendix B of our report. It contains only the data file, not the authors' code or output.

## How to run

1. Install R and the packages once: `install.packages(c("haven", "sandwich", "lmtest"))`.
2. Set the working directory to the `code` folder (the script uses relative paths only).
3. Run `source("ps3_analysis.R")`. The firm fixed effects models take a few minutes.

The script prints Table 2 and Table 3 of the paper to the console and writes `figure1.png`, `figure2.png` and `extension_results.csv` into the `code` folder.

## What the script produces

| Part | Output | In our report |
|---|---|---|
| 1 Replication | Table 2 (three columns) and Table 3 of the paper, printed to the console | Table 1, Worksheet A.3 |
| 1 Replication | `figure1.png`, `figure2.png` | Figures 1 and 2 |
| 2 Extension | Pooled OLS vs firm fixed effects, switches into and out of PE, Hausman test | Table 2, Section 5.1 |
| 3 Robustness | Pooled PE gap by country group, without firm controls, latest waves | Table 3 |

## Website

The site in `docs/` is static HTML, CSS and JavaScript with no external libraries. Every number it shows is read from `docs/data.js`, which is written by `website/export_data.R`. That script reruns the replication regressions of `code/ps3_analysis.R` (Table 2, Figures 1 and 2), reads the extension results from `code/extension_results.csv` unchanged, and computes the numbers used in the exam questions. It does not modify any file in `code/` or in the data folder.

To rebuild the data:

1. Install the packages once: `install.packages(c("haven", "sandwich", "lmtest", "jsonlite"))`.
2. Set the working directory to the `website` folder.
3. Run `source("export_data.R")`. It writes `../docs/data.js` and `check_values.txt`.

To view the site locally, open `docs/index.html` in a browser, or run `python3 -m http.server` in `docs/` and go to http://localhost:8000.

## Software

R with the packages haven, sandwich and lmtest. No random numbers are used, so no seed is needed.

## Data licence

`petopost.dta` is from the authors' replication package, © 2015 American Economic Association, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). It is redistributed here unchanged.
