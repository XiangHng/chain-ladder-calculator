# Chain Ladder Reserving Calculator

Paste a claims triangle from Excel and get outstanding reserves, in your browser. No installation, and your data is not uploaded. English and 中文.

## Use it

Open the GitHub Pages site **[Launch Chain Ladder Reserving Calculator](https://xianghng.github.io/chain-ladder-calculator/)**
, or download `index.html` and double-click it.

1. Paste a triangle, drop in a CSV file, or click an example.
2. Check the detected data type (cumulative or incremental).
3. Read the result. Export to Excel or print to PDF if needed.

Triangle format (copy straight from Excel): accident year in the first column, then development years 1, 2, 3…

```
accident_year,1,2,3
2023,1000,1500,1800
2024,1100,1650
2025,1200
```

Three columns also work: `accident_year,development_year,paid`.

## What you get

- Chain ladder: volume-weighted, simple average or median, all years or the last 3 or 5, optional tail factor
- Click a development factor to exclude it, or type your own selected factor
- A comparison table: each choice against the plain chain ladder
- Copy the result to the clipboard
- Your work survives a page refresh (kept in this browser tab only); Start over clears it
- Triangles with more accident years than development years
- Mack (1993) standard error
- Expected payments by calendar year, with optional discounting
- Bornhuetter-Ferguson and Cape Cod, if you enter premiums
- Data checks and a leave-one-factor-out sensitivity range
- Excel export with live formulas

## Limitations

- Annual periods only.
- Every accident year needs all development years up to the latest calendar year.
- Mack standard error is shown only for the default method (volume-weighted, all factors, tail factor 1) with positive cumulative amounts. In the Excel file it is a fixed value.
- Discounting assumes payments fall mid-year. Tail payments are placed in one year.
- Dropping a factor or changing the average in Excel requires editing the formula.
- No inflation adjustment, large loss separation or claim expenses.
- A latest value is flagged when it is more than 3 times, or less than a third of, the median of other years. It is never removed.
- Not a substitute for review by an actuary.

## Confidence rating

A rule of thumb, not a statistical measure.

| Rating | Rule |
|---|---|
| Low | fewer than 5 accident years, or sensitivity above 25%, or more than 10% negative increments, or reserve not positive, or Mack error above 35%, or an unusual latest value drives more than half of the reserve |
| Medium | otherwise, fewer than 8 accident years, or any warning, or sensitivity of 10% or more, or Mack error above 15% |
| High | none of the above |

## Tests

```
npm install
npm test
```

The Taylor–Ashe example reproduces the reserve (18,680,856) and standard errors (total 2,447,095) in Mack (1993). The data is from Taylor & Ashe (1983); the accident years are relabelled 2016–2025.

## License

MIT. Bundled libraries are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
