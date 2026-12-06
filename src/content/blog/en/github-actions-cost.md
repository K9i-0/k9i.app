---
title: "What My Indie App's Free GitHub Actions Would Have Cost"
emoji: "🧾"
topics: ["GitHub Actions", "CI", "Indie Dev"]
published: true
date: 2026-12-06
description: "I priced 11,495 GitHub Actions runs from 10 months on a public repo at private-repo list rates. The total came to about $1,089."
---

My indie app Sozoro (formerly CC Pocket) lives in a public repository, and all of its tests plus iOS, Android, macOS, Windows, and Linux releases run on GitHub Actions.
Standard runners are free for public repositories, so the monthly bill is $0.

Out of curiosity, I calculated what those runs would have cost on a private repository.

:::message
**Results up front**
- Total from 2026-02-14 to 12-05: **~$1,089** (11,495 runs)
- Last 30 days: **~$320**
- **69%** of the total came from macOS runners
:::

## Methodology

I fetched every job across all runs via the GitHub API and multiplied each job's duration by its OS runner rate.

| Runner | Per minute |
| --- | --- |
| Linux (2-core) | $0.006 |
| Windows (2-core) | $0.010 |
| macOS (3–4 core) | $0.062 |

- Rates come from [GitHub's documentation](https://docs.github.com/en/billing/reference/actions-runner-pricing).
- Each job is rounded up to whole minutes. Raw execution time was ~49,000 minutes, which rounded up to 64,827 billable minutes.
- Skipped jobs and jobs never assigned to a runner are excluded.
- Storage fees and monthly free-tier allowances are not included.
- Dates are grouped in JST.

The script used to collect these numbers is at [scripts/gha-cost.mjs](https://github.com/K9i-0/sozoro/blob/main/scripts/gha-cost.mjs). If you have the `gh` CLI authenticated, it works on other repositories too.

## By Month

![Monthly cost breakdown by OS at list prices, peaking at $296 in November](/images/gha-cost/monthly.png)

| Month | Total | macOS | Linux | Windows | Billable min |
| --- | --- | --- | --- | --- | --- |
| Feb (from 14th) | $30.93 | $24.68 | $6.25 | $0.00 | 1,440 |
| Mar | $56.24 | $48.36 | $7.88 | $0.00 | 2,094 |
| Apr | $123.31 | $112.03 | $10.65 | $0.63 | 3,645 |
| May | $81.16 | $69.94 | $9.55 | $1.67 | 2,887 |
| Jun | $6.63 | $5.08 | $1.22 | $0.33 | 318 |
| Jul | $83.13 | $70.62 | $8.37 | $4.14 | 2,948 |
| Aug | $118.97 | $93.37 | $17.51 | $8.08 | 5,233 |
| Sep | $95.49 | $53.20 | $33.64 | $8.65 | 7,330 |
| Oct | $103.24 | $52.39 | $43.51 | $7.34 | 8,830 |
| Nov | $296.24 | $167.59 | $103.12 | $25.54 | 22,443 |
| Dec (through 5th) | $93.63 | $49.48 | $36.68 | $7.48 | 7,659 |
| Total | $1,088.97 | $746.73 | $278.38 | $63.86 | 64,827 |

## By OS

| OS | Jobs | Billable min | Cost | Share |
| --- | --- | --- | --- | --- |
| macOS | 1,127 | 12,044 | $746.73 | 69% |
| Linux | 21,273 | 46,397 | $278.38 | 26% |
| Windows | 1,486 | 6,386 | $63.86 | 6% |

macOS accounts for only 19% of billable minutes, yet because its per-minute rate is roughly 10× Linux, it makes up 69% of the cost.

## By Workflow

Sorted by total cost.

| Workflow | Runs | Billable min | Cost | Per run |
| --- | --- | --- | --- | --- |
| macOS release | 311 | 6,609 | $382.65 | $1.23 |
| iOS release | 334 | 5,624 | $340.23 | $1.02 |
| Tests | 1,899 | 33,757 | $216.25 | $0.11 |
| PR checks | 5,955 | 6,050 | $36.30 | $0.006 |
| Android release | 331 | 5,100 | $30.60 | $0.09 |
| Windows release | 205 | 2,690 | $26.35 | $0.13 |
| Store metadata update | 156 | 488 | $25.66 | $0.17 |
| Linux release | 203 | 1,447 | $8.68 | $0.04 |
| Other | — | 3,062 | $22.25 | — |

macOS and iOS releases run about $1 each, and together represent 66% of the bill.
Tests ran 1,899 times for $216 — about $0.11 per run.

## By Day

- Active days with runs: 290
- Median daily cost: $1.67
- Peak day: Dec 3 at $26.97

## Wrap-up

Simply by developing in a public repo, I got roughly $1,089 worth of compute over 10 months — around $300/month recently — for free.
Having free macOS runners included is a huge help as an indie developer shipping Apple apps.

Thank you, GitHub.
