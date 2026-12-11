# Interactive website: Do private equity owned firms have better management practices?

An interactive web page for a general audience that presents the research question and main findings of
Bloom, Sadun and Van Reenen (2015), *AER: Papers & Proceedings* 105(5): 442–446, together with our
replication and extension (Empirical Methods, Problem Set 4, University of Zurich, HS 2026).

## How to open the website

The whole site is one self-contained file, `index.html`. All styles, scripts and data are inside it, so no
server or installation is needed.

1. Download or clone this repository.
2. Open the `website` folder and double-click `index.html`. It opens in any modern browser
   (Chrome, Firefox, Safari, Edge).

Alternatively, start a local server from this folder and visit the address it prints:

```
cd website
python3 -m http.server 8000
# then open http://localhost:8000 in the browser
```

An internet connection is only used to load the Google Fonts typeface. Without it, the page falls back to the
system font and works the same.

## How to use the website

The navigation bar at the top jumps to each section.

| Section | What it shows | What you can do |
|---|---|---|
| **Summary** | The paper's question, its answer, how the authors tested it, what they found, and key takeaways, plus three key numbers | Read |
| **Who manages best?** | Chart 1: distribution of management scores by owner type (the paper's Figure 1). Chart 2: average score by owner type, raw and after country and industry controls (the paper's Figure 2) | Tick owner types on and off; switch between all, rich and emerging countries; hover for values; re-sort Chart 2 |
| **Cause or selection?** | Our extension: the PE management gap across robustness checks and within the same firm over time, with 95% confidence intervals | Filter the estimates shown; hover over a row for the estimate, range and sample size |
| **Results tables** | The paper's Table 2 (owner types compared with PE) and Table 3 (PE gap by area of management, paper values next to our replication) | Highlight a column of Table 2 by choosing a set of controls |
| **Countries** | PE firms and average scores by country | Drag the slider to set the minimum number of PE interviews per country |
| **Test yourself** | Three exam-style questions | Click a question to show its choices; pick an answer to see the correct answer, the explanation and the evidence chart |

The page follows the viewer's light or dark mode and works on phones.

## Files

```
website/
├── index.html              the website (open this)
├── README.md               this file
└── data_prep/
    ├── prep_chart_data.py  chart data: score distributions, Figure 2 averages, country table
    ├── prep_regressions.py Table 2 and Table 3 regressions (clustered standard errors)
    ├── build_data.py       merges both outputs into data.json and embeds it in index.html
    └── data.json           the numbers currently embedded in index.html
```

The extension estimates (Cause or selection? section) come from `code/extension_results.csv`, produced by
`code/ps3_analysis.R`. The summary and the Table 3 and Figure 2 labels use the values published in the paper.

## Rebuilding the data (optional)

Only needed if the data or the analysis change. Requires Python 3 with `pandas` and `numpy`.

```
cd website/data_prep
python3 prep_regressions.py   # writes regs.json
python3 prep_chart_data.py    # writes data.json
python3 build_data.py         # merges them and updates ../index.html
```

The scripts read `Replication package (openICPSR 113354)/PE/petopost.dta` from the repository root.

## Sources and licence

- Paper: Bloom, N., Sadun, R. and Van Reenen, J. (2015). https://doi.org/10.1257/aer.p20151000
- Data: authors' replication package, openICPSR 113354, https://doi.org/10.3886/E113354V1 (CC BY 4.0).
- Built with AI assistance (Claude), as encouraged for the technical part of this deliverable.
